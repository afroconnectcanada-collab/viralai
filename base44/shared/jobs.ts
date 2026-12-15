// The generation job engine: moves a job forward one step at a time.
// Called by checkJob (when the user's screen polls) and by sweepJobs (scheduled), so a job
// finishes and refunds correctly even if the user closes the app.
//
// Job states:  queued → submitted → processing → finalizing → completed
//                                  ↘ failed / cancelled (credits released)

import { nowIso, randomId } from "./http.ts";
import { commitCredits, releaseCredits } from "./ledger.ts";
import { getProvider, ProviderError, type ProviderErrorCode } from "./providers/index.ts";
import { notify, track, getProfile } from "./records.ts";
import type { Settings } from "./settings.ts";
import { downloadBytes, uploadPrivate } from "./storage.ts";

export const TERMINAL = ["completed", "failed", "cancelled"];
export const ACTIVE = ["queued", "submitted", "processing", "finalizing"];

const MAX_OUTPUT_BYTES = 200 * 1024 * 1024;
const FINALIZE_LOCK_MS = 3 * 60 * 1000;
const MAX_FINALIZE_ATTEMPTS = 3;

export const USER_MESSAGES: Record<string, string> = {
  content_rejected: "This photo or style couldn't be used under our safety rules. Your credits have been returned.",
  timeout: "This one took too long, so we stopped it. Your credits have been returned.",
  provider_unavailable: "Our video engine is busy right now. Your credits have been returned — please try again in a few minutes.",
  rate_limited: "Our video engine is busy right now. Your credits have been returned — please try again in a few minutes.",
  invalid_input: "That photo didn't work for this style. Try a clear, well-lit photo facing the camera. Your credits have been returned.",
  not_configured: "Video creation isn't switched on yet. Your credits have been returned.",
  cancelled: "Cancelled. Your credits have been returned.",
  unknown: "Something went wrong making your video. Your credits have been returned.",
};

/** Fields a normal user may see. Provider cost and raw errors stay admin-only. */
export function publicJob(job: any) {
  if (!job) return null;
  return {
    id: job.id,
    status: job.status,
    progress: job.progress ?? 0,
    template_slug: job.template_slug,
    settings: job.settings,
    prompt: job.prompt,
    error_code: job.error_code,
    error_message: job.error_message,
    credits_reserved: job.credits_reserved,
    credits_charged: job.credits_charged,
    credit_state: job.credit_state,
    output_asset_id: job.output_asset_id,
    created_date: job.created_date,
    submitted_at: job.submitted_at,
    completed_at: job.completed_at,
  };
}

async function updateJob(svc: any, job: any, patch: Record<string, unknown>) {
  const updated = await svc.entities.GenerationJob.update(job.id, patch);
  return { ...job, ...patch, ...(updated || {}) };
}

async function bumpTemplate(svc: any, job: any, patch: (t: any) => Record<string, unknown>) {
  try {
    if (!job.template_id) return;
    const t = await svc.entities.StyleTemplate.get(job.template_id);
    if (t) await svc.entities.StyleTemplate.update(t.id, patch(t));
  } catch (err) {
    console.error("[viralai] template stats update failed", err);
  }
}

/** Marks a job failed or cancelled and returns the held credits. Safe to call more than once. */
export async function failJob(svc: any, job: any, code: ProviderErrorCode | "cancelled" | "insufficient_credits" | "limit_reached", internal = "") {
  if (TERMINAL.includes(job.status)) return job;
  const status = code === "cancelled" ? "cancelled" : "failed";
  const message = USER_MESSAGES[code] || USER_MESSAGES.unknown;

  let creditState = job.credit_state;
  if (job.credit_state === "reserved") {
    const r = await releaseCredits(svc, job.user_id, job.id, job.credits_reserved || 0, `Credits returned: ${status} (${code})`);
    if (r.ok) creditState = "released";
  }

  job = await updateJob(svc, job, {
    status,
    error_code: code,
    error_message: message,
    internal_error: internal.slice(0, 2000),
    completed_at: nowIso(),
    credit_state: creditState,
    finalizing_started_at: null,
  });

  if (code === "content_rejected") {
    await svc.entities.ModerationEvent.create({
      user_id: job.user_id, job_id: job.id, asset_id: job.input_asset_ids?.[0],
      source: "provider_rejection", category: "provider_moderation", decision: "blocked",
      details: { internal },
    }).catch(() => {});
  }
  // Only count failures that say something about the style's quality, not user actions or limits.
  if (!["cancelled", "insufficient_credits", "limit_reached", "not_configured"].includes(code)) {
    await bumpTemplate(svc, job, (t) => ({ failure_count: (t.failure_count || 0) + 1 }));
  }
  if (!job.notified) {
    await notify(svc, job.user_id, status === "cancelled" ? "credits_returned" : "video_failed",
      status === "cancelled" ? "Video cancelled" : "Your video couldn't be made", message, `/jobs/${job.id}`);
    job = await updateJob(svc, job, { notified: true });
  }
  await track(svc, job.user_id, "generation_failed", { job_id: job.id, code, template: job.template_slug });
  return job;
}

/** Copies the provider output into VIRALAI storage, charges credits, and completes the job. */
async function finalizeJob(svc: any, job: any, settings: Settings) {
  const startedAt = job.finalizing_started_at ? new Date(job.finalizing_started_at).getTime() : 0;
  if (startedAt && Date.now() - startedAt < FINALIZE_LOCK_MS) return job; // another worker is on it

  job = await updateJob(svc, job, { status: "finalizing", finalizing_started_at: nowIso() });
  const provider = getProvider(job.provider)!;
  try {
    const out = await provider.fetchOutput(job.provider_job_id, settings);
    const { bytes, contentType } = await downloadBytes(out.url, MAX_OUTPUT_BYTES, 120_000);
    const mime = contentType.startsWith("video/") ? contentType : out.mime;
    const fileUri = await uploadPrivate(svc, bytes, mime, `viralai-${job.id}.mp4`);

    // Another worker may have finished while we downloaded — re-read before writing.
    const fresh = await svc.entities.GenerationJob.get(job.id);
    if (fresh?.status === "completed") return fresh;

    const asset = await svc.entities.MediaAsset.create({
      user_id: job.user_id,
      type: "output",
      file_uri: fileUri,
      mime_type: mime,
      size_bytes: bytes.byteLength,
      duration_seconds: job.settings?.duration,
      visibility: "private",
      share_id: randomId(14),
      source_job_id: job.id,
      template_slug: job.template_slug,
      moderation_status: "approved",
      exif_stripped: true,
    });

    const commit = await commitCredits(svc, job.user_id, job.id, job.credits_reserved || 0);
    const est = provider.estimateCost({ model: job.model, prompt: "", ratio: job.settings?.ratio, duration: job.settings?.duration }, settings);

    job = await updateJob(svc, job, {
      status: "completed",
      progress: 1,
      output_asset_id: asset.id,
      completed_at: nowIso(),
      credits_charged: commit.ok ? job.credits_reserved || 0 : 0,
      credit_state: commit.ok ? "committed" : job.credit_state,
      provider_credits: est.providerCredits,
      provider_cost_usd: est.usd,
      error_code: "none",
      error_message: "",
    });

    await bumpTemplate(svc, job, (t) => ({
      success_count: (t.success_count || 0) + 1,
      total_provider_cost_usd: Math.round(((t.total_provider_cost_usd || 0) + est.usd) * 10000) / 10000,
    }));

    const profile = await getProfile(svc, job.user_id);
    let firstVideo = false;
    if (profile && !profile.first_video_at) {
      firstVideo = true;
      await svc.entities.Profile.update(profile.id, { first_video_at: nowIso() }).catch(() => {});
    }
    if (!job.notified) {
      await notify(svc, job.user_id, "video_ready", "Your video is ready! 🎬", "Tap to watch, download or share it.", `/jobs/${job.id}`);
      job = await updateJob(svc, job, { notified: true });
    }
    const createdMs = new Date(job.created_date || job.submitted_at || Date.now()).getTime();
    await track(svc, job.user_id, "generation_completed", {
      job_id: job.id, template: job.template_slug, seconds: Math.round((Date.now() - createdMs) / 1000),
      first_video: firstVideo,
      time_to_first_video_seconds: firstVideo && profile?.created_date
        ? Math.round((Date.now() - new Date(profile.created_date).getTime()) / 1000) : undefined,
    });
    return job;
  } catch (err) {
    console.error("[viralai] finalize failed", job.id, err);
    const attempts = (job.retry_count || 0) + 1;
    if (attempts >= MAX_FINALIZE_ATTEMPTS) {
      return failJob(svc, { ...job, status: "processing" }, "unknown", `finalize failed: ${(err as Error).message}`);
    }
    return updateJob(svc, job, { status: "processing", finalizing_started_at: null, retry_count: attempts });
  }
}

/**
 * Advances one job by at most one provider call. Never polls a task more often than
 * settings.limits.poll_min_seconds. Enforces the overall timeout.
 */
export async function advanceJob(svc: any, job: any, settings: Settings) {
  if (!job || TERMINAL.includes(job.status) || job.is_duplicate) return job;

  const startMs = new Date(job.submitted_at || job.created_date || Date.now()).getTime();
  const maxMs = settings.limits.max_job_minutes * 60 * 1000;
  const provider = getProvider(job.provider);
  if (!provider) return failJob(svc, job, "not_configured", `unknown provider ${job.provider}`);

  if (Date.now() - startMs > maxMs) {
    if (job.provider_job_id) await provider.cancel(job.provider_job_id, settings);
    return failJob(svc, job, "timeout", `exceeded ${settings.limits.max_job_minutes} minutes`);
  }

  if (!job.provider_job_id) {
    // Created but never submitted (submit crashed). Treat as failed after a short grace period.
    if (Date.now() - startMs > 2 * 60 * 1000) return failJob(svc, job, "unknown", "never submitted to provider");
    return job;
  }

  if (job.status === "finalizing") return finalizeJob(svc, job, settings);

  const last = job.last_polled_at ? new Date(job.last_polled_at).getTime() : 0;
  if (Date.now() - last < settings.limits.poll_min_seconds * 1000) return job;

  try {
    const s = await provider.getStatus(job.provider_job_id, settings);
    job = await updateJob(svc, job, {
      provider_status: s.rawStatus,
      last_polled_at: nowIso(),
      poll_count: (job.poll_count || 0) + 1,
      progress: s.progress ?? job.progress ?? 0,
      status: s.status === "queued" ? "submitted" : s.status === "processing" ? "processing" : job.status,
    });
    if (s.status === "completed") return finalizeJob(svc, job, settings);
    if (s.status === "failed") return failJob(svc, job, s.errorCode || "unknown", s.errorDetail || "");
    if (s.status === "cancelled") return failJob(svc, job, "cancelled", "cancelled at provider");
    return job;
  } catch (err) {
    // A failed status check is not a failed job — try again next poll (the timeout still applies).
    const code = err instanceof ProviderError ? err.code : "unknown";
    console.error("[viralai] status check failed", job.id, code, (err as Error).message);
    if (code === "not_configured") return failJob(svc, job, "not_configured", (err as Error).message);
    return updateJob(svc, job, { last_polled_at: nowIso(), internal_error: `status check: ${(err as Error).message}`.slice(0, 2000) });
  }
}

// Creates one generation job — exactly one per idempotency key.
//
// Order of operations (each step can stop the request with a friendly message):
//   1. account checks → 2. idempotency (return the existing job on refresh/double tap/retry)
//   3. style, plan, inputs, prompt, settings validation → 4. limits (daily, concurrency, global spend)
//   5. create job → 6. race check → 7. reserve credits → 8. submit to provider
// Credits are only charged later, when the output is safely stored (see shared/jobs.ts).
//
// body: { idempotency_key, template_slug, input_asset_ids: string[], prompt?, ratio?, duration? }

import { byCreated, fail, HttpError, handler, nowIso, ok, requireUser, startOfUtcDay, str } from "../../shared/http.ts";
import { ACTIVE, failJob, publicJob } from "../../shared/jobs.ts";
import { reserveCredits, getBalance } from "../../shared/ledger.ts";
import { getProvider, ProviderError } from "../../shared/providers/index.ts";
import { getProfile, track } from "../../shared/records.ts";
import { checkPrompt } from "../../shared/safety.ts";
import { getSettings } from "../../shared/settings.ts";
import { signedUrl } from "../../shared/storage.ts";

const PLAN_RANK: Record<string, number> = { free: 0, plus: 1, pro: 2 };
const KEY_RE = /^[A-Za-z0-9_-]{16,80}$/;

async function findByKey(svc: any, userId: string, key: string) {
  const rows = (await svc.entities.GenerationJob.filter({ user_id: userId, idempotency_key: key }, "created_date", 10)) || [];
  return rows.sort(byCreated);
}

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const settings = await getSettings(svc);

  // 1. Account
  const profile = await getProfile(svc, user.id);
  if (!profile?.onboarding_complete || !profile.age_confirmed) throw new HttpError("onboarding_required", "Please finish setting up your account first.");
  if (profile.status !== "active") throw new HttpError("account_inactive", "Your account can't create videos right now. Contact support.");

  // 2. Idempotency
  const key = str(body.idempotency_key, 80);
  if (!KEY_RE.test(key)) throw new HttpError("invalid_input", "Please refresh the page and try again.");
  const existing = (await findByKey(svc, user.id, key)).filter((j: any) => !j.is_duplicate);
  if (existing.length) return ok({ job: publicJob(existing[0]), existing: true });

  // 3. Style and inputs
  const slug = str(body.template_slug, 80);
  const templates = (await svc.entities.StyleTemplate.filter({ slug }, "created_date", 2)) || [];
  const template = templates[0];
  const isAdmin = user.role === "admin";
  if (!template || !(template.status === "live" || (isAdmin && template.status === "testing"))) {
    throw new HttpError("invalid_style", "That style isn't available right now. Please pick another one.");
  }
  if ((PLAN_RANK[profile.plan || "free"] ?? 0) < (PLAN_RANK[template.required_plan || "free"] ?? 0)) {
    throw new HttpError("plan_required", `This style is part of VIRALAI ${template.required_plan}.`);
  }
  const inputCount = template.input_count || 1;
  if (inputCount > 1 && !settings.feature_flags.duo_styles && !isAdmin) throw new HttpError("feature_off", "Two-person styles aren't available yet.");

  const assetIds: string[] = Array.isArray(body.input_asset_ids) ? body.input_asset_ids.map((x: unknown) => str(x, 80)).filter(Boolean) : [];
  if (assetIds.length !== 1) throw new HttpError("invalid_input", "Please add your photo first.");
  const asset = await svc.entities.MediaAsset.get(assetIds[0]).catch(() => null);
  const expectedType = inputCount > 1 ? "composite" : "upload";
  if (!asset || asset.user_id !== user.id || asset.deleted || asset.type !== expectedType) {
    throw new HttpError("invalid_input", "We couldn't find that photo. Please upload it again.");
  }
  const okStatus = settings.feature_flags.photo_safety_check ? ["approved"] : ["approved", "not_checked"];
  if (!okStatus.includes(asset.moderation_status)) throw new HttpError("photo_not_approved", "This photo can't be used. Please try a different one.");

  // Prompt
  const userPrompt = template.allow_user_prompt === false ? "" : str(body.prompt, settings.limits.max_prompt_chars);
  if (userPrompt) {
    const pc = checkPrompt(userPrompt, settings);
    if (!pc.allowed) throw new HttpError("prompt_blocked", pc.message!);
  }
  const fullPrompt = [template.prompt_text, userPrompt ? `Additional direction: ${userPrompt}` : ""].filter(Boolean).join(" ");

  // Settings
  const providerKey = template.provider_key || "runway";
  const provider = getProvider(providerKey);
  if (!provider) throw new HttpError("provider_unavailable", "Video creation is temporarily unavailable.");
  const model = template.model_id || settings.runway.default_model;
  const ratio = str(body.ratio, 20) || template.ratio || settings.runway.default_ratio;
  const duration = Number(body.duration) || Number(template.duration) || settings.runway.default_duration;
  const providerReq = { model, imageUrl: "https://placeholder.invalid/check", prompt: fullPrompt, ratio, duration };
  const v = provider.validate(providerReq, settings);
  if (!v.ok) throw new HttpError("invalid_settings", v.message);
  const est = provider.estimateCost(providerReq, settings);

  // 4. Limits
  const today = startOfUtcDay();
  const myRecent = (await svc.entities.GenerationJob.filter({ user_id: user.id }, "-created_date", 100)) || [];
  const real = myRecent.filter((j: any) => !j.is_duplicate);
  const active = real.filter((j: any) => ACTIVE.includes(j.status));
  const plan = profile.plan || "free";
  const maxConcurrent = (settings.limits.concurrent_jobs as Record<string, number>)[plan] ?? 1;
  if (active.length >= maxConcurrent) {
    throw new HttpError("limit_reached", maxConcurrent === 1
      ? "You already have a video in progress. Wait for it to finish, then make another."
      : `You can make ${maxConcurrent} videos at once. Wait for one to finish.`);
  }
  if (plan === "free" && !isAdmin) {
    const todayCount = real.filter((j: any) => j.created_date >= today && j.status !== "failed" && j.status !== "cancelled").length;
    if (todayCount >= settings.limits.free_daily_generations) {
      throw new HttpError("limit_reached", `Free accounts can make ${settings.limits.free_daily_generations} videos a day. Come back tomorrow!`);
    }
    // Global Free-tier spend ceiling (protects the AI budget).
    const allToday = (await svc.entities.GenerationJob.filter({ status: "completed" }, "-created_date", 2000)) || [];
    const spentToday = allToday.filter((j: any) => j.created_date >= today).reduce((s: number, j: any) => s + (Number(j.provider_cost_usd) || 0), 0);
    if (spentToday + est.usd > settings.limits.free_daily_global_spend_usd) {
      await svc.entities.AuditLog.create({ action: "spend.free_ceiling_reached", after: { spentToday, ceiling: settings.limits.free_daily_global_spend_usd } }).catch(() => {});
      throw new HttpError("limit_reached", "VIRALAI is super busy today, so free videos are paused until tomorrow. Thanks for your patience!");
    }
  }

  const cost = Math.max(0, Math.trunc(template.credit_cost ?? settings.economics.default_credit_cost));
  const balance = await getBalance(svc, user.id);
  if (balance < cost) {
    return fail("insufficient_credits", `This style costs ${cost} credits and you have ${balance}.`, { balance });
  }

  // 5. Create the job
  let job = await svc.entities.GenerationJob.create({
    user_id: user.id,
    provider: providerKey,
    model,
    generation_type: "image_to_video",
    template_slug: template.slug,
    template_id: template.id,
    input_asset_ids: [asset.id],
    prompt: userPrompt,
    settings: { ratio, duration },
    idempotency_key: key,
    status: "queued",
    progress: 0,
    credit_state: "none",
    credits_reserved: 0,
    provider_credits: est.providerCredits,
    provider_cost_usd: 0,
  });

  // 6. Race check: two requests with the same key — the earliest job wins.
  const same = (await findByKey(svc, user.id, key)).filter((j: any) => !j.is_duplicate);
  if (same.length > 1 && same[0].id !== job.id) {
    await svc.entities.GenerationJob.update(job.id, { is_duplicate: true, status: "cancelled", error_code: "cancelled", completed_at: nowIso() });
    return ok({ job: publicJob(same[0]), existing: true });
  }

  // 7. Reserve credits
  const r = await reserveCredits(svc, user.id, job.id, cost);
  if (!r.ok) {
    job = await failJob(svc, job, "insufficient_credits", "reservation failed");
    return fail("insufficient_credits", `This style costs ${cost} credits and you have ${r.balance ?? 0}.`, { job: publicJob(job), balance: r.balance ?? 0 });
  }
  job = { ...job, ...(await svc.entities.GenerationJob.update(job.id, { credit_state: "reserved", credits_reserved: cost })), credit_state: "reserved", credits_reserved: cost };

  // 8. Submit
  try {
    const imageUrl = await signedUrl(svc, asset.file_uri, 3600);
    const { providerJobId } = await provider.submit({ ...providerReq, imageUrl }, settings);
    const patch = { status: "submitted", provider_job_id: providerJobId, submitted_at: nowIso(), last_polled_at: nowIso() };
    job = { ...job, ...(await svc.entities.GenerationJob.update(job.id, patch)), ...patch };
  } catch (err) {
    const code = err instanceof ProviderError ? err.code : "unknown";
    job = await failJob(svc, job, code, (err as Error).message);
    return fail(job.error_code, job.error_message, { job: publicJob(job) });
  }

  await track(svc, user.id, "generation_created", { job_id: job.id, template: template.slug, model, ratio, duration, credits: cost });
  return ok({ job: publicJob(job) });
}));

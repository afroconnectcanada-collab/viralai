// Runway developer API adapter (api.dev.runwayml.com) — VIRALAI's initial video provider.
//
// Checked against Runway's developer docs in December 2026. Re-verify before going live:
//   POST /v1/image_to_video     body: model, promptImage, promptText, ratio, duration, contentModeration
//   GET  /v1/tasks/{id}         status: PENDING | THROTTLED | RUNNING | SUCCEEDED | FAILED | CANCELLED
//   DELETE /v1/tasks/{id}       cancels (or deletes) a task
//   GET  /v1/organization       credit balance / tier (used to verify the key)
// Headers: Authorization: Bearer <RUNWAYML_API_SECRET>, X-Runway-Version: <settings.runway.api_version>
// Model, version, ratios, durations and cost rates all come from admin settings, not code.

import type { Settings } from "../settings.ts";
import { getSecret, SECRET_NAMES } from "../secrets.ts";
import {
  type ProviderAdapter, ProviderError, type GenerationRequest, type ModelInfo,
  type ProviderErrorCode, type StatusResult,
} from "./types.ts";

async function apiKey(): Promise<string> {
  const key = await getSecret(SECRET_NAMES.runway);
  if (!key) throw new ProviderError("not_configured", `Missing secret ${SECRET_NAMES.runway}`);
  return key;
}

function mapHttpError(status: number, bodyText: string): ProviderError {
  if (status === 429) return new ProviderError("rate_limited", `Runway rate limit: ${bodyText}`, true);
  if (status >= 500) return new ProviderError("provider_unavailable", `Runway ${status}: ${bodyText}`, true);
  if (status === 401 || status === 403) return new ProviderError("not_configured", `Runway auth ${status}: ${bodyText}`);
  if (/safety|moderation|content/i.test(bodyText)) return new ProviderError("content_rejected", `Runway ${status}: ${bodyText}`);
  if (status === 400 || status === 422) return new ProviderError("invalid_input", `Runway ${status}: ${bodyText}`);
  return new ProviderError("unknown", `Runway ${status}: ${bodyText}`);
}

function mapFailureCode(code?: string, failure?: string): ProviderErrorCode {
  const c = `${code || ""} ${failure || ""}`.toUpperCase();
  if (c.includes("SAFETY") || c.includes("MODERATION")) return "content_rejected";
  if (c.includes("ASSET") || c.includes("INPUT") || c.includes("INVALID")) return "invalid_input";
  if (c.includes("THROTTL") || c.includes("RATE")) return "rate_limited";
  if (c.includes("INTERNAL")) return "provider_unavailable";
  return "unknown";
}

async function call(settings: Settings, method: string, path: string, body?: unknown, timeoutMs = 30_000) {
  const key = await apiKey();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${settings.runway.base_url}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "X-Runway-Version": settings.runway.api_version,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    if (!res.ok) throw mapHttpError(res.status, text.slice(0, 500));
    return text ? JSON.parse(text) : {};
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if ((err as Error)?.name === "AbortError") throw new ProviderError("timeout", `Runway ${method} ${path} timed out`, true);
    throw new ProviderError("provider_unavailable", `Runway network error: ${(err as Error)?.message}`, true);
  } finally {
    clearTimeout(timer);
  }
}

export const runway: ProviderAdapter = {
  key: "runway",
  name: "Runway (developer API)",

  listModels(settings: Settings): ModelInfo[] {
    const r = settings.runway;
    return Object.keys(r.provider_credits_per_second).map((id) => ({
      id,
      label: id,
      generationType: "image_to_video",
      ratios: r.allowed_ratios[id] || [],
      durations: r.allowed_durations[id] || [],
      providerCreditsPerSecond: r.provider_credits_per_second[id],
      usdPerProviderCredit: r.usd_per_provider_credit,
    }));
  },

  validate(req: GenerationRequest, settings: Settings) {
    const model = this.listModels(settings).find((m) => m.id === req.model);
    if (!model) return { ok: false, message: `Model ${req.model} is not enabled.` };
    if (!req.imageUrl) return { ok: false, message: "A photo is required for this style." };
    if (model.ratios.length && !model.ratios.includes(req.ratio)) return { ok: false, message: `Aspect ratio ${req.ratio} isn't available for this style.` };
    if (model.durations.length && !model.durations.includes(req.duration)) return { ok: false, message: `${req.duration}s isn't available for this style.` };
    if ((req.prompt || "").length > 1000) return { ok: false, message: "Prompt is too long." };
    return { ok: true };
  },

  estimateCost(req: GenerationRequest, settings: Settings) {
    const rate = settings.runway.provider_credits_per_second[req.model] ?? 0;
    const providerCredits = rate * req.duration;
    return { providerCredits, usd: Math.round(providerCredits * settings.runway.usd_per_provider_credit * 10000) / 10000 };
  },

  async submit(req: GenerationRequest, settings: Settings) {
    const body: Record<string, unknown> = {
      model: req.model,
      promptImage: req.imageUrl,
      ratio: req.ratio,
      duration: req.duration,
      contentModeration: { publicFigureThreshold: settings.runway.public_figure_threshold },
    };
    if (req.prompt) body.promptText = req.prompt.slice(0, 1000);

    // Up to 3 attempts for retryable errors (rate limit, 5xx, network), with backoff.
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await call(settings, "POST", "/v1/image_to_video", body);
        if (!res?.id) throw new ProviderError("unknown", "Runway returned no task id");
        return { providerJobId: String(res.id) };
      } catch (err) {
        lastErr = err;
        if (!(err instanceof ProviderError) || !err.retryable) throw err;
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
    throw lastErr;
  },

  async getStatus(providerJobId: string, settings: Settings): Promise<StatusResult> {
    const t = await call(settings, "GET", `/v1/tasks/${encodeURIComponent(providerJobId)}`);
    const raw = String(t?.status || "UNKNOWN").toUpperCase();
    switch (raw) {
      case "PENDING":
      case "THROTTLED":
        return { status: "queued", rawStatus: raw, progress: 0 };
      case "RUNNING":
        return { status: "processing", rawStatus: raw, progress: typeof t.progress === "number" ? t.progress : undefined };
      case "SUCCEEDED":
        return { status: "completed", rawStatus: raw, progress: 1, outputUrls: Array.isArray(t.output) ? t.output : [] };
      case "CANCELLED":
        return { status: "cancelled", rawStatus: raw };
      case "FAILED":
        return {
          status: "failed", rawStatus: raw,
          errorCode: mapFailureCode(t.failureCode, t.failure),
          errorDetail: `${t.failureCode || ""} ${t.failure || ""}`.trim(),
        };
      default:
        return { status: "processing", rawStatus: raw };
    }
  },

  async fetchOutput(providerJobId: string, settings: Settings) {
    const s = await this.getStatus(providerJobId, settings);
    const url = s.outputUrls?.[0];
    if (s.status !== "completed" || !url) throw new ProviderError("unknown", "Output not available yet");
    return { url, mime: "video/mp4" };
  },

  async cancel(providerJobId: string, settings: Settings) {
    try {
      await call(settings, "DELETE", `/v1/tasks/${encodeURIComponent(providerJobId)}`);
    } catch (err) {
      console.error("[viralai] runway cancel failed (continuing)", err);
    }
  },

  async verify(settings: Settings) {
    const key = await getSecret(SECRET_NAMES.runway);
    if (!key) return { status: "awaiting_credentials", detail: `Add the secret ${SECRET_NAMES.runway} in Base44 → Secrets.` };
    try {
      const org = await call(settings, "GET", "/v1/organization");
      const credits = org?.creditBalance ?? org?.credit_balance;
      return { status: "connected", detail: credits !== undefined ? `Connected. Runway credit balance: ${credits}` : "Connected." };
    } catch (err) {
      return { status: "error", detail: (err as Error).message };
    }
  },
};

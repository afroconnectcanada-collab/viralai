// The provider contract. The rest of VIRALAI never talks to an AI provider directly —
// only through an adapter that implements this interface. Adding fal.ai or the Base44
// AI Gateway later means writing one new adapter file and registering it in index.ts.

import type { Settings } from "../settings.ts";

/** Shared error codes. Every provider's errors are translated into one of these. */
export type ProviderErrorCode =
  | "invalid_input" | "content_rejected" | "rate_limited"
  | "provider_unavailable" | "timeout" | "not_configured" | "unknown";

export type NormalizedStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";

export type ModelInfo = {
  id: string;
  label: string;
  generationType: "image_to_video" | "text_to_video" | "image";
  ratios: string[];
  durations: number[];
  providerCreditsPerSecond: number;
  usdPerProviderCredit: number;
};

export type GenerationRequest = {
  model: string;
  imageUrl?: string; // short-lived signed URL of the input photo
  prompt: string; // hidden template prompt + optional user prompt
  ratio: string;
  duration: number;
};

export type CostEstimate = { providerCredits: number; usd: number };

export type StatusResult = {
  status: NormalizedStatus;
  rawStatus: string;
  progress?: number;
  errorCode?: ProviderErrorCode;
  errorDetail?: string;
  outputUrls?: string[];
};

export class ProviderError extends Error {
  code: ProviderErrorCode;
  retryable: boolean;
  constructor(code: ProviderErrorCode, message: string, retryable = false) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ProviderAdapter {
  key: string;
  name: string;
  listModels(settings: Settings): ModelInfo[];
  validate(req: GenerationRequest, settings: Settings): { ok: true } | { ok: false; message: string };
  estimateCost(req: GenerationRequest, settings: Settings): CostEstimate;
  submit(req: GenerationRequest, settings: Settings): Promise<{ providerJobId: string }>;
  getStatus(providerJobId: string, settings: Settings): Promise<StatusResult>;
  /** Returns a URL VIRALAI downloads immediately and copies into its own storage. */
  fetchOutput(providerJobId: string, settings: Settings): Promise<{ url: string; mime: string }>;
  cancel(providerJobId: string, settings: Settings): Promise<void>;
  /** Lightweight credential/connectivity check for the admin dashboard. */
  verify(settings: Settings): Promise<{ status: "connected" | "awaiting_credentials" | "error"; detail: string }>;
}

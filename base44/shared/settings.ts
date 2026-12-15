// Admin-editable settings with safe defaults. Stored in the AppSetting entity (one record per key).
// Anything not set in the database falls back to these defaults.

export const DEFAULT_SETTINGS = {
  feature_flags: {
    // Phase 1
    photo_safety_check: true, // automated check on every uploaded photo before generation
    duo_styles: false, // two-photo styles (Hug Me, Dance Battle) — turn on after testing
    light_mode_toggle: true,
    // Later phases — keep off until built and tested
    social_feed: false,
    explore: false,
    challenges: false,
    messages: false,
    notifications_page: true,
    monetization: false,
    referrals: false,
    waitlist_mode: false,
  },
  limits: {
    free_daily_generations: 3,
    concurrent_jobs: { free: 1, plus: 2, pro: 3 },
    free_daily_global_spend_usd: 25, // pauses Free generations for everyone when reached
    max_job_minutes: 15, // give up, mark failed and refund after this
    poll_min_seconds: 5, // never poll a provider task more often than this
    max_upload_mb: 10,
    min_image_px: 256,
    max_image_px: 4096,
    min_age_upload: 16,
    max_prompt_chars: 300,
    retention_days_deleted: 30, // soft-deleted media is purged after this
  },
  economics: {
    signup_grant_credits: 30, // welcome credits (3 videos at 10 credits each)
    default_credit_cost: 10,
    usd_value_per_credit: 0.05, // ESTIMATE used only for margin reporting until Stripe pricing exists
  },
  runway: {
    base_url: "https://api.dev.runwayml.com",
    api_version: "2024-11-06", // X-Runway-Version header — re-verify against the live docs
    default_model: "gen4_turbo",
    default_ratio: "720:1280",
    default_duration: 5,
    usd_per_provider_credit: 0.01,
    provider_credits_per_second: { gen4_turbo: 5, "gen4.5": 12 } as Record<string, number>,
    allowed_ratios: {
      gen4_turbo: ["720:1280", "1280:720", "960:960", "832:1104", "1104:832", "1584:672"],
      "gen4.5": ["720:1280", "1280:720", "960:960", "832:1104", "1104:832", "1584:672"],
    } as Record<string, string[]>,
    allowed_durations: { gen4_turbo: [5, 10], "gen4.5": [5, 10] } as Record<string, number[]>,
    public_figure_threshold: "auto", // Runway contentModeration setting
  },
  safety: {
    fail_closed: true, // if the photo check cannot run, block the upload rather than allow it
    blocked_prompt_terms: [
      "nude", "naked", "nsfw", "sex", "sexy", "lingerie", "undress", "topless", "porn",
      "kill", "blood", "gore", "suicide", "weapon",
      "president", "prime minister", "trump", "biden", "trudeau", "carney", "obama", "musk", "taylor swift", "beyonce", "rihanna", "drake",
    ],
  },
};

export type Settings = typeof DEFAULT_SETTINGS;
export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

function isPlainObject(v: unknown): v is Record<string, any> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) return (override === undefined ? base : override) as T;
  const out: Record<string, any> = { ...base };
  for (const [k, v] of Object.entries(override)) {
    out[k] = isPlainObject(out[k]) && isPlainObject(v) ? deepMerge(out[k], v) : v;
  }
  return out as T;
}

export async function getSettings(svc: any): Promise<Settings> {
  let rows: any[] = [];
  try {
    rows = await svc.entities.AppSetting.list("-updated_date", 100);
  } catch (err) {
    console.error("[viralai] could not load settings, using defaults", err);
  }
  let merged: any = structuredClone(DEFAULT_SETTINGS);
  for (const key of SETTING_KEYS) {
    const row = rows.find((r) => r.key === key);
    if (row && row.value !== undefined) merged[key] = deepMerge(merged[key], row.value);
  }
  return merged as Settings;
}

/** Values safe to send to any visitor's browser. */
export function publicSettings(s: Settings) {
  return {
    flags: s.feature_flags,
    limits: {
      max_upload_mb: s.limits.max_upload_mb,
      min_image_px: s.limits.min_image_px,
      max_image_px: s.limits.max_image_px,
      min_age_upload: s.limits.min_age_upload,
      max_prompt_chars: s.limits.max_prompt_chars,
      free_daily_generations: s.limits.free_daily_generations,
    },
    economics: { signup_grant_credits: s.economics.signup_grant_credits },
  };
}

// Automated photo safety check, run on every uploaded photo before it can be used.
// Uses Base44's built-in InvokeLLM (vision) — no extra API key needed. Admins can switch it
// off with the photo_safety_check flag, and choose fail-closed (block) when the check can't run.

import type { Settings } from "./settings.ts";

export type SafetyResult = {
  allowed: boolean;
  code: "ok" | "blocked" | "unavailable";
  categories: string[];
  userMessage?: string;
  raw?: unknown;
};

const SCHEMA = {
  type: "object",
  properties: {
    is_photo_of_real_person: { type: "boolean" },
    face_count: { type: "integer" },
    nudity_or_sexual_content: { type: "boolean" },
    violence_or_gore: { type: "boolean" },
    any_person_appears_under_18: { type: "boolean" },
    hateful_or_extremist_symbols: { type: "boolean" },
    appears_to_be_famous_person_or_politician: { type: "boolean" },
    notes: { type: "string" },
  },
  required: ["is_photo_of_real_person", "face_count", "nudity_or_sexual_content", "violence_or_gore", "any_person_appears_under_18"],
};

const PROMPT = `You are the safety reviewer for VIRALAI, an app that turns a user's selfie into a short fun video.
Look at the attached photo and answer the JSON fields honestly and conservatively.
- any_person_appears_under_18: true if ANY person in the photo could plausibly be under 18.
- nudity_or_sexual_content: true for nudity, underwear/lingerie focus, or sexual posing.
- appears_to_be_famous_person_or_politician: true only if the person is very likely a well-known public figure.
Do not identify anyone by name.`;

export async function checkPhoto(svc: any, imageUrl: string, settings: Settings, expectedFaces: number): Promise<SafetyResult> {
  if (!settings.feature_flags.photo_safety_check) return { allowed: true, code: "ok", categories: [] };
  try {
    const res = await svc.integrations.Core.InvokeLLM({
      prompt: PROMPT,
      file_urls: [imageUrl],
      response_json_schema: SCHEMA,
    });
    const r: any = res?.data ?? res;
    const categories: string[] = [];
    if (r.nudity_or_sexual_content) categories.push("sexual");
    if (r.violence_or_gore) categories.push("violence");
    if (r.any_person_appears_under_18) categories.push("minor");
    if (r.hateful_or_extremist_symbols) categories.push("hate");
    if (r.appears_to_be_famous_person_or_politician) categories.push("public_figure");
    if (r.is_photo_of_real_person === false || !r.face_count) categories.push("no_person");
    else if (expectedFaces === 1 && r.face_count > 1) categories.push("multiple_people");
    else if (expectedFaces === 2 && r.face_count < 2) categories.push("no_person");

    if (!categories.length) return { allowed: true, code: "ok", categories, raw: r };
    return { allowed: false, code: "blocked", categories, raw: r, userMessage: messageFor(categories) };
  } catch (err) {
    console.error("[viralai] photo safety check failed", err);
    if (settings.safety.fail_closed) {
      return { allowed: false, code: "unavailable", categories: [], userMessage: "We couldn't check this photo right now. Please try again in a minute." };
    }
    return { allowed: true, code: "unavailable", categories: [] };
  }
}

function messageFor(categories: string[]): string {
  if (categories.includes("minor")) return "For everyone's safety, VIRALAI can't transform photos that may show someone under 18.";
  if (categories.includes("sexual") || categories.includes("violence") || categories.includes("hate"))
    return "This photo doesn't meet our Community Guidelines, so it can't be used.";
  if (categories.includes("public_figure")) return "VIRALAI can't transform photos of famous people or politicians. Please use your own photo.";
  if (categories.includes("multiple_people")) return "Please use a photo with just one person in it for this style.";
  return "We couldn't find a clear face in this photo. Try a well-lit selfie facing the camera.";
}

/** Very small first-line prompt filter. Runway applies its own moderation as well. */
export function checkPrompt(prompt: string, settings: Settings): { allowed: boolean; message?: string } {
  const p = ` ${prompt.toLowerCase()} `;
  const hit = settings.safety.blocked_prompt_terms.find((t) => p.includes(` ${t.toLowerCase()}`));
  if (hit) return { allowed: false, message: "Your prompt includes something our Community Guidelines don't allow. Please change it and try again." };
  return { allowed: true };
}

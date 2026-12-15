// Username + minimum-age confirmation + acceptance of Terms and Community Guidelines.
// Required before a user can upload a face photo. Consent wording is stored exactly as shown.

import { HttpError, handler, nowIso, ok, requireUser, str } from "../../shared/http.ts";
import { getProfile } from "../../shared/records.ts";
import { getSettings } from "../../shared/settings.ts";

const USERNAME = /^[a-z0-9_]{3,24}$/;
const RESERVED = new Set(["admin", "viralai", "official", "support", "help", "moderator", "staff", "root", "system"]);

Deno.serve(handler(async ({ base44, svc, body, req }) => {
  const user = await requireUser(base44);
  const settings = await getSettings(svc);
  const profile = await getProfile(svc, user.id);
  if (!profile) throw new HttpError("no_profile", "Please refresh the page and try again.");

  const username = str(body.username, 24).toLowerCase();
  if (!USERNAME.test(username)) throw new HttpError("invalid_username", "Usernames are 3–24 characters: lowercase letters, numbers and underscores.");
  if (RESERVED.has(username)) throw new HttpError("username_taken", "That username isn't available.");
  const taken = (await svc.entities.Profile.filter({ username }, "created_date", 5)) || [];
  if (taken.some((p: any) => p.user_id !== user.id)) throw new HttpError("username_taken", "That username is taken. Try another one.");

  if (body.age_confirmed !== true) throw new HttpError("age_required", `You must be ${settings.limits.min_age_upload} or older to upload photos on VIRALAI.`);
  if (body.terms_accepted !== true) throw new HttpError("terms_required", "Please accept the Terms and Community Guidelines to continue.");

  const ua = str(req.headers.get("user-agent") || "", 300);
  const ageText = str(body.age_wording, 500) || `I confirm I am ${settings.limits.min_age_upload} or older.`;
  const termsText = str(body.terms_wording, 500) || "I agree to the VIRALAI Terms of Service, Privacy Policy and Community Guidelines.";
  await svc.entities.ConsentRecord.create({ user_id: user.id, consent_type: "age_confirmation", wording_version: "v1", wording_text: ageText, accepted_at: nowIso(), user_agent: ua });
  await svc.entities.ConsentRecord.create({ user_id: user.id, consent_type: "terms_acceptance", wording_version: "v1", wording_text: termsText, accepted_at: nowIso(), user_agent: ua });

  await svc.entities.Profile.update(profile.id, {
    username,
    display_name: str(body.display_name, 40) || profile.display_name || username,
    age_confirmed: true,
    age_confirmed_at: nowIso(),
    terms_accepted_at: nowIso(),
    onboarding_complete: true,
  });
  return ok({ profile: await getProfile(svc, user.id) });
}));

// Registers a photo the browser has already uploaded to Base44 private storage.
// The server re-checks everything: real file type, size, dimensions, no EXIF/GPS,
// consent, and the automated photo safety check. Only approved photos can be used.
//
// body: { file_uri, kind: "single" | "duo_composite", consent: { accepted, wording },
//         second_person: { accepted, wording, is_viralai_user } }

import { HttpError, handler, nowIso, ok, requireUser, str } from "../../shared/http.ts";
import { inspectImage } from "../../shared/images.ts";
import { getProfile, track } from "../../shared/records.ts";
import { checkPhoto } from "../../shared/safety.ts";
import { getSettings } from "../../shared/settings.ts";
import { downloadBytes, signedUrl } from "../../shared/storage.ts";

Deno.serve(handler(async ({ base44, svc, body, req }) => {
  const user = await requireUser(base44);
  const settings = await getSettings(svc);
  const profile = await getProfile(svc, user.id);
  if (!profile?.onboarding_complete || !profile.age_confirmed) throw new HttpError("onboarding_required", "Please finish setting up your account first.");
  if (profile.status !== "active") throw new HttpError("account_inactive", "Your account can't create videos right now. Contact support.");

  const fileUri = str(body.file_uri, 1000);
  if (!fileUri) throw new HttpError("invalid_input", "Upload failed. Please try again.");
  const kind = body.kind === "duo_composite" ? "duo_composite" : "single";
  if (kind === "duo_composite" && !settings.feature_flags.duo_styles && user.role !== "admin") {
    throw new HttpError("feature_off", "Two-person styles aren't available yet.");
  }

  if (body.consent?.accepted !== true) throw new HttpError("consent_required", "Please confirm you're the person in this photo or have their permission.");
  if (kind === "duo_composite" && body.second_person?.accepted !== true) {
    throw new HttpError("consent_required", "Please confirm you have the other person's permission to use their photo.");
  }

  // Inspect the actual bytes.
  const url = await signedUrl(svc, fileUri, 900);
  const maxBytes = settings.limits.max_upload_mb * 1024 * 1024;
  let bytes: Uint8Array;
  try {
    ({ bytes } = await downloadBytes(url, maxBytes, 30_000));
  } catch {
    throw new HttpError("too_large", `Photos must be under ${settings.limits.max_upload_mb} MB.`);
  }
  const info = inspectImage(bytes);
  if (!info.mime) throw new HttpError("bad_type", "Please upload a JPEG, PNG or WebP photo.");
  const { min_image_px: minPx, max_image_px: maxPx } = settings.limits;
  if (Math.min(info.width, info.height) < minPx) throw new HttpError("too_small", `This photo is too small. Use one at least ${minPx}px wide.`);
  if (Math.max(info.width, info.height) > maxPx) throw new HttpError("too_big", `This photo is too large. Use one under ${maxPx}px.`);
  if (info.hasExif) throw new HttpError("exif_present", "Please upload through the VIRALAI app so we can remove location data from your photo.");

  const asset = await svc.entities.MediaAsset.create({
    user_id: user.id,
    type: kind === "duo_composite" ? "composite" : "upload",
    file_uri: fileUri,
    mime_type: info.mime,
    size_bytes: bytes.byteLength,
    width: info.width,
    height: info.height,
    visibility: "private",
    moderation_status: settings.feature_flags.photo_safety_check ? "pending" : "not_checked",
    exif_stripped: true,
  });

  const ua = str(req.headers.get("user-agent") || "", 300);
  await svc.entities.ConsentRecord.create({
    user_id: user.id, asset_id: asset.id, consent_type: "self_or_permission", wording_version: "v1",
    wording_text: str(body.consent?.wording, 500) || "I am the person in this photo, or I have their permission.",
    accepted_at: nowIso(), user_agent: ua,
  });
  if (kind === "duo_composite") {
    await svc.entities.ConsentRecord.create({
      user_id: user.id, asset_id: asset.id, consent_type: "second_person_permission", wording_version: "v1",
      wording_text: str(body.second_person?.wording, 500) || "I have the other person's permission to use their photo in this video.",
      accepted_at: nowIso(), user_agent: ua,
    });
  }

  const safety = await checkPhoto(svc, url, settings, kind === "duo_composite" ? 2 : 1);
  if (settings.feature_flags.photo_safety_check) {
    await svc.entities.MediaAsset.update(asset.id, {
      moderation_status: safety.allowed ? "approved" : "rejected",
      safety_result: { code: safety.code, categories: safety.categories },
    });
  }
  if (!safety.allowed) {
    if (safety.code === "blocked") {
      await svc.entities.ModerationEvent.create({
        user_id: user.id, asset_id: asset.id, source: "photo_safety_check",
        category: safety.categories.join(","), decision: "blocked", details: safety.raw as any,
      }).catch(() => {});
    }
    await track(svc, user.id, "upload_blocked", { code: safety.code, categories: safety.categories });
    return ok({ allowed: false, message: safety.userMessage, asset: { id: asset.id, moderation_status: "rejected" } });
  }

  await track(svc, user.id, "upload_registered", { kind });
  return ok({ allowed: true, asset: { id: asset.id, width: info.width, height: info.height, moderation_status: safety.code === "ok" && settings.feature_flags.photo_safety_check ? "approved" : "not_checked" } });
}));

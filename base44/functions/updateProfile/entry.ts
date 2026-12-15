// Lets a user edit their own display name, bio, avatar and profile visibility.
// Balance, plan, status and username rules are never editable here.

import { HttpError, handler, ok, requireUser, str } from "../../shared/http.ts";
import { getProfile } from "../../shared/records.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const profile = await getProfile(svc, user.id);
  if (!profile) throw new HttpError("no_profile", "Please refresh the page and try again.");

  const patch: Record<string, unknown> = {};
  if (body.display_name !== undefined) patch.display_name = str(body.display_name, 40);
  if (body.bio !== undefined) patch.bio = str(body.bio, 160);
  if (body.profile_visibility !== undefined) {
    if (!["public", "private"].includes(body.profile_visibility)) throw new HttpError("invalid", "Invalid visibility.");
    patch.profile_visibility = body.profile_visibility;
  }
  if (body.avatar_url !== undefined) {
    const url = str(body.avatar_url, 1000);
    if (url && !/^https:\/\//.test(url)) throw new HttpError("invalid", "Avatar must be an uploaded image.");
    patch.avatar_url = url;
  }
  await svc.entities.Profile.update(profile.id, patch);
  return ok({ profile: await getProfile(svc, user.id) });
}));

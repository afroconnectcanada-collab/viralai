// Public: the data for a /v/:shareId page. Works without logging in.
// Only videos their owner made unlisted or public, not deleted, not removed by moderation.
// body: { share_id }

import { HttpError, handler, ok, str } from "../../shared/http.ts";
import { track } from "../../shared/records.ts";
import { signedUrl } from "../../shared/storage.ts";

Deno.serve(handler(async ({ svc, body }) => {
  const shareId = str(body.share_id, 40);
  if (!/^[A-Za-z0-9]{8,40}$/.test(shareId)) throw new HttpError("not_found", "This video isn't available.");
  const rows = (await svc.entities.MediaAsset.filter({ share_id: shareId }, "created_date", 2)) || [];
  const a = rows[0];
  if (!a || a.deleted || a.visibility === "private" || a.moderation_status === "rejected" || a.type !== "output") {
    throw new HttpError("not_found", "This video isn't available. It may be private or removed.");
  }
  const profiles = (await svc.entities.Profile.filter({ user_id: a.user_id }, "created_date", 1)) || [];
  const p = profiles[0];
  const templates = a.template_slug ? (await svc.entities.StyleTemplate.filter({ slug: a.template_slug }, "created_date", 1)) || [] : [];
  const t = templates[0];
  await track(svc, undefined, "share_view", { asset_id: a.id });
  return ok({
    video: {
      url: await signedUrl(svc, a.file_uri, 3600),
      title: a.title || "",
      caption: a.caption || "",
      created_date: a.created_date,
      style: t && t.status === "live" ? { slug: t.slug, name: t.name } : null,
      creator: p && p.profile_visibility !== "private" ? { username: p.username, display_name: p.display_name, avatar_url: p.avatar_url } : null,
    },
  });
}));

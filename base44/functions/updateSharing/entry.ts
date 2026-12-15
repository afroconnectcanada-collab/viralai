// Owner sets a video's visibility, title and caption.
// "unlisted" = anyone with the link can watch. "public" is reserved for the Phase 2 feed.
// body: { asset_id, visibility?, title?, caption? }

import { HttpError, handler, ok, randomId, requireUser, str } from "../../shared/http.ts";
import { track } from "../../shared/records.ts";
import { getSettings } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const asset = await svc.entities.MediaAsset.get(str(body.asset_id, 80)).catch(() => null);
  if (!asset || asset.user_id !== user.id || asset.deleted || asset.type !== "output") throw new HttpError("not_found", "We couldn't find that video.");

  const settings = await getSettings(svc);
  const patch: Record<string, unknown> = {};
  if (body.visibility !== undefined) {
    const allowed = settings.feature_flags.social_feed ? ["private", "unlisted", "public"] : ["private", "unlisted"];
    if (!allowed.includes(body.visibility)) throw new HttpError("invalid", "That sharing option isn't available yet.");
    patch.visibility = body.visibility;
    if (!asset.share_id) patch.share_id = randomId(14);
  }
  if (body.title !== undefined) patch.title = str(body.title, 80);
  if (body.caption !== undefined) patch.caption = str(body.caption, 300);

  const updated = await svc.entities.MediaAsset.update(asset.id, patch);
  const result = { ...asset, ...patch, ...(updated || {}) };
  if (patch.visibility && patch.visibility !== "private") await track(svc, user.id, "share_link_created", { asset_id: asset.id });
  return ok({ asset: { id: result.id, visibility: result.visibility, share_id: result.share_id, title: result.title, caption: result.caption } });
}));

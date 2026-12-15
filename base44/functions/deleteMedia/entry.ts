// Owner (or admin) deletes a video or photo. It disappears immediately (private + soft-deleted)
// and is scheduled for permanent purge after the retention period.
// body: { asset_id }

import { HttpError, handler, ok, requireUser, str } from "../../shared/http.ts";
import { audit, track } from "../../shared/records.ts";
import { getSettings } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const asset = await svc.entities.MediaAsset.get(str(body.asset_id, 80)).catch(() => null);
  if (!asset || (asset.user_id !== user.id && user.role !== "admin")) throw new HttpError("not_found", "We couldn't find that item.");
  if (asset.deleted) return ok({ deleted: true });

  const settings = await getSettings(svc);
  const purgeAt = new Date(Date.now() + settings.limits.retention_days_deleted * 86400_000).toISOString();
  await svc.entities.MediaAsset.update(asset.id, { deleted: true, visibility: "private", delete_after: purgeAt });
  if (user.role === "admin" && asset.user_id !== user.id) await audit(svc, user, "media.delete", "MediaAsset", asset.id);
  await track(svc, user.id, "media_deleted", { asset_id: asset.id, type: asset.type });
  return ok({ deleted: true });
}));

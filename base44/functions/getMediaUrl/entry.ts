// Short-lived signed URLs for media the caller is allowed to see.
// body: { asset_ids: string[] }  →  { urls: { [assetId]: url } }

import { handler, ok, requireUser, str } from "../../shared/http.ts";
import { signedUrl } from "../../shared/storage.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const ids: string[] = (Array.isArray(body.asset_ids) ? body.asset_ids : []).slice(0, 50).map((x: unknown) => str(x, 80));
  const urls: Record<string, string> = {};
  for (const id of ids) {
    const a = await svc.entities.MediaAsset.get(id).catch(() => null);
    if (!a || a.deleted) continue;
    const allowed = a.user_id === user.id || user.role === "admin" || (a.visibility !== "private" && a.moderation_status !== "rejected");
    if (allowed) urls[id] = await signedUrl(svc, a.file_uri, 3600);
  }
  return ok({ urls });
}));

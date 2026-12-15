// Admin: safety queue. Lists moderation events and takedown requests; resolves takedowns;
// removes or restores a video.
// body: { action: "list" }
//     | { action: "resolve_takedown", id, status: "removed" | "rejected" | "reviewing", notes }
//     | { action: "remove_asset" | "restore_asset", asset_id, notes }
//     | { action: "mark_reviewed", event_id }

import { HttpError, handler, nowIso, ok, requireAdmin, str } from "../../shared/http.ts";
import { audit, notify } from "../../shared/records.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const admin = await requireAdmin(base44);

  switch (body.action) {
    case "resolve_takedown": {
      const t = await svc.entities.TakedownRequest.get(str(body.id, 80)).catch(() => null);
      if (!t) throw new HttpError("not_found", "Request not found.");
      const status = ["removed", "rejected", "reviewing"].includes(body.status) ? body.status : "reviewing";
      await svc.entities.TakedownRequest.update(t.id, { status, outcome_notes: str(body.notes, 2000), resolved_at: status === "reviewing" ? null : nowIso() });
      if (status === "removed" && t.share_id) {
        const rows = (await svc.entities.MediaAsset.filter({ share_id: t.share_id }, "created_date", 1)) || [];
        if (rows[0]) {
          await svc.entities.MediaAsset.update(rows[0].id, { visibility: "private", moderation_status: "rejected" });
          await notify(svc, rows[0].user_id, "system", "A video was removed", "One of your videos was removed after a removal request. See our Community Guidelines.", "/guidelines");
        }
      }
      await audit(svc, admin, "takedown.resolve", "TakedownRequest", t.id, { status: t.status }, { status, notes: body.notes });
      return ok({});
    }
    case "remove_asset":
    case "restore_asset": {
      const a = await svc.entities.MediaAsset.get(str(body.asset_id, 80)).catch(() => null);
      if (!a) throw new HttpError("not_found", "Asset not found.");
      const patch = body.action === "remove_asset" ? { visibility: "private", moderation_status: "rejected" } : { moderation_status: "approved" };
      await svc.entities.MediaAsset.update(a.id, patch);
      await svc.entities.ModerationEvent.create({ user_id: a.user_id, asset_id: a.id, source: "admin", decision: body.action === "remove_asset" ? "removed" : "allowed", reviewed: true, reviewer: admin.email, details: { notes: str(body.notes, 1000) } });
      await audit(svc, admin, `media.${body.action}`, "MediaAsset", a.id, { moderation_status: a.moderation_status, visibility: a.visibility }, patch);
      return ok({});
    }
    case "mark_reviewed": {
      await svc.entities.ModerationEvent.update(str(body.event_id, 80), { reviewed: true, reviewer: admin.email });
      return ok({});
    }
    default: {
      const events = (await svc.entities.ModerationEvent.list("-created_date", 100)) || [];
      const takedowns = (await svc.entities.TakedownRequest.list("-created_date", 100)) || [];
      return ok({ events, takedowns });
    }
  }
}));

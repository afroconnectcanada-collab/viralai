// Public takedown form — anyone (user or not) can ask for a video showing them to be removed.
// If the link points at a VIRALAI share page, the video is hidden right away while an admin reviews.
// body: { requester_name, requester_email, video_url, reason, description }

import { HttpError, handler, ok, str } from "../../shared/http.ts";
import { audit } from "../../shared/records.ts";

const REASONS = ["shows_me_without_consent", "minor", "impersonation", "copyright", "other"];

Deno.serve(handler(async ({ svc, body }) => {
  const email = str(body.requester_email, 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError("invalid", "Please enter a valid email so we can reply.");
  const reason = REASONS.includes(body.reason) ? body.reason : "other";
  const videoUrl = str(body.video_url, 500);
  const shareId = (videoUrl.match(/\/v\/([A-Za-z0-9]{8,40})/) || [])[1] || "";

  const req = await svc.entities.TakedownRequest.create({
    requester_name: str(body.requester_name, 100),
    requester_email: email,
    video_url: videoUrl,
    share_id: shareId,
    reason,
    description: str(body.description, 2000),
    status: "new",
  });

  // Urgent reasons: hide the video immediately, pending human review.
  let hidden = false;
  if (shareId && ["shows_me_without_consent", "minor", "impersonation"].includes(reason)) {
    const rows = (await svc.entities.MediaAsset.filter({ share_id: shareId }, "created_date", 1)) || [];
    if (rows[0]) {
      await svc.entities.MediaAsset.update(rows[0].id, { visibility: "private" });
      await svc.entities.ModerationEvent.create({
        user_id: rows[0].user_id, asset_id: rows[0].id, source: "takedown", category: reason, decision: "flagged",
        details: { takedown_id: req.id },
      }).catch(() => {});
      hidden = true;
    }
  }
  await audit(svc, { id: "public", email, role: "public" }, "takedown.submitted", "TakedownRequest", req.id, undefined, { reason, hidden });
  return ok({ received: true });
}));

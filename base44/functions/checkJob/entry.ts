// Returns a job's latest state, advancing it by at most one provider call.
// The job screen calls this every few seconds; leaving and coming back simply resumes polling.
// body: { job_id }

import { HttpError, handler, ok, requireUser, str } from "../../shared/http.ts";
import { advanceJob, publicJob } from "../../shared/jobs.ts";
import { getSettings } from "../../shared/settings.ts";
import { signedUrl } from "../../shared/storage.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  const id = str(body.job_id, 80);
  let job = await svc.entities.GenerationJob.get(id).catch(() => null);
  if (!job || (job.user_id !== user.id && user.role !== "admin")) throw new HttpError("not_found", "We couldn't find that video.");

  const settings = await getSettings(svc);
  job = await advanceJob(svc, job, settings);

  let output: any = null;
  if (job.status === "completed" && job.output_asset_id) {
    const asset = await svc.entities.MediaAsset.get(job.output_asset_id).catch(() => null);
    if (asset && !asset.deleted) {
      output = {
        id: asset.id, url: await signedUrl(svc, asset.file_uri, 3600), mime_type: asset.mime_type,
        visibility: asset.visibility, share_id: asset.share_id, title: asset.title, caption: asset.caption,
      };
    }
  }
  return ok({ job: user.role === "admin" ? job : publicJob(job), output });
}));

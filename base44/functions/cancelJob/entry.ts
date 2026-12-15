// Cancels a job that hasn't finished and returns the held credits. body: { job_id }

import { HttpError, handler, ok, requireUser, str } from "../../shared/http.ts";
import { failJob, publicJob, TERMINAL } from "../../shared/jobs.ts";
import { getProvider } from "../../shared/providers/index.ts";
import { getSettings } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const user = await requireUser(base44);
  let job = await svc.entities.GenerationJob.get(str(body.job_id, 80)).catch(() => null);
  if (!job || (job.user_id !== user.id && user.role !== "admin")) throw new HttpError("not_found", "We couldn't find that video.");
  if (TERMINAL.includes(job.status)) return ok({ job: publicJob(job) });
  if (job.status === "finalizing") throw new HttpError("too_late", "Your video is almost done — it can't be cancelled now.");

  const settings = await getSettings(svc);
  if (job.provider_job_id) await getProvider(job.provider)?.cancel(job.provider_job_id, settings);
  job = await failJob(svc, job, "cancelled", `cancelled by ${user.role === "admin" ? "admin" : "user"}`);
  return ok({ job: publicJob(job) });
}));

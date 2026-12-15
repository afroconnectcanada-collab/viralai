// Background worker: advances every unfinished job (finishes, fails, times out and refunds them)
// so nothing gets stuck when users close the app. Also releases any credits still held by
// jobs that ended without a release.
//
// Run it every 5 minutes with a Base44 workflow (Dashboard → Workflows → Schedule → call
// function sweepJobs), or from an external scheduler with header  x-cron-secret: <CRON_SECRET>.
// Admins can also run it from the Admin → Jobs screen.

import { currentUser, fail, handler, ok } from "../../shared/http.ts";
import { ACTIVE, advanceJob } from "../../shared/jobs.ts";
import { releaseCredits } from "../../shared/ledger.ts";
import { getSecret, SECRET_NAMES } from "../../shared/secrets.ts";
import { getSettings } from "../../shared/settings.ts";

const BATCH = 25;
const TIME_BUDGET_MS = 4 * 60 * 1000; // functions are stopped at 5 minutes

Deno.serve(handler(async ({ req, base44, svc }) => {
  const user = await currentUser(base44);
  const cronSecret = await getSecret(SECRET_NAMES.cron);
  const headerSecret = req.headers.get("x-cron-secret");
  // Who may run the sweeper:
  //  - a logged-in admin;
  //  - a caller sending x-cron-secret equal to the CRON_SECRET secret;
  //  - if CRON_SECRET is NOT set, an anonymous caller (so a Base44 workflow works without setup).
  //    The sweeper only advances existing jobs at the normal polling rate, so this is low risk,
  //    but set CRON_SECRET once your scheduler can send the header.
  const isAdmin = user?.role === "admin";
  const secretOk = !!cronSecret && headerSecret === cronSecret;
  const anonymousAllowed = !cronSecret && !user;
  if (!(isAdmin || secretOk || anonymousAllowed)) return fail("forbidden", "Not allowed.", {}, 403);

  const started = Date.now();
  const settings = await getSettings(svc);
  const summary = { checked: 0, completed: 0, failed: 0, still_running: 0, orphan_releases: 0 };

  for (const status of ACTIVE) {
    const jobs = (await svc.entities.GenerationJob.filter({ status }, "created_date", BATCH)) || [];
    for (const job of jobs) {
      if (Date.now() - started > TIME_BUDGET_MS) break;
      if (job.is_duplicate) continue;
      const after = await advanceJob(svc, job, settings).catch((e: Error) => { console.error("[sweep]", job.id, e); return job; });
      summary.checked++;
      if (after.status === "completed") summary.completed++;
      else if (after.status === "failed" || after.status === "cancelled") summary.failed++;
      else summary.still_running++;
    }
  }

  // Safety net: a finished-but-unsuccessful job must never keep credits on hold.
  for (const status of ["failed", "cancelled"]) {
    const stuck = (await svc.entities.GenerationJob.filter({ status, credit_state: "reserved" }, "created_date", BATCH)) || [];
    for (const job of stuck) {
      const r = await releaseCredits(svc, job.user_id, job.id, job.credits_reserved || 0, `Credits returned (${status})`);
      if (r.ok) {
        await svc.entities.GenerationJob.update(job.id, { credit_state: "released" });
        summary.orphan_releases++;
      }
    }
  }

  return ok({ summary, ms: Date.now() - started });
}));

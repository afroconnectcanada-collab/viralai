// Admin: checks that every cached balance equals the sum of that user's ledger, fixes the cache,
// and reports mismatches. Also reports any job whose credits are in an impossible state.
// Run from Admin → Credits, or on a schedule.

import { handler, ok, requireAdmin } from "../../shared/http.ts";
import { getBalance } from "../../shared/ledger.ts";
import { audit } from "../../shared/records.ts";

Deno.serve(handler(async ({ base44, svc }) => {
  const admin = await requireAdmin(base44);
  const profiles = (await svc.entities.Profile.list("created_date", 2000)) || [];
  const mismatches: any[] = [];
  let negative = 0;
  for (const p of profiles) {
    const sum = await getBalance(svc, p.user_id);
    if (sum < 0) negative++;
    if ((p.credit_balance ?? 0) !== sum) {
      mismatches.push({ user_id: p.user_id, username: p.username, cached: p.credit_balance ?? 0, ledger: sum });
      await svc.entities.Profile.update(p.id, { credit_balance: sum });
    }
  }

  const jobs = (await svc.entities.GenerationJob.list("-created_date", 1000)) || [];
  const badJobs = jobs
    .filter((j: any) => !j.is_duplicate)
    .filter((j: any) =>
      (j.status === "completed" && j.credits_reserved > 0 && j.credit_state !== "committed") ||
      (["failed", "cancelled"].includes(j.status) && j.credit_state === "reserved"))
    .map((j: any) => ({ id: j.id, status: j.status, credit_state: j.credit_state, credits_reserved: j.credits_reserved }));

  const result = { profiles_checked: profiles.length, mismatches_fixed: mismatches.length, negative_balances: negative, jobs_needing_attention: badJobs.length };
  await audit(svc, admin, "credits.reconcile", undefined, undefined, undefined, result);
  return ok({ ...result, mismatches, badJobs });
}));

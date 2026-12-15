// Admin: look up a user's credits and ledger, or add/remove credits with a reason.
// body: { action: "lookup", username } | { action: "adjust", user_id, amount, reason, request_id }
// Adjustments are ledger entries (never edits) and are audit-logged.

import { HttpError, handler, ok, requireAdmin, str } from "../../shared/http.ts";
import { appendEntry, getBalance, listEntries } from "../../shared/ledger.ts";
import { audit } from "../../shared/records.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const admin = await requireAdmin(base44);

  if (body.action === "adjust") {
    const userId = str(body.user_id, 80);
    const amount = Math.trunc(Number(body.amount));
    const reason = str(body.reason, 300);
    const requestId = str(body.request_id, 80);
    if (!userId || !amount || !reason || !requestId) throw new HttpError("invalid", "User, a non-zero whole amount, a reason and a request id are required.");
    const balance = await getBalance(svc, userId);
    if (balance + amount < 0) throw new HttpError("invalid", `That would make the balance negative (current: ${balance}).`);
    const { entry, created } = await appendEntry(svc, {
      user_id: userId, type: "admin_adjustment", amount, idempotency_key: `admin:${requestId}`,
      reason, actor: admin.email,
    });
    if (created) await audit(svc, admin, "credits.adjust", "CreditLedgerEntry", entry.id, { balance }, { amount, reason });
    return ok({ entry, balance: await getBalance(svc, userId) });
  }

  const username = str(body.username, 40).toLowerCase().replace(/^@/, "");
  const profiles = (await svc.entities.Profile.filter({ username }, "created_date", 1)) || [];
  const profile = profiles[0];
  if (!profile) throw new HttpError("not_found", "No user with that username.");
  const entries = (await listEntries(svc, profile.user_id)).slice(-100).reverse();
  return ok({ profile, balance: await getBalance(svc, profile.user_id), entries });
}));

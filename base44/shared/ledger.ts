// Append-only credit ledger.
//
//   balance = sum(amount) over a user's entries
//   reserve  : -N  (credits held when a job is created)
//   commit   :  0  (the held credits are now charged; job succeeded and output is stored)
//   release  : +N  (held credits returned; job failed, timed out, was cancelled or blocked)
//
// Every entry has an idempotency key, so the same operation is never applied twice
// (double taps, retries, a sweeper and a user poll racing each other).
// Base44 entities have no transactions or unique constraints, so races are settled
// deterministically: the earliest record (created_date, then id) wins.

import { byCreated, nowIso } from "./http.ts";

const MAX_ENTRIES = 5000; // Phase 1 bound; move to a running-balance snapshot before this matters

export type LedgerType =
  | "grant" | "purchase" | "subscription_allowance" | "reserve" | "commit"
  | "release" | "refund" | "expiry" | "admin_adjustment";

export async function listEntries(svc: any, userId: string): Promise<any[]> {
  const rows = await svc.entities.CreditLedgerEntry.filter({ user_id: userId }, "created_date", MAX_ENTRIES);
  return (rows || []).sort(byCreated);
}

export async function getBalance(svc: any, userId: string): Promise<number> {
  const rows = await listEntries(svc, userId);
  return rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
}

async function findByKey(svc: any, userId: string, key: string): Promise<any[]> {
  const rows = await svc.entities.CreditLedgerEntry.filter({ user_id: userId, idempotency_key: key }, "created_date", 10);
  return (rows || []).sort(byCreated);
}

/** Appends an entry unless one with the same idempotency key exists. Returns the winning entry. */
export async function appendEntry(svc: any, e: {
  user_id: string; type: LedgerType; amount: number; idempotency_key: string;
  reason?: string; job_id?: string; payment_id?: string; actor?: string;
}): Promise<{ entry: any; created: boolean }> {
  const existing = await findByKey(svc, e.user_id, e.idempotency_key);
  if (existing.length) return { entry: existing[0], created: false };

  const before = await getBalance(svc, e.user_id);
  const entry = await svc.entities.CreditLedgerEntry.create({
    ...e,
    amount: Math.trunc(e.amount),
    balance_after: before + Math.trunc(e.amount),
    actor: e.actor || "system",
  });

  // Race check: if another request wrote the same key first, ours loses and is removed.
  const all = await findByKey(svc, e.user_id, e.idempotency_key);
  if (all.length > 1 && all[0].id !== entry.id) {
    await svc.entities.CreditLedgerEntry.delete(entry.id).catch(() => {});
    await svc.entities.AuditLog.create({
      action: "ledger.duplicate_removed", target_type: "CreditLedgerEntry", target_id: entry.id,
      after: { idempotency_key: e.idempotency_key, kept: all[0].id },
    }).catch(() => {});
    return { entry: all[0], created: false };
  }
  await refreshCachedBalance(svc, e.user_id);
  return { entry, created: true };
}

export async function refreshCachedBalance(svc: any, userId: string): Promise<number> {
  const balance = await getBalance(svc, userId);
  try {
    const profiles = await svc.entities.Profile.filter({ user_id: userId }, "created_date", 1);
    if (profiles?.[0] && profiles[0].credit_balance !== balance) {
      await svc.entities.Profile.update(profiles[0].id, { credit_balance: balance });
    }
  } catch (err) {
    console.error("[viralai] could not refresh cached balance", err);
  }
  return balance;
}

/**
 * Holds credits for a job. Returns ok:false (and writes nothing that stays) if the user
 * cannot afford it. Two jobs racing for the last credits: the earlier reservation wins;
 * the later one sees a negative running balance and releases itself, so the balance
 * never stays negative.
 */
export async function reserveCredits(svc: any, userId: string, jobId: string, amount: number) {
  if (amount <= 0) return { ok: true, reserved: 0 };
  const balanceNow = await getBalance(svc, userId);
  if (balanceNow < amount) return { ok: false, reserved: 0, balance: balanceNow };

  const { entry } = await appendEntry(svc, {
    user_id: userId, type: "reserve", amount: -amount, idempotency_key: `reserve:${jobId}`,
    job_id: jobId, reason: "Credits held while your video is made",
  });

  // Running balance up to and including our reservation, in creation order.
  const rows = await listEntries(svc, userId);
  let running = 0;
  for (const r of rows) {
    running += Number(r.amount) || 0;
    if (r.id === entry.id) break;
  }
  if (running < 0) {
    await appendEntry(svc, {
      user_id: userId, type: "release", amount: amount, idempotency_key: `release:${jobId}`,
      job_id: jobId, reason: "Not enough credits (another video was started at the same time)",
    });
    return { ok: false, reserved: 0, balance: await getBalance(svc, userId) };
  }
  return { ok: true, reserved: amount };
}

/** Charges the held credits. No-op if already committed; refuses if they were already released. */
export async function commitCredits(svc: any, userId: string, jobId: string, amount: number) {
  if (amount <= 0) return { ok: true };
  const released = await findByKey(svc, userId, `release:${jobId}`);
  if (released.length) return { ok: false, reason: "already_released" };
  await appendEntry(svc, {
    user_id: userId, type: "commit", amount: 0, idempotency_key: `commit:${jobId}`,
    job_id: jobId, reason: `Video created (${amount} credits)`,
  });
  return { ok: true };
}

/** Returns held credits. No-op if already released; refuses if they were already charged. */
export async function releaseCredits(svc: any, userId: string, jobId: string, amount: number, reason: string) {
  if (amount <= 0) return { ok: true, released: 0 };
  const committed = await findByKey(svc, userId, `commit:${jobId}`);
  if (committed.length) return { ok: false, released: 0, reason: "already_committed" };
  const reserved = await findByKey(svc, userId, `reserve:${jobId}`);
  if (!reserved.length) return { ok: true, released: 0 };
  const { created } = await appendEntry(svc, {
    user_id: userId, type: "release", amount, idempotency_key: `release:${jobId}`, job_id: jobId, reason,
  });
  return { ok: true, released: created ? amount : 0 };
}

export async function grantCredits(svc: any, userId: string, amount: number, key: string, reason: string, actor = "system", type: LedgerType = "grant") {
  return appendEntry(svc, { user_id: userId, type, amount, idempotency_key: key, reason, actor });
}

export function ledgerTimestamp() {
  return nowIso();
}

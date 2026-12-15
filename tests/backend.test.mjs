// Automated backend tests: run the real VIRALAI backend functions against an in-memory
// Base44 stand-in, a fake Runway API and fake file storage. No network, no real spend.
//
//   node --experimental-strip-types --import ./tests/harness/register.mjs tests/backend.test.mjs
//   (or: npm test)
//
// Covers the spec's must-pass money and credit cases (Section 26, v2 addition) 1–7 and 10,
// plus safety, sharing and sweeper permissions. Cases 8–9 (Stripe webhooks) belong to Phase 3.

import assert from "node:assert/strict";
import * as sdk from "./harness/sdk-stub.mjs";

const results = [];
async function test(name, fn) {
  try { await fn(); results.push({ name, pass: true }); console.log("  ✓", name); }
  catch (err) { results.push({ name, pass: false, err }); console.log("  ✗", name, "\n    ", err?.message); }
}

// ── Fake Runway + file server ───────────────────────────────────────────────
const runway = { tasks: new Map(), nextFail: null, submits: 0 };
globalThis.__secrets = { RUNWAYML_API_SECRET: "test-key" };
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith("https://files.test/")) {
    const bytes = sdk.files[url.replace("https://files.test/", "")];
    return bytes ? new Response(bytes, { headers: { "content-type": "image/jpeg", "content-length": String(bytes.length) } }) : new Response("nf", { status: 404 });
  }
  if (url.startsWith("https://out.runway.test/")) return new Response(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]), { headers: { "content-type": "video/mp4" } });
  if (url.startsWith("https://api.dev.runwayml.com")) {
    assert.equal(init.headers?.["X-Runway-Version"], "2024-11-06");
    assert.ok(String(init.headers?.Authorization).startsWith("Bearer "));
    const path = url.replace("https://api.dev.runwayml.com", "");
    if (init.method === "POST" && path === "/v1/image_to_video") {
      runway.submits++;
      const id = `task_${runway.submits}`;
      runway.tasks.set(id, { id, status: "RUNNING", progress: 0.3, ...(runway.nextFail || {}) });
      runway.nextFail = null;
      return Response.json({ id });
    }
    const m = path.match(/^\/v1\/tasks\/(.+)$/);
    if (m && init.method === "DELETE") { const t = runway.tasks.get(m[1]); if (t) t.status = "CANCELLED"; return new Response(null, { status: 204 }); }
    if (m) return Response.json(runway.tasks.get(m[1]) || { status: "FAILED", failureCode: "NOT_FOUND" });
    if (path === "/v1/organization") return Response.json({ creditBalance: 1000 });
  }
  return new Response("unexpected " + url, { status: 500 });
};

// ── Load the real function handlers ─────────────────────────────────────────
async function load(name) {
  const before = globalThis.__viralaiHandlers.length;
  await import(`../base44/functions/${name}/entry.ts`);
  return globalThis.__viralaiHandlers[before];
}
const fns = {};
for (const n of ["bootstrapUser", "completeOnboarding", "registerUpload", "createGeneration", "checkJob", "cancelJob", "sweepJobs",
  "seedDefaults", "adminTemplates", "adminSettings", "adminCredits", "reconcileLedger", "updateSharing", "getSharedVideo", "getAppConfig"]) {
  fns[n] = await load(n);
}
async function call(name, body = {}, user = sdk.auth.user, headers = {}) {
  sdk.auth.user = user;
  const res = await fns[name](new Request(`https://app.test/functions/${name}`, { method: "POST", body: JSON.stringify(body), headers }));
  return res.json();
}

// ── Fixtures ────────────────────────────────────────────────────────────────
const ADMIN = { id: "u_admin", email: "admin@test", role: "admin", full_name: "Admin" };
const ALICE = { id: "u_alice", email: "alice@test", role: "user", full_name: "Alice" };
const BOB = { id: "u_bob", email: "bob@test", role: "user", full_name: "Bob" };

function jpeg(w = 768, h = 1024, exif = false) {
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  const app1 = exif ? [0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00] : [];
  return new Uint8Array([0xff, 0xd8, ...app1, ...sof, ...new Array(64).fill(0), 0xff, 0xd9]);
}
async function upload(user, bytes = jpeg()) {
  const { file_uri } = await sdk.createClientFromRequest().integrations.Core.UploadPrivateFile({ file: new File([bytes], "selfie.jpg", { type: "image/jpeg" }) });
  return call("registerUpload", { file_uri, consent: { accepted: true, wording: "I am the person in this photo, or I have their permission." } }, user);
}
const key = () => `k_${Math.random().toString(36).slice(2)}${Date.now()}`;
const ledger = (uid) => [...(sdk.db.CreditLedgerEntry?.values() || [])].filter((e) => e.user_id === uid);
const sum = (uid) => ledger(uid).reduce((s, e) => s + e.amount, 0);
const later = (min) => sdk.tick(min * 60_000);

async function setup() {
  sdk.reset(); runway.tasks.clear(); runway.submits = 0;
  await call("seedDefaults", {}, ADMIN);
  const { templates } = await call("adminTemplates", {}, ADMIN);
  const t = templates.find((x) => x.slug === "carnival-dancer");
  await call("adminTemplates", { action: "save", template: { id: t.id, status: "live" } }, ADMIN);
  for (const u of [ALICE, BOB]) {
    await call("bootstrapUser", {}, u);
    await call("completeOnboarding", { username: u.full_name.toLowerCase(), age_confirmed: true, terms_accepted: true }, u);
  }
}
async function generate(user, assetId, k = key()) {
  return call("createGeneration", { idempotency_key: k, template_slug: "carnival-dancer", input_asset_ids: [assetId] }, user);
}
function finishTask(status, extra = {}) {
  for (const t of runway.tasks.values()) if (t.status === "RUNNING") Object.assign(t, { status, ...extra });
}

// ── Tests ───────────────────────────────────────────────────────────────────
console.log("\nVIRALAI backend tests\n");

await setup();

await test("New user gets the welcome credits exactly once", async () => {
  await call("bootstrapUser", {}, ALICE);
  await call("bootstrapUser", {}, ALICE);
  assert.equal(sum(ALICE.id), 30);
  assert.equal(ledger(ALICE.id).filter((e) => e.type === "grant").length, 1);
});

await test("Styles in 'testing' are hidden from users and their prompts never leave the server", async () => {
  const r = await call("getAppConfig", {}, null);
  assert.ok(r.styles.length >= 1);
  assert.ok(r.styles.every((s) => s.status === "live"));
  assert.ok(r.styles.every((s) => s.prompt_text === undefined));
});

await test("Upload: photo with EXIF/GPS data is rejected", async () => {
  const r = await upload(ALICE, jpeg(768, 1024, true));
  assert.equal(r.ok, false); assert.equal(r.error.code, "exif_present");
});

await test("Upload: photo that may show a minor is blocked by the safety check", async () => {
  sdk.llm.result = { ...sdk.llm.result, any_person_appears_under_18: true };
  const r = await upload(ALICE);
  sdk.llm.result = { ...sdk.llm.result, any_person_appears_under_18: false };
  assert.equal(r.ok, true); assert.equal(r.allowed, false);
  assert.ok([...sdk.db.ModerationEvent.values()].some((e) => e.source === "photo_safety_check"));
});

await test("Upload: safety check unavailable → blocked (fail-closed)", async () => {
  sdk.llm.throw = true;
  const r = await upload(ALICE);
  sdk.llm.throw = false;
  assert.equal(r.allowed, false);
});

const up = await upload(ALICE);
const aliceAsset = up.asset.id;

await test("1. Double-tap Generate → exactly one job and one credit reservation", async () => {
  const k = key();
  const [a, b] = await Promise.all([generate(ALICE, aliceAsset, k), generate(ALICE, aliceAsset, k)]);
  assert.equal(a.ok, true); assert.equal(b.ok, true);
  assert.equal(a.job.id, b.job.id);
  assert.equal(ledger(ALICE.id).filter((e) => e.type === "reserve").length, 1);
  assert.equal(runway.submits, 1);
  assert.equal(sum(ALICE.id), 20);
});

const firstJobId = [...sdk.db.GenerationJob.values()].find((j) => !j.is_duplicate).id;

await test("2. Refresh during generation → same job shown, no new charge", async () => {
  const job = sdk.db.GenerationJob.get(firstJobId);
  const r = await generate(ALICE, aliceAsset, job.idempotency_key);
  assert.equal(r.existing, true); assert.equal(r.job.id, firstJobId);
  assert.equal(sum(ALICE.id), 20); assert.equal(runway.submits, 1);
});

await test("Success: output copied to VIRALAI storage, credits charged once, user notified", async () => {
  finishTask("SUCCEEDED", { output: ["https://out.runway.test/video.mp4"] });
  later(0.2);
  const r = await call("checkJob", { job_id: firstJobId }, ALICE);
  assert.equal(r.job.status, "completed");
  assert.ok(r.output.url.startsWith("https://files.test/private/"), "must be VIRALAI storage, not the provider URL");
  assert.equal(r.job.credit_state, "committed");
  assert.equal(r.job.internal_error, undefined, "internal fields hidden from users");
  later(0.2);
  await call("checkJob", { job_id: firstJobId }, ALICE);
  assert.equal(ledger(ALICE.id).filter((e) => e.type === "commit").length, 1);
  assert.equal(sum(ALICE.id), 20);
  assert.ok([...sdk.db.Notification.values()].some((n) => n.user_id === ALICE.id && n.type === "video_ready"));
});

await test("Sharing: private video is not viewable by link; unlisted video is", async () => {
  const job = sdk.db.GenerationJob.get(firstJobId);
  const asset = sdk.db.MediaAsset.get(job.output_asset_id);
  let r = await call("getSharedVideo", { share_id: asset.share_id }, null);
  assert.equal(r.ok, false);
  r = await call("updateSharing", { asset_id: asset.id, visibility: "unlisted" }, ALICE);
  assert.equal(r.ok, true);
  r = await call("getSharedVideo", { share_id: asset.share_id }, null);
  assert.equal(r.ok, true); assert.ok(r.video.url);
  r = await call("updateSharing", { asset_id: asset.id, visibility: "unlisted" }, BOB);
  assert.equal(r.ok, false, "another user cannot change it");
});

await test("Another user cannot read someone else's job", async () => {
  const r = await call("checkJob", { job_id: firstJobId }, BOB);
  assert.equal(r.ok, false); assert.equal(r.error.code, "not_found");
});

await test("3. Provider returns failure → credits released, user informed", async () => {
  later(1);
  const r = await generate(ALICE, aliceAsset);
  assert.equal(sum(ALICE.id), 10);
  finishTask("FAILED", { failureCode: "INTERNAL.BAD_OUTPUT.CODE01" });
  later(0.2);
  const c = await call("checkJob", { job_id: r.job.id }, ALICE);
  assert.equal(c.job.status, "failed");
  assert.match(c.job.error_message, /credits have been returned/);
  assert.equal(sum(ALICE.id), 20);
});

await test("4. Provider times out → job failed after the limit, credits released", async () => {
  const r = await generate(ALICE, aliceAsset);
  assert.equal(sum(ALICE.id), 10);
  later(16);
  const c = await call("checkJob", { job_id: r.job.id }, ALICE);
  assert.equal(c.job.status, "failed"); assert.equal(c.job.error_code, "timeout");
  assert.equal(sum(ALICE.id), 20);
});

await test("5. Content rejected by moderation → credits released, clear message, event logged", async () => {
  const r = await generate(ALICE, aliceAsset);
  finishTask("FAILED", { failureCode: "SAFETY.INPUT.TEXT" });
  later(0.2);
  const c = await call("checkJob", { job_id: r.job.id }, ALICE);
  assert.equal(c.job.error_code, "content_rejected");
  assert.match(c.job.error_message, /safety rules/);
  assert.ok([...sdk.db.ModerationEvent.values()].some((e) => e.source === "provider_rejection" && e.job_id === r.job.id));
  assert.equal(sum(ALICE.id), 20);
});

await test("Free daily limit blocks the 4th video of the day", async () => {
  // Alice has 1 completed today (failed ones don't count). Make 2 more succeed, then the 4th is blocked.
  for (let i = 0; i < 2; i++) {
    await call("adminCredits", { action: "adjust", user_id: ALICE.id, amount: 10, reason: "test top-up", request_id: key() }, ADMIN);
    const r = await generate(ALICE, aliceAsset);
    finishTask("SUCCEEDED", { output: ["https://out.runway.test/v.mp4"] });
    later(0.2);
    await call("checkJob", { job_id: r.job.id }, ALICE);
  }
  const r = await generate(ALICE, aliceAsset);
  assert.equal(r.ok, false); assert.equal(r.error.code, "limit_reached");
});

await test("6. Insufficient credits → blocked before submission", async () => {
  const bobUp = await upload(BOB);
  await call("adminCredits", { action: "adjust", user_id: BOB.id, amount: -25, reason: "test", request_id: key() }, ADMIN);
  const before = runway.submits;
  const r = await generate(BOB, bobUp.asset.id);
  assert.equal(r.ok, false); assert.equal(r.error.code, "insufficient_credits");
  assert.equal(runway.submits, before);
  assert.equal(sum(BOB.id), 5);
});

await test("7. Two generations at once with credits for one → only one proceeds, balance never negative", async () => {
  const s = (await call("adminSettings", {}, ADMIN)).settings;
  await call("adminSettings", { action: "update", key: "limits", value: { ...s.limits, concurrent_jobs: { free: 3, plus: 3, pro: 3 } } }, ADMIN);
  const bobAsset = [...sdk.db.MediaAsset.values()].find((a) => a.user_id === BOB.id && a.type === "upload").id;
  await call("adminCredits", { action: "adjust", user_id: BOB.id, amount: 5, reason: "exactly one video", request_id: key() }, ADMIN);
  assert.equal(sum(BOB.id), 10);
  const before = runway.submits;
  const [a, b] = await Promise.all([generate(BOB, bobAsset), generate(BOB, bobAsset)]);
  const proceeded = [a, b].filter((x) => x.ok).length;
  assert.equal(proceeded, 1, `expected exactly one to proceed, got ${proceeded}`);
  assert.equal(runway.submits - before, 1);
  assert.ok(sum(BOB.id) >= 0); assert.equal(sum(BOB.id), 0);
  let running = 0;
  for (const e of ledger(BOB.id).sort((x, y) => x.created_date.localeCompare(y.created_date))) { running += e.amount; }
  assert.ok(running >= 0);
});

await test("Cancel returns credits", async () => {
  const bobJob = [...sdk.db.GenerationJob.values()].find((j) => j.user_id === BOB.id && j.status === "submitted");
  const r = await call("cancelJob", { job_id: bobJob.id }, BOB);
  assert.equal(r.job.status, "cancelled");
  assert.equal(sum(BOB.id), 10);
});

await test("Sweeper: refunds abandoned jobs; requires admin or secret once CRON_SECRET is set", async () => {
  const r = await generate(BOB, [...sdk.db.MediaAsset.values()].find((a) => a.user_id === BOB.id && a.type === "upload").id);
  assert.equal(sum(BOB.id), 0);
  later(20);
  globalThis.__secrets.CRON_SECRET = "s3cret";
  let s = await call("sweepJobs", {}, null);
  assert.equal(s.ok, false, "anonymous blocked when a secret is set");
  s = await call("sweepJobs", {}, null, { "x-cron-secret": "s3cret" });
  assert.equal(s.ok, true);
  assert.equal(sdk.db.GenerationJob.get(r.job.id).status, "failed");
  assert.equal(sum(BOB.id), 10);
  delete globalThis.__secrets.CRON_SECRET;
});

await test("Users cannot run admin functions", async () => {
  const r = await call("adminCredits", { action: "adjust", user_id: ALICE.id, amount: 1000, reason: "x", request_id: key() }, ALICE);
  assert.equal(r.ok, false); assert.equal(r.error.code, "forbidden");
});

await test("Missing Runway key → job fails cleanly and credits are returned", async () => {
  delete globalThis.__secrets.RUNWAYML_API_SECRET;
  await call("adminCredits", { action: "adjust", user_id: ALICE.id, amount: 10, reason: "top-up", request_id: key() }, ADMIN);
  const before = sum(ALICE.id);
  const s = (await call("adminSettings", {}, ADMIN)).settings;
  await call("adminSettings", { action: "update", key: "limits", value: { ...s.limits, free_daily_generations: 99 } }, ADMIN);
  const r = await generate(ALICE, aliceAsset);
  assert.equal(r.ok, false); assert.equal(r.error.code, "not_configured");
  assert.equal(sum(ALICE.id), before);
  globalThis.__secrets.RUNWAYML_API_SECRET = "test-key";
});

await test("10. Ledger sum equals the displayed balance for every account", async () => {
  const r = await call("reconcileLedger", {}, ADMIN);
  for (const p of sdk.db.Profile.values()) assert.equal(p.credit_balance, sum(p.user_id), `profile ${p.username}`);
  assert.equal(r.negative_balances, 0);
  assert.equal(r.jobs_needing_attention, 0, JSON.stringify(r.badJobs));
});

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed\n`);
if (failed.length) process.exit(1);

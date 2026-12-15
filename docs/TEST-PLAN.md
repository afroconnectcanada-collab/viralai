# Phase 1 real-device test plan

Run this after the first deploy, with a real Runway key. Record each test's date, steps, expected result, actual result and pass/fail in the table at the bottom.

Phase 1 is done when a real user on a real phone can complete §1 and an admin can complete §3.

## 1. The core journey (iPhone Safari, then Android Chrome)

1. Open the homepage while logged out. You can browse styles without an account.
2. Tap a style, add a selfie, tick consent, then tap **Sign up free & generate**. Sign up and verify your email.
3. Back on Create: your style, photo and choices are still there. Finish onboarding (username, 16+, terms).
4. Tap **Generate** once. You land on the job page with an honest progress message.
5. Close the tab and wait two minutes. Reopen the app: the same job is shown, with no second charge.
6. The video plays muted with the **Made with AI** label.
7. Download it, then tap **Share**. Open the link in a private window: it plays without logging in.
8. Make the video private. The link now says the video isn't available.
9. In **Profile → Credits**: −10 held, then "Video made". The balance is right.

## 2. Failure and refund (use the admin tools)

1. Remove `RUNWAYML_API_SECRET` and generate. You get a clear message, and the credits are back right away.
2. Upload a photo of a child, a cartoon or an object. It's blocked with a friendly message, and Admin → Safety shows the event.
3. Start a video and tap **Cancel**. The credits are returned.
4. Leave a job running past `max_job_minutes` (set it to 1 for the test). The sweeper marks it failed and refunds it.
5. Double-tap Generate quickly on a slow connection. Exactly one job is created.

## 3. Admin

1. **Admin → Setup** shows Runway as connected and the Runway credit balance.
2. **Admin → Jobs & costs** shows the job, its cost (about $0.25 for 5 s on gen4_turbo), its status and the per-style margin.
3. Run **Reconcile credits**: 0 mismatches and 0 jobs needing attention.
4. Edit a style's prompt and status. The change appears in AuditLog.

## 4. Security

1. Log in as user B. Using the Base44 SDK with user B's session (for example a small test script, or the app's own client in browser devtools), request user A's job with `entities.GenerationJob.get('<user A job id>')`. It must fail or return nothing.
2. Do the same for `MediaAsset`, `CreditLedgerEntry` and `ConsentRecord`.
3. As user B, call `base44.functions.invoke('adminCredits', {...})`. It must return "forbidden".
4. Search the built site files and network traffic for the Runway key. It must not appear anywhere.
5. Try to upload a 30 MB file, a PDF renamed `.jpg`, and a 100×100 image. Each is rejected with a clear message.

## Results

| # | Date | Device | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

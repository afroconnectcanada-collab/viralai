# VIRALAI — Phase 0 + Phase 1 status report

Date: 14 December 2026 · Scope: Phase 0 (setup) and Phase 1 (core platform) of `VIRALAI-MASTER-PROMPT-v2.md`

## How this was tested (read first)

This code was written and checked **outside Base44**. Nothing has been deployed to Base44 or run against the real Runway API yet.

- **Backend:** `npm test` runs the real backend functions against an in-memory copy of Base44 (entities, storage, AI check) and a fake Runway API that follows Runway's documented requests and responses. **21 of 21 checks pass.**
- **Frontend:** every file passes syntax and import checks. The full app was bundled and screenshotted at phone (390 px) and desktop (1280 px) sizes using mock data, with no console errors. It has **not** been built with Vite or used on a real phone.
- **Base44 file formats** (config, entities, row-level security, functions, secrets) follow Base44's documentation as of December 2026. The first `base44 deploy` is the real test.

So nothing below is marked **Implemented and tested** in the spec's sense. That label requires a real deploy, a real Runway key and a real phone.

## Status table

| Feature | Status | Evidence | Notes / what's needed next |
| --- | --- | --- | --- |
| Base44 project structure (config, site build) | Implemented but not fully tested | Matches Base44 CLI docs | First `base44 deploy` confirms it |
| 29 entities with row-level security | Implemented but not fully tested | Schema follows Base44 RLS docs; backend tests use service role | Test that one user can't read another's records by ID on the real app (TEST-PLAN §4) |
| Authentication + email verification | Implemented but not fully tested | Uses Base44 auth | Turn on email verification in Base44 auth settings |
| Onboarding: username, age 16+, terms consent | Implemented but not fully tested | Consent wording stored verbatim (ConsentRecord) | — |
| Profiles (edit, avatar, private toggle) | Implemented but not fully tested | Screens built | Public profile pages are Phase 2 |
| Branding, design tokens, dark/light, mobile-first | Implemented but not fully tested | Phone and desktop screenshots | Logo/icon are a starting point, not final brand art |
| Homepage (hero, how it works, styles, trust, pricing, FAQ, footer) | Implemented but not fully tested | Screenshots | No fake users, counts or testimonials; the hero is labelled as an illustration |
| Provider interface (listModels, validate, estimateCost, submit, getStatus, fetchOutput, cancel, verify) | Implemented and tested in the stand-in | Backend tests | Shared error codes across providers |
| Runway Dev adapter (`POST /v1/image_to_video`, `GET`/`DELETE /v1/tasks/{id}`, `GET /v1/organization`) | Awaiting API credentials or external configuration | Fake Runway in tests checks the headers, body and status mapping | Add `RUNWAYML_API_SECRET`. Re-verify model, ratios, durations and rates against Runway's live docs |
| Photo upload: canvas re-encode, EXIF/GPS removal, HEIC handling, type/size/dimension checks | Implemented, server side tested in the stand-in | Test: EXIF photo rejected | Check on iPhone Safari and Android Chrome |
| Photo safety check (minors, nudity, violence, public figures, face count) | Implemented, logic tested in the stand-in | Tests: minor blocked; check unavailable → blocked | Uses Base44 `InvokeLLM` with a signed image URL. Confirm Base44 accepts a signed URL in `file_urls` |
| Consent checkbox + consent records | Implemented, tested in the stand-in | — | — |
| Generation jobs: idempotency, race check, states, polling ≥ 5 s | Implemented, tested in the stand-in | Must-pass tests 1 and 2 | — |
| Credit ledger: reserve → commit / release, append-only, reconcile | Implemented, tested in the stand-in | Must-pass tests 3–7 and 10; cancel; sweeper | Base44 has no transactions, so races are settled by "earliest record wins" (see limitations) |
| Output copied to VIRALAI private storage, signed URLs | Implemented, tested in the stand-in | Test checks the URL is VIRALAI storage, not Runway's | Confirm `UploadPrivateFile` accepts a server-side `File` on Base44 |
| Failure, timeout, moderation-rejection refunds | Implemented, tested in the stand-in | Must-pass 3, 4, 5 | — |
| Free daily cap, concurrent-job limit, global Free spend ceiling | Implemented, tested in the stand-in | Daily-limit test | All in Admin → Settings → limits |
| Background sweeper (`sweepJobs`) | Implemented, tested in the stand-in | Sweeper test | **Needs a Base44 workflow scheduled every 5 minutes** (Base44 retired function-file automations) |
| In-app progress, leave and come back, notifications, toasts | Implemented but not fully tested | Screenshots | — |
| Personal library, preview, download, delete | Implemented but not fully tested | — | Download falls back to opening the file if storage blocks direct download |
| Share links (`/v/:id`, unlisted/private), native share, copy link | Implemented, tested in the stand-in | Sharing test | — |
| "Made with AI" label in player; watermark overlay for Free | Implemented but not fully tested | — | The watermark is an overlay in the app. **Burned-in watermark on downloads: Blocked by Base44 or another technical limitation** (needs video processing; see limitations) |
| C2PA provenance metadata | Not implemented | — | Needs video processing (same as above) |
| Takedown form (no account needed) with auto-hide | Implemented, logic reviewed | — | Admin → Safety resolves requests |
| Admin: jobs and costs, measured vs estimate, per-style margin | Implemented but not fully tested | Screenshot | — |
| Admin: styles (incl. hidden prompt), settings and feature flags, credits, safety, setup | Implemented but not fully tested | Admin-only checks tested | All changes go to AuditLog |
| 11 launch styles (Caribbean Vibes, Funny, Main Character, Duo) | Implemented but not fully tested | Seeded as *testing* | Test each on many selfies, then set *live* |
| Duo styles (two photos side by side → one first frame) | Implemented but not fully tested | Behind `duo_styles` flag (off) | Quality is unknown until tried on Runway |
| Trim, crop, thumbnail picking | Not implemented | — | Needs video processing (see limitations) |
| Self-serve account deletion and data export | Not implemented | Privacy page tells users to contact you | Add in Phase 3 with support tooling |
| Phase 2–6 (feed, discovery, Stripe, challenges, referrals, waitlist, messaging, AI assistants) | Not implemented | Entities exist; nav and flags hidden | Next phases |

## Runway: what's in the code

- Base URL `https://api.dev.runwayml.com`, header `X-Runway-Version: 2024-11-06`, `Authorization: Bearer <RUNWAYML_API_SECRET>`.
- Default model `gen4_turbo`, image to video, 5 s, vertical `720:1280`. Rate: 5 Runway credits per second at about $0.01 per credit, so roughly **$0.25 per 5-second video**. `gen4.5` (about 12 credits per second) is included but turned off.
- Runway task statuses map to VIRALAI job states as follows: PENDING/THROTTLED → queued, RUNNING → processing, SUCCEEDED → completed, FAILED → failed, CANCELLED → cancelled.
- All of these values are admin settings (**Admin → Settings → runway**). Check them against Runway's live docs before launch.

## Credentials and setup still needed from you

1. A Base44 **Builder** plan, or higher, for GitHub sync.
2. The `RUNWAYML_API_SECRET` secret.
3. A Base44 workflow that runs `sweepJobs` every 5 minutes.
4. Email verification turned on in Base44 auth.
5. A support email in `src/lib/brand.js`, and a lawyer's review of the draft legal pages.

## Three most important next steps

1. **Deploy and run the real-phone checklist** in `docs/TEST-PLAN.md` with a real Runway key. Fix whatever Base44 does differently from its docs.
2. **Test the 11 styles on 20+ varied selfies each.** Set the reliable ones live, then set credit prices from the per-style cost and margin table.
3. **Choose a video-processing service** (for example Mux, which AfroConnect already uses) for burned-in watermarks, thumbnails and trimming. Then start Phase 2 (feed).

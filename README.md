# VIRALAI

**Create. Play. Share. Go Viral.** Turn an ordinary photo into extraordinary entertainment.

VIRALAI is a Base44 full-stack app. A user uploads a selfie, picks a style, and Runway's developer API makes a short video. The user can then preview it, download it or share a link to it.

This repository covers **Phase 0 (setup) and Phase 1 (core platform)** of the VIRALAI master build prompt (`docs/VIRALAI-MASTER-PROMPT-v2.md`). The database tables for later phases are already defined, but those features stay hidden behind feature flags until they're built.

- What's done, and how it was checked: [`docs/STATUS-REPORT.md`](docs/STATUS-REPORT.md)
- Base44 limitations and when to migrate: [`docs/BASE44-LIMITATIONS.md`](docs/BASE44-LIMITATIONS.md)
- Real-phone test checklist: [`docs/TEST-PLAN.md`](docs/TEST-PLAN.md)

---

## What's inside

```
base44/                      Base44 backend (deployed by Base44)
  config.jsonc               project config: entities, functions, site build
  entities/*.jsonc           29 entities with row-level security (Phase 1 + later phases)
  functions/<name>/entry.ts  22 backend functions (Deno)
  shared/                    code shared by functions
    providers/               provider interface + Runway adapter
    ledger.ts                credit ledger: reserve → commit / release
    jobs.ts                  job engine: polling, finalize, fail + refund
    safety.ts                photo safety check + prompt filter
    images.ts                file-type / size / EXIF checks
src/                         React + Vite + Tailwind frontend
tests/                       backend tests (run the real functions against a Base44 stand-in)
docs/                        spec, status report, limitations, test plan
```

## Set it up in Base44 (about 15 minutes)

You need: the Base44 **Builder plan or higher** (GitHub sync requires it), a Runway developer API key from [dev.runwayml.com](https://dev.runwayml.com), and Node.js 20.19 or newer if you use the command line.

### Option A — Base44 CLI (recommended: deploys this exact code)

```bash
git clone https://github.com/<you>/viralai.git && cd viralai
npm install
npx base44 login
npx base44 link --create --name viralai   # creates the Base44 app and links this folder
npx base44 secrets set RUNWAYML_API_SECRET=<your Runway key>
npx base44 deploy --build -y               # pushes entities, functions and the site
```

Then in the Base44 app editor, open **More actions → GitHub → Connect GitHub** and pick this repository (default branch must be `main`). Sync runs both ways from then on: edits in the Base44 editor are committed here, and pushes to `main` show up in Base44.

### Option B — Base44 editor only

1. Create a new app in Base44 and give it some code, for example by sending one prompt. GitHub can only be connected to an app that already has code.
2. Open **More actions → GitHub → Connect GitHub** and connect it to this repository.

Base44's docs describe how a CLI-created repo replaces the app's entities and functions with the repo versions. They don't say clearly how an app created in the editor treats a repo that already has content. If anything is missing after you connect, run Option A's `link` and `deploy` steps.

### After the first deploy

1. Log in to the app as the owner, who is admin by default. Go to **Admin → Setup** and click **Create starter data**. This adds the Runway provider and models, the default settings, and 11 launch styles. All styles start in *testing*, so only admins can see them.
2. Check that **Admin → Setup** shows Runway as *connected*. If it says *Awaiting API credentials*, add `RUNWAYML_API_SECRET` under **Dashboard → Secrets**.
3. Create a Base44 **workflow** that runs every 5 minutes and calls the `sweepJobs` function. It finishes jobs, times them out and refunds credits even when users close the app. If you'd rather use an outside scheduler, set a `CRON_SECRET` secret and send it as the `x-cron-secret` header.
4. In Base44's auth settings, turn on **email verification**. The spec requires a verified email before generating.
5. Test each style on several different selfies. In **Admin → Styles**, switch the ones that look good to *live*. Only live styles appear to users.
6. Before launch, set `SUPPORT_EMAIL` in `src/lib/brand.js` and have a lawyer review the draft legal pages in `src/pages/Legal.jsx`.

### Secrets

| Name | Required | What it's for |
| --- | --- | --- |
| `RUNWAYML_API_SECRET` | Yes | Runway developer API key. Without it, Admin → Setup shows "Awaiting API credentials" and generations fail cleanly with credits refunded. |
| `CRON_SECRET` | No | Protects `sweepJobs` when it's called by an outside scheduler. |

No other keys are needed. The photo safety check uses Base44's built-in AI (`InvokeLLM`), which spends Base44 integration credits.

## How the money is protected

- **One job per tap.** The browser sends an idempotency key, and the server returns the existing job when it sees a repeated key. A refresh, a double tap or a network retry can never create a second job or a second charge.
- **Reserve, then commit or release.** Credits are held when a job starts. They're charged only after the video is copied into VIRALAI's own storage, and returned automatically if the job fails, times out, is cancelled or is blocked by moderation.
- **Append-only ledger.** A balance is always the sum of its ledger entries, and entries are never edited. `reconcileLedger` checks every account's balance against its ledger.
- **Spend limits.** Free users have a daily cap and a limit on videos running at once. A global daily ceiling on Free-tier spend pauses free videos for everyone when it's reached. All of these limits are admin settings.

## Run the tests

The backend tests run the real backend functions against an in-memory copy of Base44, a fake Runway and fake storage. They need Node 22.6 or newer.

```bash
npm test
```

There are 21 checks, including the spec's must-pass credit tests 1–7 and 10. Tests 8–9 cover Stripe webhooks, which come in Phase 3.

## Local development

```bash
cp .env.example .env.local   # add VITE_BASE44_APP_ID
npm install
npx base44 dev               # local backend + frontend
```

## Adding another AI provider later

Write an adapter that implements `ProviderAdapter` in `base44/shared/providers/types.ts`, then register it in `providers/index.ts`. Accounts, credits, jobs and the UI don't change.

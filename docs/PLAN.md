# Implementation plan — Playground App

**Each stage:**
- **branch:** one branch per stage (`feat/stage-<n>-<name>`);
- **pull request:** one PR per stage;
- **gate:** a check that must pass before the next stage starts.

Paul reviews every PR. Stages 0–3 are the near-term build. Stages 4–7 are the long-term path. Nothing in this plan blocks or touches the LEMU sale on 12 December 2026.

## Stage 0: Foundation (repo health)
- Make `npm run build`, `npm run lint` and a TypeScript check (`npx tsc --noEmit -p tsconfig.app.json`) pass. A known error to fix: `src/pages/Settings.tsx` passes `title` to `PageHeader`, which does not accept it.
- Add a small test runner (Vitest) with one smoke test.
- Add `.env.example` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_APP_ENV`; never commit `.env`.
- Add a GitHub Actions workflow that runs build and test on pull requests.
- Replace `supabase/config.toml`'s old Lovable `project_id` with a placeholder, and document that Paul creates the new Supabase project and adds the keys to Vercel and the repo secrets himself.
- Write `docs/AUDIT.md`: the current pages and components, what is mock data, dead code, and what calls outside services (voice agent, avatar providers) and with which keys.
- **Gate G0:** CI green, audit written, the app runs locally, and `/` shows the globe.

## Stage 1: Missions preview (no backend, quick win)
- `src/lib/playground/adapter.ts` with the contract types from `docs/missions/adapter-contract.v1.ts`, plus a `PreviewAdapter` reading `mission-seed.v2.json`.
- `/missions` page:
  - search and filters (category, difficulty, time, local or remote);
  - 12 cards per page and keyboard-friendly pagination;
  - loading, empty and unavailable states.
- `/missions/:id` detail page.
- A clear "Preview — missions are drafts, not live yet" banner; accept and submit are disabled.
- Add **Missions** to the menu drawer and a Missions entry point from the globe.
- Write real step-by-step instructions, safety notes and evidence requirements for the **5 pilot candidates** (`pilotCandidate: true`), in a new `mission-seed.v3.json`. The other 195 keep their boilerplate and stay drafts.
- **Gate G1:**
  - 390 px and desktop screenshots;
  - no horizontal scroll;
  - two taps from Home to a mission;
  - no draft can be accepted;
  - Lighthouse accessibility 90 or higher on `/missions`.

## Stage 2: Accounts and profiles
- Supabase Auth (email magic link, optional Google), `profiles` table with RLS, sign in and out, and a profile screen.
- Connect the existing avatar flow so the chosen avatar URL saves to the profile.
- Store only the edge function secrets that are actually needed (`supabase secrets set`). Never put them in client code.
- **Gate G2:** two test accounts can only read and write their own profile (RLS test script in `supabase/tests/`), the session expires correctly, and sign-out clears state.

## Stage 3: Missions live (Missions v0, manual review)
This is Mark's "2–3 days, doesn't have to be perfect" version. Everything here is real, nothing is automated beyond what is listed.
- Tables, functions and policies from `docs/ARCHITECTURE.md` → Data model, adapted from `docs/missions/qa/…_reference.sql` as a real migration in `supabase/migrations/`.
- `SupabaseAdapter` implementing the contract:
  - accept a mission (with an idempotency key);
  - submit evidence to a **private** storage bucket (images and PDF only, size limit, EXIF stripped on the client);
  - a "My missions" page.
- **Steward review page** (`/steward`, role-gated): a queue, the evidence viewer, then verify, request changes or reject with a reason. A steward cannot review their own work.
- XP is awarded on the server on `verified`. A progress panel shows XP, rank (thresholds from the seed), badges and completed count.
- **Publish only the 5 pilot missions**; everything else stays draft.
- An opt-in public "contributors" list. A privacy note on the submit screen.
- **Gate G3:**
  - two participants and one steward complete accept → submit → verify end to end;
  - XP correct after reload;
  - self-review denied;
  - replay and duplicate submit give one XP award;
  - other users' evidence is unreadable;
  - SQL tests are in `supabase/tests/`.

## Stage 4: Lemuria integration (PRs in `lemuria-life`)
- On lemuria.life:
  - a Missions preview section (home "Playground" tab and `/technology`), with 6 cards linking into the app;
  - "Enter Playground" buttons on Home, Join, Technology and Member.
- A public read-only endpoint in this app: published catalog plus verified aggregate counts, with a minimum group of 10 for regional numbers. lemuria.life uses a static JSON snapshot fallback.
- An embeddable preview: a light `/embed/globe` and `/embed/missions` route in this app (no menu, no sign-in, demo data labelled), safe to show inside an iframe on lemuria.life. Set `frame-ancestors` to lemuria.life only. lemuria.life shows it as a lazy-loaded "Live preview" with a poster image and an "Open Playground" button.
- A newsletter hook: one published mission a week (use `docs/missions/WEEKLY-MISSION-EDITORIAL-KIT.md`).
- Proposal only: a shared-login design doc (Option A vs B in ARCHITECTURE). Paul decides.
- Follow lemuria-life's rules: run all its `scripts/check-*`, keep the 8,301-unit text inventory passing, and add an entry to its consolidation change log.
- **Gate G4:** lemuria-life checks all pass, the links work at 390 px and desktop, and the snapshot fallback works when the app is down.

## Stage 5: Globe and community layer
- Real communities on the globe: verified Lemuria communities and projects as nodes, with a clear legend for real vs concept. Black Mountain is shown as a proposal only.
- Missions pinned to regions (coarse, opt-in) and team or regional missions.
- A clean data source for nodes: the Supabase `nodes` table, not `data/nodes.json`, with an admin editor.
- Bring the eco-village maps in as worlds (links or embeds first).
- **Gate G5:**
  - frame time and memory measured on a mid phone;
  - the globe stays interactive;
  - only verified nodes are labelled as real.

## Stage 6: Playground OS bridge (with Paul)
- `HolochainAdapter` against Playground OS zomes (see `reference/playground-os-v2-ui/src/holochain`) once Paul ships a quests zome and a staging conductor.
- Optional NodeID link on the profile (proof of key control, consent, unlink).
- **Gate G6:** the same contract tests pass against both adapters.

## Stage 7: LEMU rewards (off until approved)
- Only after:
  - a written legal and tax opinion on mission rewards;
  - a funded allocation;
  - Paul's written go.
- Follow `docs/missions/RUNBOOK-FROM-LEMURIA-PR29.md` S4 and the QA reference:
  - offers, budgets and intents;
  - atomic reservation;
  - a founder-signed transfer on the existing mint;
  - finalized receipts.
- Devnet and a test mint first, then a small bounded pilot (at most what `reward-economics.v1.json` says, once approved).
- **Gate G7:**
  - every failure case in the runbook's G3 list tested on devnet;
  - a kill switch;
  - production flag off by default.

## Working rhythm
- Stages 0 → 1 → 2 → 3 in order. Stage 4 can start after Stage 1 (preview cards) and finish after Stage 3.
- One PR per stage (split a stage into two PRs if it grows past ~1,500 changed lines).
- Every PR description has:
  - what changed;
  - the commands run and their output;
  - screenshots (390 px and desktop);
  - the gate checklist;
  - what is not done;
  - questions for Paul.
- Things only Paul can do:
  - create the Supabase project and keys;
  - set up the Vercel project and domain;
  - legal decisions;
  - the shared-login choice;
  - merging.

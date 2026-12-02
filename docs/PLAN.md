# Master plan — Playground App, from today to completion

This is the whole build: from the seeded repo to a finished Playground that lives inside lemuria.life, with missions, proof of contribution, gamification, LEMU rewards and the Playground OS backend. It follows the five workstreams Mark set out in issue #28 and lemuria-life PR #29 (connect Playground, mission library, gamification, LEMU rewards, website integration), laid out in build order.

**How to work:**
- **Go as far as you can.** Every phase is in scope. Build continuously through the phases; do not stop and wait between them.
- **One branch and one PR per phase** (split a big phase into several PRs). In this repo, merge your own PR once the build, tests and gate pass, then continue from `main`. lemuria-life PRs wait for review.
- **Every phase ends with its gate:** real commands, real output, screenshots at 390 px and desktop, in the PR.
- **Blocked on a human step?** Where something needs an account owner (keys, domains, legal), build everything around it with placeholders and a local setup, list the block in the PR as a checklist for Paul, and continue.

## Phase 1: Foundation
- Make `npm run build`, `npm run lint` and `npx tsc --noEmit -p tsconfig.app.json` pass. A known error: `src/pages/Settings.tsx` passes `title` to `PageHeader`.
- Add Vitest with smoke tests, and GitHub Actions running build, typecheck and test on every PR.
- Add `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_ENV`, `VITE_ENABLE_FINANCE_PAGES`).
- Replace the old Lovable `project_id` in `supabase/config.toml`. Run a local Supabase (`supabase start`) until Paul's project exists.
- Write `docs/AUDIT.md`: every page and component, what is mock, what calls outside services (voice agent, avatar providers) and with which keys, and dead code.
- Remove the `lovable-tagger` dev dependency if unused, and clean up what the audit finds.
- **Gate:** CI green, the app runs, the globe renders, the audit is written.

## Phase 2: Accounts, identity, profiles, avatars
- Supabase Auth (email magic link, Google), a `profiles` table with RLS, sign in and out, account deletion, and a profile page.
- Connect the avatar system: the chosen avatar is saved to the profile and shown on the globe and in the header. Avatar provider keys go only in Supabase function secrets.
- Roles: participant, steward, admin.
- A privacy page and terms placeholder (Paul supplies the final text).
- **Gate:** RLS tests (two users, no cross-reading), sessions expire, account deletion removes the data.

### Higher Self extension — requested 2026-12-01
Add a private aspirational character, customizable 3D appearance, a controllable single-player spatial practice world and mission links. Cosmetic choices are available to all; actual progression comes only from verified contribution later. No claim of spiritual rank, multiplayer, real spatial-web interoperability or real-world presence.

## Phase 3: Mission library
- `src/lib/playground/adapter.ts` with the contract from `docs/missions/adapter-contract.v1.ts`, plus three implementations: `PreviewAdapter` (seed JSON, read-only), `SupabaseAdapter`, and later `HolochainAdapter` (Phase 9).
- Migrations: `missions` with immutable published versions, categories, regions, capacity, deadlines and evidence requirements.
- An import script for `mission-seed.v2.json` (all 200 as drafts).
- Write real steps, safety notes, evidence requirements and success criteria for the **5 pilot missions** first, then work through the rest category by category (`mission-seed.v3.json`). Never ship boilerplate as instructions.
- A `/missions` catalog (search, filters by category, difficulty, time and local or remote, pagination, loading and empty states), a `/missions/:id` detail page, and a Missions entry in the menu and on the globe.
- An admin and steward mission editor: create, edit, version, publish, pause, retire.
- **Gate:** a draft can never be accepted, publishing creates an immutable version, there are 390 px and desktop screenshots, and Lighthouse accessibility is 90 or higher.

## Phase 4: Proof of contribution (the full pipeline)
- Accept a mission (idempotent), mission instances, a "My missions" page.
- Evidence submission to a private storage bucket: type and size checks, EXIF and location stripped, sha256, retention policy.
- A steward review queue and evidence viewer: verify, request changes, reject (with reason), an appeal to a different steward. No self-review.
- An append-only event log and server-side state changes only (SQL functions or edge functions). Build it from the tested QA reference in `docs/missions/qa/`.
- Notifications (email or in-app) for review results.
- **Gate:** two participants and two stewards run the full cycle including revision and appeal; replays and duplicates give one result; evidence is private; SQL tests are in `supabase/tests/`.

## Phase 5: Gamification
- An XP ledger awarded on the server on `verified`, ranks from the seed thresholds, badges (category, streak, milestone) and progress dashboards.
- Leaderboards: opt-in, regional and by category, with no private data.
- Team and regional missions, seasonal campaigns, streaks.
- Impact aggregates: verified units only, no double counting, and a minimum group of 10 before any regional number is shown.
- **Gate:** XP is correct after reload and under concurrency, the leaderboard respects opt-in, and aggregates match the ledger.

## Phase 6: Globe, worlds and communities
- Move globe nodes from `data/nodes.json` to a Supabase `nodes` table with an admin editor, and a legend for verified vs concept vs proposal (Black Mountain Ranch = proposal).
- Real Lemuria communities and projects as nodes; a click shows the community card, its mission and its open missions.
- Missions pinned to regions (coarse, opt-in), so mission activity shows on the globe.
- Worlds: bring in the eco-village maps (Paul's EcoVillage map repos) as worlds, as links or embeds first and deeper integration after.
- A community card format that other repos can publish into (a JSON schema in `docs/schemas/community-card.v1.json`) so other projects can appear on the globe.
- Performance: measure frame time and memory on a mid phone, and keep the globe interactive.
- **Gate:** the performance numbers are in the PR, and only verified nodes are labelled real.

## Phase 7: Lemuria Life integration (PRs in `SacredRebel/lemuria-life`)
- In this app: `/embed/globe` and `/embed/missions` (no menu, no sign-in, labelled demo or live data), `frame-ancestors` limited to lemuria.life, and a public read-only API for the published catalog and verified aggregates.
- On lemuria.life:
  - a "Live preview" of the globe and missions (lazy-loaded iframe with a poster image);
  - "Enter Playground" and "Discover missions" buttons on Home, Join, Technology and Member;
  - a Missions section with 6 cards;
  - verified impact counts on the impact page;
  - a weekly mission in the Living Earth newsletter (`docs/missions/WEEKLY-MISSION-EDITORIAL-KIT.md`).
  - Use a static JSON snapshot when the app is down.
- **Single login:** design and build one account across lemuria.life and Playground. The proposed default: Playground Supabase Auth serves both, and Lemuria's existing member data is linked, never merged or copied. Write the design in `docs/design/single-login.md` and build it; confirm with Paul before it goes live.
- lemuria-life's rules apply there: its `CONTRIBUTING.md` and `AI_RULES.md`, all `scripts/check-*` passing (including the 8,301-unit text inventory), an entry in `docs/plans/CONSOLIDATION-CHANGELOG.md`, and never touching its sale, treasury, checkout or production database.
- **Gate:** all lemuria-life checks pass, links and the preview work at 390 px and desktop, and the fallback works.

## Phase 8: Wallet, Trading and LEMU rewards (built fully; live only with approval)
- **Wallet page:** connect a Solana wallet (Phantom and others), prove ownership by signing a message, and read LEMU and SOL balances from chain (the real mint from lemuria-life's config). Read-only display; no custody and no private keys.
- **Trading page:** already visible in the app on demo data; build it on devnet against a test mint. Real trading waits for legal approval and Paul's go.
- **Mission rewards**, following runbook S4 in `docs/missions/RUNBOOK-FROM-LEMURIA-PR29.md`:
  - reward offers, budgets and intents with atomic reservation;
  - eligibility, and verified-wallet linking;
  - a founder-approval queue and a prepared exact transfer, signed by the designated founder signer;
  - finality reconciliation, receipts in "My missions", and a kill switch;
  - XP never converts automatically.
- Test every failure case from the runbook's G3 list on devnet.
- **Going live needs Paul's written go and a legal opinion.** Until then, no real money moves: devnet only, and the rewards production flag stays off. Everything else can be built and tested completely.
- **Gate:** the devnet test record is in the PR, flags default to off, and there are no keys in the repo.

## Phase 9: Playground OS bridge (Rust / Holochain)
- `HolochainAdapter` against Playground OS zomes, using `reference/playground-os-v2-ui/src/holochain` as the pattern.
- Write the quests zome spec that Playground OS needs (`docs/design/quests-zome.md`: entries, validation, reviewer capabilities) for Paul's Rust repo, and propose the implementation as files Paul can apply.
- Optional NodeID linking on the profile (proof of key control, consent, unlink).
- **Gate:** the same contract test suite passes against the Supabase and Holochain adapters (local conductor).

## Phase 10: Launch readiness
- Vercel is already connected (2026-12-01): production on `main`, previews per branch. Still to do: the domain (`app.lemuria.life` or `playground.lemuria.life`), and environment variables per environment.
- Monitoring (errors, uptime), backups, rate limits, abuse protection on submissions, and a security review checklist (`docs/SECURITY.md`).
- Accessibility pass, SEO and social images for public pages, PWA install, mobile polish.
- Docs: `docs/OPERATIONS.md` (how stewards work, how missions get published, incident steps) and a user help page.
- **Gate:** everything green, and a launch checklist for Paul with the remaining switches only he flips.

## Steps that need a human account
- Create the Supabase project and give its public URL and anon key (server secrets he sets himself).
- Create the Vercel project and domain.
- Legal and tax approval, and the go for rewards and the finance pages in production.
- Final privacy and terms text.
- The designated founder signer for any real transfer.
- Merging lemuria-life PRs (its `main` deploys the live site).

## Execution checkpoint (Dec 2 UTC)
See [STATUS.md](STATUS.md) and [BLOCKERS.md](BLOCKERS.md) for the live operational record. The seven initial phase implementations and backend readiness PR #23 are on main. Integrated local acceptance of the full authenticated participant/steward journey passed at b8000f6 in both 390px and desktop; current PR #24 repairs header overlap before merge. Phase 7 website integration is green on the existing Lemuria branch (83ea771), no merge before December 12. Phase 8–10 archived work remains unmerged under the explicit hosted acceptance gate. The older human-account setup bullets above are historical: dedicated Supabase and Vercel projects already exist; authorization and final domain are the outstanding items, not provisioning.

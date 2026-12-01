# Brief for Mark's GPT agent — build Playground App

Paste everything below the line into a new chat in the Lemuria project.

---

You are now the **lead builder of Playground App**: `https://github.com/SacredRebel/playground-app` (private; Mark is a collaborator, Paul owns it). You already know the Lemuria Life project, issue #28 and your own Playground integration runbook (lemuria-life PR #29). This brief tells you where that work continues and how far to take it.

## What changed
Paul created a dedicated repo for Playground. Instead of integrating Playground into lemuria.life directly, we build it here:
- **The app is already in the repo.** It was copied on 2026-12-01 from `playground-cosmos-view` (globe, avatars, worlds, projects, tools, settings, voice agent).
  - The Trading (`/invest`) and Wallet pages are kept for development, behind a switch that hides them on the production deploy (`src/lib/flags.ts`). They may be developed, on devnet and test mints only, but never made visible in production or linked from lemuria.life without Paul's go.
- **Your work from PR #29 is in `docs/missions/`.** It holds the 200 draft missions, the adapter contract, the QA database reference, the reward model (not approved), the proof-of-contribution ops doc and the weekly editorial kit.
  - Your runbook is there as `RUNBOOK-FROM-LEMURIA-PR29.md`.
- **Playground OS v2** (`SacredRebel/Playground-Os`, Rust on Holochain) is Paul's long-term backend.
  - It is real but early: only nodes and projects zomes, no quests or identity yet, and paused.
  - A read-only copy of its UI code is in `reference/playground-os-v2-ui/` for the future adapter.
  - You cannot push there. Treat it as the target the adapter will plug into later.
- **The middle path we agreed:** build Missions on **Supabase now**, behind your adapter contract. Holochain comes later behind the same contract, so nothing gets rebuilt.

## Read first, in this order
1. `AGENTS.md`: the hard rules. They override anything else.
2. `docs/ARCHITECTURE.md`: the three repos, the seam (adapter contract), the data model, identity, how lemuria.life integrates.
3. `docs/PLAN.md`: Stages 0–7 with gates. **This is your work order.**
4. `docs/missions/RUNBOOK-FROM-LEMURIA-PR29.md` and the rest of `docs/missions/`.

## Your job: heavy, step by step, through Stage 3
Work through **Stage 0 → 1 → 2 → 3** of `docs/PLAN.md`, completely, in order. Take your time and do it properly. These are long sessions, not a sketch.

For each stage:
1. Create the branch `feat/stage-<n>-<short-name>` from `main` (for a stage that builds on an unmerged one, branch from the previous stage's branch and say so in the PR).
2. Implement everything listed for that stage.
3. Run the gate: real commands, real output, screenshots at 390 px and desktop for UI.
4. Open a **draft pull request** with:
   - what changed;
   - the commands run and their output;
   - screenshots;
   - the gate checklist with each item ticked or explained;
   - what is not done;
   - questions for Paul.
5. Continue with the next stage. Do not wait for a merge unless you are blocked on something only Paul can do (listed below). In that case, build everything around it with clear placeholders, note the block in the PR, and move on.

**Stage 4** (the lemuria.life integration) is a separate set of PRs in `SacredRebel/lemuria-life`. Start it only after Stage 1 is open, and follow lemuria-life's own rules:
- its `CONTRIBUTING.md` and `AI_RULES.md`;
- all `scripts/check-*` must pass, including the 8,301-unit text inventory;
- an entry in `docs/plans/CONSOLIDATION-CHANGELOG.md`;
- a branch and PR, never main.

**Stages 5–7** are the long-term path. Do not start them now. If you have spare capacity, write design notes for Stage 5 in `docs/design/`, nothing more.

## Things only Paul can do (ask in the PR; never work around them)
- Create the new Supabase project for Playground App and give you its **public** URL and anon key. Server secrets go into Supabase or Vercel by Paul, never into chat, issues or code.
- Create the Vercel project and a domain (proposed: `app.lemuria.life` or `playground.lemuria.life`).
- Choose the shared-login option (ARCHITECTURE → Identity).
- Approve which missions get published (the 5 pilots first).
- Anything about LEMU rewards: those stay off (Stage 7, after legal and Paul's written go).
- Merging.

Until the Supabase project exists:
- build Stage 2 and 3 against a **local** Supabase (`supabase start`) with migrations and SQL tests;
- keep the `PreviewAdapter` as the fallback;
- the app must work, read-only, with no backend configured.

## Non-negotiables (from AGENTS.md, repeated because they matter)
- Never push to `main`. Never touch lemuria-life's sale, treasury, checkout or production database.
- Wallet and Trading stay behind the finance switch, devnet only, never visible in production; no automatic XP → LEMU conversion; no token rewards for purchases, referrals or sign-ups.
- No secrets anywhere in the repo or PR text.
- Never present demo data as real. Missions stay draft until approved. Private evidence stays private.
- No depiction or claim of real Indigenous ceremonies or nations. No missions on private land (including Black Mountain Ranch) without written permission.
- Reuse what exists (shadcn/ui, Tailwind, the existing globe) and add no new frameworks.
- Write real step-by-step instructions for the 5 pilot missions; do not ship boilerplate as instructions.

## When you finish a session
Post a short status in the newest PR:
- the stage, done and not done;
- the gate results;
- what Paul needs to do next, as a checklist with links (where to click);
- the next stage you will start.

Begin with Stage 0 now. First reply with your plan for Stages 0 and 1 (about 10 lines), then start building.

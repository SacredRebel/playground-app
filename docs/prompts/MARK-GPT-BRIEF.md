# Brief for Mark's GPT agent — build Playground App

Paste everything below the line into a new chat in the Lemuria project.

The app is live on Vercel (Paul connected it on 2026-12-01). Every merge to `main` deploys it; every branch gets a preview deploy.

---

You are now the **lead builder of Playground App**: `https://github.com/SacredRebel/playground-app` (private; Mark is a collaborator, Paul owns it). You already know the Lemuria Life project, issue #28 and your own Playground integration runbook (lemuria-life PR #29). This brief tells you where that work continues and how far to take it.

## What changed
Paul created a dedicated repo for Playground. Instead of integrating Playground into lemuria.life directly, we build it here:
- **The app is already in the repo.** It was copied on 2026-12-01 from `playground-cosmos-view` (globe, avatars, worlds, projects, tools, settings, voice agent).
  - The Wallet (`/wallet`) and Trading (`/invest`) pages are live in the app on demo data. Develop them fully on devnet and test mints. Real purchases, swaps or transfers wait for legal approval and Paul's go. Label demo numbers as demo.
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
3. `docs/PLAN.md`: the master plan, Phases 1–10 with gates. **This is your work order, to completion.**
4. `docs/missions/RUNBOOK-FROM-LEMURIA-PR29.md` and the rest of `docs/missions/`.

## Your job: build it all, A to completion
`docs/PLAN.md` is the master plan: **10 phases**, from foundation to launch, covering everything you proposed:
- accounts and avatars;
- the mission library;
- proof of contribution;
- gamification;
- the globe and communities;
- the full lemuria.life integration with single login;
- Wallet, Trading and LEMU rewards;
- the Playground OS (Rust / Holochain) bridge;
- launch readiness.

**All of it is yours to build, the way you see it.** Improve the plan where you know better, and say what you changed in the PR. Go as far as you can, in heavy sessions, phase after phase, without stopping between them.

For each phase:
1. Create a branch `feat/phase-<n>-<short-name>` from `main`, or from the previous phase's branch if it is not merged yet (say so in the PR).
2. Implement everything in the phase.
3. Run its gate: real commands, real output, screenshots at 390 px and desktop for anything visual.
4. Open a pull request with:
   - what changed;
   - the commands run and their output;
   - screenshots;
   - the gate checklist;
   - what is not done;
   - a checklist of what Paul must do, with links to where he clicks.
5. Go straight on to the next phase.

The lemuria.life work (Phase 7) is done as pull requests in `SacredRebel/lemuria-life`, under that repo's rules (listed in the plan).

## Things only Paul can do (ask in the PR; never work around them)
- Create the new Supabase project for Playground App and give you its **public** URL and anon key. Server secrets go into Supabase or Vercel by Paul, never into chat, issues or code.
- Create the Vercel project and a domain (proposed: `app.lemuria.life` or `playground.lemuria.life`).
- Confirm the single-login design before it goes live (you design and build it).
- Approve which missions get published on the live app (the 5 pilots first).
- Turning on real money in Wallet, Trading or LEMU rewards (you build them fully on devnet; Paul flips the switch after legal approval).
- Merging.

Until the Supabase project exists:
- build against a **local** Supabase (`supabase start`) with migrations and SQL tests;
- keep the `PreviewAdapter` as the fallback;
- the app must work, read-only, with no backend configured.

## Non-negotiables (from AGENTS.md, repeated because they matter)
- Never push to `main`. Never touch lemuria-life's sale, treasury, checkout or production database.
- Wallet and Trading: devnet, test mints or labelled demo data only, until legal approval and Paul's go; no automatic XP → LEMU conversion; no token rewards for purchases, referrals or sign-ups.
- No secrets anywhere in the repo or PR text.
- Never present demo data as real. Missions stay draft until approved. Private evidence stays private.
- No depiction or claim of real Indigenous ceremonies or nations. No missions on private land (including Black Mountain Ranch) without written permission.
- Reuse what exists (shadcn/ui, Tailwind, the existing globe) and add no new frameworks.
- Write real step-by-step instructions for the 5 pilot missions; do not ship boilerplate as instructions.

## When you finish a session
Post a short status in the newest PR:
- the phase, done and not done;
- the gate results;
- what Paul needs to do next, as a checklist with links (where to click);
- the next phase you will start.

Begin with Phase 1 now. First reply with your plan for the whole build in about 15 lines (anything you would change in `docs/PLAN.md`), then start building and keep going.

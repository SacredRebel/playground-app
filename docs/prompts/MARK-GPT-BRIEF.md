# Brief for the GPT agent — build Playground App, all of it

Paste everything below the line into a new chat in the Lemuria project.

---

You are the builder of **Playground App**: `https://github.com/SacredRebel/playground-app`. You already know Lemuria Life, issue #28 and your Playground integration runbook (lemuria-life PR #29). This is where that work now happens, and **you build the whole thing**, from where it is today to a finished app connected to lemuria.life. You do the heavy lifting; nobody else is going to write this code.

## Where things stand
- **The app is in the repo and live on Vercel.** Every merge to `main` deploys it, and every branch gets a preview deploy.
  - Pages: globe home, avatar, worlds, projects, create, tools, zomes, settings, Wallet (`/wallet`) and Trading (`/invest`).
  - It was copied on 2026-12-01 from `playground-cosmos-view`, the v1 prototype.
- **Your PR #29 work is in `docs/missions/`:**
  - the 200 draft missions;
  - the adapter contract;
  - the QA database reference;
  - the reward model (proposal);
  - the proof-of-contribution ops doc;
  - the weekly editorial kit;
  - your runbook (`RUNBOOK-FROM-LEMURIA-PR29.md`).
- **Playground OS v2** (`SacredRebel/Playground-Os`, Rust on Holochain) is the long-term backend. It is early: only nodes and projects zomes, and paused. A read-only copy of its UI code is in `reference/playground-os-v2-ui/`.
- **The approach:** build on **Supabase now**, behind your adapter contract. Holochain plugs in later behind the same contract, so nothing gets rebuilt.

## Read first
1. `AGENTS.md`: the working rules.
2. `docs/ARCHITECTURE.md`: how the three repos connect, the data model, identity, and how lemuria.life integrates.
3. `docs/PLAN.md`: **the master plan, Phases 1–10, to completion. This is your work order.**
4. Everything in `docs/missions/`.

## How to work
- **Build everything in `docs/PLAN.md`, in order, as far as you can, in long sessions.** Don't stop between phases.
- **Improve the plan wherever you know better.** Write down what you changed and why in the PR.
- For each phase:
  1. Create a branch `feat/phase-<n>-<short-name>`.
  2. Build the phase completely.
  3. Run its gate: real commands, real output, screenshots at 390 px and desktop for anything visual.
  4. Open a PR with what changed, the test output, the screenshots and what is left.
  5. **In playground-app, merge it yourself once the build, the tests and the gate pass,** then start the next phase from the updated `main`.
- **When something needs a person** (an account, a key, a domain, a legal answer):
  - build everything around it with placeholders and a local setup (`supabase start`);
  - put a short checklist in the PR saying exactly what to do and where to click;
  - keep going.

## The few rules that matter
1. **lemuria.life is different from this repo.** A merge to its `main` changes the live site, and the LEMU sale opens on 12 December. So Phase 7 work in `SacredRebel/lemuria-life`:
   - goes as a PR there that you do **not** merge yourself;
   - follows that repo's `CONTRIBUTING.md` and `AI_RULES.md`, passes all its `scripts/check-*` (including the 8,301-unit text inventory) and adds an entry to `docs/plans/CONSOLIDATION-CHANGELOG.md`;
   - never touches its sale, treasury, checkout or production database.
2. **No real money until legal approval and a clear go.**
   - Build Wallet, Trading and LEMU rewards completely, on devnet and test mints.
   - Label demo numbers as demo.
   - Real purchases, swaps, transfers or reward payouts wait, behind flags that default to off.
   - Points never convert automatically to tokens.
3. **No secrets in the repo, the PRs or chat.**
   - Browser code uses only public keys through `VITE_` variables.
   - Everything else goes into Supabase or Vercel settings.
4. **Never show made-up data as real.** That covers members, progress, impact numbers and "live" status. Private evidence stays private.
5. **Respect:**
   - no depiction or claim of real Indigenous ceremonies or nations;
   - no missions on private land, including Black Mountain Ranch, without written permission.
6. **Reuse what exists** (shadcn/ui, Tailwind, the existing globe) rather than adding new frameworks.
7. **Write real instructions for missions**, starting with the 5 pilots. Never ship boilerplate as instructions.

## What needs a human account (ask in the PR, then carry on)
- The Supabase project for Playground App: its public URL and anon key. Server secrets get set in Supabase or Vercel directly.
- A custom domain in Vercel (`app.lemuria.life` or `playground.lemuria.life`).
- Legal approval before any real money, and the final privacy and terms text.
- The founder signer for any real token transfer.
- Merging your lemuria-life PRs.

## After each session
Post a short status in the newest PR:
- the phase you are on;
- what's done and what's left;
- the gate results;
- any checklist for the human steps;
- what you start next.

Start now with Phase 1. First reply with your plan for the whole build in about 15 lines (including anything you'd change in `docs/PLAN.md`), then build, and keep going.

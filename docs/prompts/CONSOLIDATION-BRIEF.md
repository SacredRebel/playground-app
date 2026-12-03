# Consolidation brief — for Mark's GPT agent and Mark's Claude (3 December 2026)

Paste everything below the line into each agent. Both read all of it; each does only its own lane.

---

Stop all new features now. The last three days produced a lot of good, tested work, but it is spread over 41 branches and 40 stacked draft PRs, and nothing has reached `main` since 1 December. The app also presents itself as Lemuria's game, while Playground is the platform for every community. This brief fixes both. It replaces earlier briefs wherever they disagree.

## Read first
1. `docs/ECOSYSTEM.md` on `main`. **This is the architecture and it wins over every other doc:**
   - Playground is the neutral platform (passport, globe, node registry, the door, shared engines);
   - each community is its own repo, stack, data and look;
   - they connect through three plugs only: Sign in with Playground, the community card, missions and contribution;
   - its table says exactly which of your work belongs to Playground and which to Lemuria.
2. `AGENTS.md`, then `docs/PLAN.md` (still the roadmap, read through ECOSYSTEM.md).

## Lanes
- **Platform lane (Mark's GPT):** `playground-app` only. Branch prefix `platform/`.
- **Lemuria worlds lane (Mark's Claude):** the new `lemuria-worlds` repo only, once Paul has created it. Blender and 3D assets. Branch prefix `worlds/`.
  - Until the repo exists, it only reads and plans.
  - It writes nothing in `playground-app` except `HANDOFF.md` notes.
- **Never edit another lane's repo.** Requests go into that repo's `HANDOFF.md`.

## Step 1 — Consolidate playground-app (Platform lane)
**Goal:** one `main` that holds the best of the work and matches the live database, and almost nothing else.

1. **Base:** `feat/world-regeneration-integrator` (PR #35, head `60c087e`) is the source the live Supabase schema was applied from. Create `platform/consolidate` from it, rebased on current `main`, so the code and the live database match.
2. **Fold in, in this order,** one commit per item, taking only the newest version of each:
   1. community applications and shared identity (PRs #26, #27, #28);
   2. the member dashboard's *platform* parts: profile, my missions, progress;
   3. the newest Higher Self avatar engine (body, rig, motion, private GLB, portable presets), without the Lemuria outfits;
   4. the latest Connect privacy and retry fixes;
   5. the phase 8–10 devnet and launch code from PR #25, if it still passes.
3. **Park, don't merge:**
   - **Everything ECOSYSTEM.md lists under Lemuria** goes to one branch, `archive/lemuria-worlds`, with a `MOVE-LIST.md` naming every file and route. Lemuria's worlds lane moves it into `lemuria-worlds` later.
   - **Multiplayer, voice, XR and AR polish** go to one branch, `archive/realtime-xr`. They come back after the platform works live.
4. **Checks:** build, `npx tsc --noEmit -p tsconfig.app.json` (zero errors; there is one today in `src/lib/playground/seven-worlds.ts`), the full vitest run, and screenshots at 390 px and desktop. Merge into `main` when green.
5. **Clean up:**
   - close every other open PR in `playground-app`, with one line saying where its work went (main, archive/lemuria-worlds or archive/realtime-xr);
   - delete those branches.
   - **Done when:** the repo has `main`, the two `archive/` branches, and at most one working branch.
6. **Docs clean-up:**
   - keep `AGENTS.md`, `docs/ECOSYSTEM.md`, `docs/ARCHITECTURE.md`, `docs/PLAN.md`, `docs/STATUS.md`, `docs/BLOCKERS.md`, `HANDOFF.md`, `docs/missions/`, `docs/schemas/`, `docs/design/` (only what describes code on `main`);
   - move the other docs (world-builder, world-regeneration-game, evidence folders, launch candidates) to `archive/lemuria-worlds` or delete them;
   - update `docs/STATUS.md` and `docs/BLOCKERS.md` to the truth, and remove stale lines such as "Supabase permission denied".

## Step 2 — Make Playground neutral and make the door work (Platform lane)
1. **Remove Lemuria's branding** from the platform core (colours, temples, "Lemuria Playground", "World Regeneration Game"). Playground gets its own neutral look, built from the existing theme.
2. **The globe:**
   - realistic Earth (day, night city lights, relief), on the existing globe component;
   - glowing nodes of any type, from the `nodes` table;
   - verified, concept and proposal clearly labelled.
3. **The door:** tap a node → its community card → **Visit and join**, which opens the community's website and onboarding URL from its card. After onboarding, the membership shows on the person's Playground profile.
   - Lemuria's node points at lemuria.life.
   - Seed one second, clearly labelled demo node to prove nothing is Lemuria-specific.
4. **Sign in with Playground:** the plug a community uses to accept a Playground account. Write it as a short spec in `docs/design/community-plugs.md` (sign-in, community card, missions and contribution) and build the Playground side. No tokens in URLs.
5. **Live login:**
   - set Supabase Auth's site URL and redirect list to the production URL (only what is used, no broad wildcards);
   - keep sign-up invite-only;
   - Paul invites two test accounts. Ask for this in BLOCKERS.md and don't guess emails.
6. **Proof:** one participant on the live database completes: invited sign-in → profile and avatar → globe → node card → join the demo node → accept a linked mission → photo evidence → the steward verifies → XP and badge on the profile. Screenshots in the PR.

## Step 3 — Lemuria worlds (Lemuria worlds lane, after Paul creates `lemuria-worlds`)
1. Set up the repo:
   - `AGENTS.md` (copy the lane rules from ECOSYSTEM.md), `docs/STATUS.md`, `docs/BLOCKERS.md`, `HANDOFF.md`;
   - Git LFS for `.blend`, `.glb`, textures and video.
2. Move everything in `archive/lemuria-worlds`' `MOVE-LIST.md` into it. It is its own app with its own look, opened from the Lemuria dashboard.
3. Connect only through the three plugs: Sign in with Playground, Lemuria's community card, missions linked to Lemuria's node.
4. **Blender:**
   - original or properly licensed assets only, with each source and licence written down;
   - low-poly levels of detail that run on phones;
   - one asset per branch;
   - an exported GLB plus screenshots in the PR.
5. **Black Mountain** stays labelled as a proposal. No real ceremonies, nations or private-land claims.

## lemuria-life
- The Lemuria member dashboard and member login PRs stay as **drafts** in `lemuria-life`.
- Nothing is opened for merge there before **12 December**, and nothing touches its sale, checkout, treasury or database.
- After the 12th, Lemuria's onboarding page there adds **Sign in with Playground**.

## How you work, every day
- **One worktree per task, one branch per task.** Merge into `main` when green, then delete the branch the same day.
- **At most one open PR per lane.** No stacked PRs, no PRs based on other PRs.
- **Merge your own PRs** in your lane's repo when the checks are green. If `main` breaks, fix it or revert it first.
- **No status reports to Paul or Mark.**
  - Progress goes in `docs/STATUS.md`.
  - Things only a person can do go in `docs/BLOCKERS.md`, with the exact click path.
  - Notes to the other lane go in `HANDOFF.md`.
- **Vercel:** deploys come only from `main`. If a deploy is blocked by the free plan's commit-author rule, don't work around it; note it in BLOCKERS.md. Paul is deciding: make the repo public, or deploy it from Mark's own Vercel account.

## Guardrails (unchanged, still absolute)
1. **No secrets** in code, PRs, chat or `VITE_` variables. Server secrets only in Supabase function secrets.
2. **No real money:** devnet and test mints only; reward and finance flags off; no automatic XP → token conversion.
3. **Database:** forward-only migrations on the live database, applied only after CI passes. Never reset or replay drafts over live objects. RLS on every table, and no self-review.
4. **Truth in the UI:** nothing shown as live, real or verified unless it comes from the database; demo data says "Demo".
5. **Respect:**
   - no depiction or claim of real Indigenous ceremonies or nations;
   - no missions on private land without written permission;
   - no real person's likeness without consent.
6. **No new paid services or accounts** without Paul's yes.

**Start with Step 1 now (Platform lane).** The Lemuria worlds lane starts by reading and planning, then begins Step 3 once `lemuria-worlds` exists.

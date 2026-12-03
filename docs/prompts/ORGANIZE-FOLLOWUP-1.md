# Organize follow-up 1 — Mark's GPT agent (3 December 2026)

Paste everything below the line.

---

Good start: the three branches and MOVE-LIST.md are the right shape. Four things to unblock you, then keep going without reporting back.

1. **Run your checks in CI, not locally.** Your local checkout is blocked by DNS, so don't wait on it.
   - Rebase `platform/consolidate` on current `main`. Main only gained docs: `ECOSYSTEM.md`, `CONSOLIDATION-BRIEF.md` and `ORGANIZE-PROMPT.md`.
   - Open **one** PR, `platform/consolidate` → `main`. The **Playground phase gate** workflow runs the build, `tsc`, vitest and the browser checks on every PR. That is your gate.
   - Fix until it's green, then merge it yourself.
2. **Extract the Lemuria routes before merging.**
   - `platform/consolidate` still has Lemuria pages, for example `src/pages/WorldPortal.tsx`, the Lemuria parts of `Worlds.tsx` and `WorldBuilder.tsx`, and every Sanctuary, seven-worlds, Black Mountain and Future Earth route.
   - Remove them from this branch; they live on `archive/lemuria-worlds`.
   - `Worlds` and `WorldBuilder` may stay only as generic, community-neutral tools.
   - Old URLs that were already shared redirect to the Lemuria node's card.
3. **Both repos are now public.** The Vercel commit-author block applied to private repos only, so deploys of your merges to `main` should now go through.
   - Remove that blocker from `BLOCKERS.md` once a deploy of your commit succeeds.
   - Don't change the deploy workflow.
4. **Delete branches as soon as their work is safe.**
   - There are 45 branches right now. All 41 old heads are reachable from the two archives, so delete those 41 branches and close their PRs, each with one line saying where the work went.
   - **Done when:** only `main`, `platform/consolidate`, `archive/lemuria-worlds` and `archive/realtime-xr` remain.

Then go straight to Step 2 of `docs/prompts/ORGANIZE-PROMPT.md`: the move into `lemuria-worlds`, which is public, empty and ready. Then Step 3. Progress goes in `STATUS.md`, only person-actions go in `BLOCKERS.md`, and you don't need to send a report after each step.

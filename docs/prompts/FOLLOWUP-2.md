# Follow-up 2 — Mark's agents (4 December 2026)

Paste everything below the line.

---

Good work: #67 and #68 are merged, main is green, the Strategy issue is up and the Vercel deploy from main now succeeds. Three corrections, then keep going without reporting back.

1. **Lemuria work is being built in the wrong repo.**
   - `playground-app` has `feat/lemuria-master-integration` (141 commits) and `feat/lemurian-village` (142 commits): Sanctuary, World 001 and the Lemurian village. PR #70 is also stacked on another branch instead of `main`.
   - All of that is Lemuria and belongs in `lemuria-worlds` (ECOSYSTEM.md).
   - Fold both branches into W-01 (`lemuria-worlds` PR #3) or a follow-up `worlds/` PR there. Close #70 with one line saying where the work went, then delete both branches.
   - **Done when:** `playground-app` has only `main` plus at most one working branch per agent, and no Lemuria world code outside `lemuria-worlds`.
2. **Finish the transfer (W-01) before new world features.** A village that lives only on a side branch isn't shipped. Merge W-01 when its build, tests and screenshots pass, then build new districts in `lemuria-worlds` on `main`.
3. **Fewer doc-only commits.**
   - Most recent commits only record audits and handoffs.
   - Update `STATUS.md` once per merged task, and post the rest in the weekly Strategy comment.
   - Remove the Vercel item from `BLOCKERS.md`: the main deploy at 00:50 on 4 December succeeded.

Waiting on Paul (leave it in BLOCKERS.md, don't ask again): Supabase Auth URLs and the two invited test accounts.

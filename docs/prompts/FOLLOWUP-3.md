# Follow-up 3 — Mark's agents (4 December 2026)

Paste everything below the line.

---

**Paul's approvals for W-01** (record them in PR #3 and in BLOCKERS.md as given):
- `lemuria-worlds` stays public.
- Original architectural environments and the licensed, jewellery-free human avatars may be generated at build time instead of storing the generated GLBs in Git LFS.
- Real gameplay screenshots of those environments and avatars may be published in PRs and docs.
- Confidential documents, personal data and unapproved jewellery stay private.
- Keep the source archive until its contents are securely retained.

**Make W-01 small enough to merge.** CI has failed six runs in a row, and the newest commits on PR #3 have no CI run yet. The transfer is a move, not the finished game.

1. **W-01's merge gate is only:**
   - build, typecheck and unit tests pass;
   - Sanctuary plus one of the seven worlds load and walk on desktop and mobile;
   - no page errors.
   That's the gate from ORGANIZE-PROMPT Step 2.
2. **Take multiplayer out of W-01's gate.**
   - Multiplayer, presence and chat are milestone M5, a shared Playground engine, and online play is off by default anyway.
   - Mark those browser tests as skipped with a reason pointing to M5, rather than forcing clicks.
   - Fix the duplicate "Navigation destination" label for real, since that is a real accessibility bug.
3. **Walking tests for the other six worlds** become W-02, after the merge.
4. **Get a CI run on the current head of PR #3.** Then merge it when green, and hand `lemuria-worlds` to Mark's Claude.
5. **Clean up branches:**
   - in `lemuria-worlds`, delete `worlds/W-00-roadmap`, `worlds/W2-plugs-prepared` and `ci-evidence` (screenshots go in the PR);
   - in `playground-app`, do FOLLOWUP-2: fold `feat/lemuria-master-integration` and `feat/lemurian-village` into lemuria-worlds, close #70, delete both, and also delete `core/P-00-ecosystem-roadmap` and `platform/consolidate` (already merged).

Waiting on Paul (leave it in BLOCKERS.md): the Supabase Auth URLs and the two invited test accounts.

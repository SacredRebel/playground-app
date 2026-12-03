# Multiplayer security reconciliation — PR #50, #54 and #58

Date: 2026-12-03. Branch `review/multiplayer-security-reconciliation`, based on PR #58 head `a485d6b`.
Owner of hosted application and release: Paul. **No hosted database change was made.**

## Why these three conflicted

All three fork from `ee0fbfa` (PR50's base before its last commit):

| PR | Head | On top of `ee0fbfa` |
|---|---|---|
| #50 | `7aedd62` | 1 commit: retry-safe message IDs + per-account lock + concurrent CAS test |
| #54 | `8a3b680` | 6 commits: a second, independent take on the same retry fix, plus client retry ID in Connect and stale-JWT/reauth test |
| #58 | `a485d6b` | 25 commits: PR53/55/56/57 visuals, HUD, avatar — no multiplayer SQL; excluded #54 pending security reconciliation |

PR #54 conflicts with #50 because both rewrote the same `send` block. Neither was in #58.

## Resolution (file by file)

| File | Taken from | Reason |
|---|---|---|
| `connect-network.sql`, `upgrades/pr35-to-pr50.sql` | **PR50** `7aedd62` (cherry-picked with `-x`) | Stronger: locks the caller's directory row (serializes each account's writes, closing the rate-limit race), re-checks the session after taking the lock, type-checks the request ID, and re-reads on an insert conflict so a simultaneous identical retry stays idempotent. PR54's version raised on that race and cast the ID without a type check. |
| `src/pages/Connect.tsx` | **PR54** | Only PR54 sends a stable request ID from the client; without it the server-side retry fix is never used. |
| `scripts/test-local-world-room.mjs` | **PR54** | Adds stale-JWT denial across world/Connect/shared/coop and re-authentication rejoin. |
| `scripts/test-local-social-network.mjs`, `test-local-shared-world.mjs` | **PR50** | Superset of PR54's assertions (also checks the conflict reports revision 2). |
| PR58 visual/HUD/avatar files | **PR58** unchanged | No overlap. |

## New hardening in this branch

1. **Deleted messages cannot be resurrected.** Before: sender deletes a DM, then a late network retry with the same request ID re-inserted it (PR54 listed this as uncovered). Now `connect_message_tombstones` reserves deleted IDs; a replay returns `Message unavailable`. Tombstones are purged with messages after 30 days by the existing operator-only retention function. Service-role only; RLS on; no client grants.
2. **Room chat request ID is type-checked** like Connect's (non-string IDs rejected).

Both changes are applied identically to the fresh schema and the forward upgrade.

## Verification

Runner: `supabase/tests/acceptance/run-disposable.sh` (also CI: `.github/workflows/multiplayer-acceptance.yml`). It needs no Docker or Supabase CLI: it builds throwaway PostgreSQL clusters with a Supabase-equivalent platform layer (`supabase-shim.sql`: `anon`/`authenticated`/`service_role`, default grants, and `auth.uid()/jwt()/role()` with GoTrue's own definitions, `auth.sessions` for revocation). Each RPC call is a separate connection as role `authenticated` with per-request JWT claims — the same way PostgREST calls them.

| Gate | Result |
|---|---|
| 11 committed migrations + `world-drafts.sql` byte-identical to hosted history blobs | PASS |
| Upgrade path built from the **exact hosted v13 blobs** (`5e31f6a` + `d642b8d`) then the forward delta, one transaction | PASS |
| Fresh vs upgrade catalog (functions, ACLs, columns, constraints, policies, RLS, triggers, indexes) | **identical, 906 objects** |
| Existing `multiplayer-upgrade-security.sql`, `phase4-security.sql` | PASS both paths |
| Three-account acceptance (A, B members; X signed-in, unauthorized) | **28/28 fresh, 28/28 upgrade** |
| Negative controls, same harness | PR58 alone 24/28 · PR50 alone 27/28 · PR54 alone 27/28 |
| Hosted, read-only (`list_migrations` + SELECT fingerprint) | 13 migrations, versions as recorded; all 9 security-critical function bodies match the emulated baseline md5; 48 tables; delta **not** applied |

The 28 checks cover: anon privilege denial; forged session; subject/session spoofing; anonymous-auth tokens; all 20 private tables unreadable; two-member presence by alias with no UUID leakage; outsider room rejection; unlisted rooms; one live world per account; server-clamped movement; duplicate-device refusal and hand-over; global sign-out revoking all four RPC families with immediate presence removal and re-login rejoin; room-grant revocation; nearby vs room chat radius; chat replay, tamper, foreign-sender and rate limit; contact consent; DM delivery, replay, tamper and outsider read/write; simultaneous duplicate send; delete + replay tombstone; invite-only groups; scheduled gatherings; per-account write serialization; turn-based cooperative construction with station proximity; simultaneous construction race; concurrent CAS world edits with convergence and no owner bypass; cross-surface blocking; in-world alias block; collaborator revocation.

Evidence: `docs/world-regeneration-game/evidence/multiplayer-reconciliation-20261203/`.

## Not verified here (be explicit)

- `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, Playwright browser fixtures: this environment has no package registry access. `Connect.tsx` was parsed and transpiled with TypeScript; the `.mjs` fixtures pass `node --check`. The existing `local-supabase.yml` CLI gate now also triggers on this branch and must go green.
- PostgreSQL 16 locally vs 17 hosted. Function fingerprints matched across versions, but run the CI gate as well.
- Hosted two-account acceptance, voice, physical XR devices, 390 px/desktop screenshots.
- PR55 moved to `641403b` after PR58 pinned `3d26733`; that delta is still not inspected (unchanged from PR58's note).

## Hosted application procedure (Paul, after review — not done)

1. Confirm CI green on this branch's exact SHA (`multiplayer-acceptance` + `local-supabase` fresh/upgrade + phase gate).
2. Take a backup / PITR point. Re-run `hosted-readonly-fingerprint.sql` and confirm the md5 values still match those recorded in `hosted-readonly-fingerprint.md`.
3. Create one new CLI migration whose body is exactly `supabase/schema-drafts/upgrades/pr35-to-pr50.sql` at the reviewed SHA; apply once, atomically. Do not `db push`, `reset`, `repair` or replay baseline SQL.
4. Read back: tombstone table present with RLS and no client grants; `world_drafts.revision` present; run `multiplayer-upgrade-security.sql`.
5. Hosted acceptance with two designated invited accounts plus one outsider, beta flags on only for those accounts. Rollback is flags off + room-grant revocation; no destructive rollback.

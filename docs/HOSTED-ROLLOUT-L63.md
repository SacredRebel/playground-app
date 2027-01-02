# Hosted rollout: project prxxjicrzhfosqggqtup

**Not applied. Needs owner approval.** Checked read-only on 21 December 2026: 13 migrations, 0 accounts, schema identical to the rehearsal baseline.

## Why the repository cannot simply be pushed

- Hosted recorded its migrations under other version numbers. A push would replay `world_drafts` and `integrator_social`.
- Its `integrator_social` is an older revision. B-11 would install cleanly on top, then every room call would fail (`column r.session_id does not exist`).

`supabase/hosted-forward.v1.json` lists what is installed and the exact forward order. `scripts/test-local-hosted-forward.mjs` rehearses it in CI and requires the same schema as a fresh install.

## Steps

1. Take a backup. Run `supabase/schema-fingerprint.sql` on hosted and keep the result.
2. Apply each file in `forward`, in order, one migration each, using the file name as the migration name. Stop at the first error.
3. Run the fingerprint again. It must equal a fresh install's.
4. Check the security advisors. "RLS enabled, no policy" on private tables is expected.
5. Merge the membership pull request, then the game-saves pull request.

All steps are additive and no existing row is changed. To back out, revert the app; leave the new tables in place.

## Left as they are

Signup policy, rewards (`reward_qa_control` paused), room grants, voice, node publication.

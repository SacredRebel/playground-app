# Hosted Playground foundation — verified 2026-12-02 UTC

Target: existing dedicated Supabase project `prxxjicrzhfosqggqtup`, Playground - Lemuria (US East, PostgreSQL 17). Authorized Composio connection alias Playground. Initial catalog: zero application tables, migrations, users and buckets. No changes to other Lemuria projects.

## Applied source and remote migration history

Exact tested source: PR #35 commit `60c087e576114a46211126d08453c3dab0ba64e2`. Isolated acceptance run 46980874780 passed. The Supabase Management API assigned new remote version identifiers; **do not blindly run supabase db push, reset, or migration repair on this project**. Reconcile local versions to this recorded mapping and verify statement identity in a reviewed release procedure. The last two source groups are schema drafts assembled by the passing disposable CLI workflow, not previously committed timestamped files.

| Source migration/group | Git blob SHA | Hosted history version |
|---|---|---|
| 20261201180501_identity | 1d2adfb92444f59edc7e7930b39bd7a203ead95f | 20261202230153 |
| 20261201182705_higher_self | 580a172e80cede0a90d449815780beebdb80c95c | 20261202230157 |
| 20261201183432_missions | 9e0173ab1c03dfdfdbe8f6fa3a7011d9c22f29ce | 20261202230201 |
| 20261201184749_contribution | 6e14bd299209bc28612f5daf4c79b10f6d3c3c28 | 20261202230218 |
| 20261201185026_progression | 428ee2134bc901f323170dc12902c11fe14cefbe | 20261202230222 |
| 20261201190557_nodes | ff660c10c40df0613f87d3f0f6d35fd03f82c358 | 20261202230225 |
| 20261201190735_public_bridge | d342c7c520cd2e07f35bb1dcb24a6b6f6db53106 | 20261202230229 |
| 20261201205906_reward_qa (disabled, no funding) | 9dd2493de4b8ae7c3ff74bc13fbdd2bd31564388 | 20261202230240 |
| 20261201233459_community_participation | a9e0b845b853ba46ce80777a5cade04196354fbd | 20261202230243 |
| 20261202031741_community_applications | 261b815681b5a42327a250cbb551878d46a4ddc7 | 20261202230246 |
| 20261202033240_shared_identity_store | 455be983f2f733f9b54091278a79c5b9bd7642f2 | 20261202230250 |
| 20261202220312_world_drafts (supabase/schema-drafts/world-drafts.sql) | 8d3292b972dde966aeb33e18f41c3f3dbbf622d6 | 20261202230302 |
| 20261202220313_integrator_social (social-world.sql then connect-network.sql) | 5e31f6af82ee0e8cd16177611642d745da6a3896 + d642b8d905874aeb36aec339ba2035fa4b200339 | 20261202230306 |

All 13 API migration calls returned success, and read-back returned all 13 entries. No manual history modification. Record exact source hashes, not secrets.

## Hosted read-back

- 31 public + 17 playground_private application tables: RLS enabled on all 48; zero private table grants to anon/authenticated/PUBLIC.
- No public SECURITY DEFINER functions. Canonical playground_world_action, playground_connect_action and coop_advance/coop_read denied anon, granted authenticated; retired world_room_read/send/step/leave denied both roles; identity_link_prepare denied both roles. These are privilege observations, not a hosted two-user runtime test.
- Private playground-evidence JPEG-only 2 MiB bucket with reviewed storage policies; no client insertion/update/delete in this bucket.
- Two cooperative projects seeded, stage 0: food-garden and learning-pavilion. No member allowlist or test users created.
- 200 draft mission rows imported from exact docs/missions/mission-seed.v3.json blob e2b461a3794ccb9f28c82a60bfd5b419d7cd6fda using the existing local importer field mapping and ignore-duplicates semantics in 20-row batches. Verified 20 per each of ten categories, 200 total, 0 published, zero non-draft/capacity/deadline records. No token reward, physical impact or real-world access claimed.
- reward_qa_control.enabled=false verified. No budgets funded, wallets linked, transactions, payouts, or financial activation.
- Security advisor returned 25 INFO findings for RLS enabled with no policies on intentionally service/RPC-only tables (17 private, eight public); no ERROR or WARN findings returned by this endpoint. Do not add permissive policies to silence info. A full hosted runtime and operational security review is still required.
- Auth settings: site_url http://localhost:3000, redirect allowlist empty, jwt expiry 3600, email enabled, email autoconfirm false, anonymous users disabled. Database SSL enforcement config false. No changes to these settings yet: verify approved preview domain and client compatibility, then scope redirects, set short session policy and require TLS. Do not authorize arbitrary domains or use personal credentials in code.

## Release boundary

PR #50's newer hardened schema candidate is not applied; latest integration checks were failing. Keep the passing PR #35 source baseline and apply only reviewed, forward-only delta migrations after CI. Never replay the full draft SQL over live objects. Existing app deployment/Edge Functions, credentials and exact auth redirects have not been configured here. Hosted two-user browser, private asset storage, voice, account linking to Lemuria, retention/moderation, physical headset and full textured-world acceptance remain outstanding. Archive mirror requires a private bucket and actual verified object uploads; not done. No production app deployment. No other Supabase project modified.

Operator next gate: verify active account with approved project scope, reconcile remote migration history to repository versions without reapplying SQL, configure approved staging origin and deploy only reviewed functions, then run a non-destructive hosted acceptance with separately authorized test members. Do not run disposable fixture scripts or reset against hosted database.


## Essential activation follow-up
- Deployed only the required reviewed evidence-photo Edge Function from PR35 60c087e, source blob 09c874a00e58827419d4e7bee84c215b2150a335. Supabase reports ACTIVE version 1, verify_jwt=true, bundle hash 795e3ddf30eb3b574dd11acd2d91c165e8ceaf891cea528dc9cfaf2a165eb25c. Hosted invocation from unapproved origin returned HTTP 403 Origin denied; invocation with anonymous key, valid-shaped fixture ID and no user session returned HTTP 401 Session denied. No evidence uploaded. Real authorized photo attachment still requires invited participants, approved mission, steward and exact preview origin. The six retired avatar endpoints are not deployed: no existing hosted endpoints and no reason to install obsolete functions.
- Vercel Composio authorization initiated for the Playground account; pending user authorization. No Vercel environment edits or deployment. Existing runtime client accepts VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable or legacy anon only). Verified target URL https://prxxjicrzhfosqggqtup.supabase.co. Inspect existing project repository binding and exact protected preview hostname before setting branch-specific variables, finance visibility off, and exact Auth redirect/CORS scope. Never expose secret/service-role keys. Do not enable advanced sanctuary or Connect features against the earlier hosted schema until the reviewed forward delta and tests pass.
- Latest exact PR50 head 93c3c25: workflow runs 46991517540, 46991517557, 46991527881, 46991527787 all failed. Job log endpoints return BlobNotFound 404, job step lists and artifacts empty. No specific failure established. Local execution runtime still cannot resolve github.com; no Docker/Supabase CLI present. Preserve PR35 passing baseline. Do not weaken tests, retry migration baseline, or activate unverified hosted features. No fabricated user sessions or actual screenshots. Two real invited member tests require approved preview and Auth configuration. 


## Verified invite-only Auth follow-up — 2026-12-02 UTC
- Rechecked existing dedicated project via authorized Composio Playground account: ACTIVE_HEALTHY; original direct connector still denied, no alternate project used.
- Confirmed 13 applied baseline migration records, all 48 application tables RLS-enabled, 200 mission drafts (zero published), zero Auth users, profiles, drafts and active room grants before change. Own-profile, Higher Self and draft policies require active session and owner; canonical social RPC is present but hosted baseline does not contain the newer per-presence session_id or sanctuary-circle-v02 bounds. Do not enable newer sanctuary/Connect flags until exact tested forward delta.
- Changed ONLY Auth disable_signup from false to true for invite-only beta. Verified readback: email enabled, anonymous and Google disabled, mailer_autoconfirm false, jwt_exp 3600, site_url http://localhost:3000 and empty redirects unchanged. Rollback is disable_signup=false only if owner approves a public sign-up policy. No real accounts or invitations created, no service secrets stored, no production deployment or schema replay.
- Vercel connection not active in Composio at inspection. Need existing protected preview hostname and authorization before configuring redirects and inviting designated test accounts. No guessed hostname, wildcard redirect or duplicate deployment. Latest inspected integration head 809d16e had failing phase and isolated DB workflows; retain baseline, exact CI and hosted two-account acceptance before activation.

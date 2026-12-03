# Playground status — 3 December 2026

## Step 1 — consolidation
Feature freeze; ECOSYSTEM.md governs. PR #67 is the only open platform PR, base main. Rebased the platform sequence onto main a5f19d5 (handoff and follow-up preserved). The only four branches are main, platform/consolidate, archive/lemuria-worlds and archive/realtime-xr. Closed the 39 superseded open PRs with archive destinations (PR #62 already closed); verified 41 exact source heads reachable in the archives before deleting their branch refs.

- Live schema baseline #35, 60c087e. Existing installed migration history preserved. Community application/shared identity, base avatar, reviewed Connect UI and devnet work integrated without enabling a new live protocol or finance.
- Community routes and original assets removed from platform candidate; shared old URLs redirect to the community card. Generic World Builder and base avatar remain. Archive MOVE-LIST.md and ARCHIVE-HEADS.json preserve original paths and revisions. Legacy local-storage identifiers are retained/read for compatibility, not community UI branding.
- Extracted generic #62 mission preparation, permission guard, layout merge helper and design review with tests. Shared realtime UI stays parked; no live changes. Community world paths and land proposals remain archived.
- CI replaces unavailable local checkout. On 35fe9d3 phase gate 47217664161: lint, TypeScript, 73 tests, build and mission accessibility 1 passed; browser failed on the stock avatar Side/side locator. This patch corrects that locator and adds preparation-packet browser acceptance. Prior isolated run 47216452662 passed disposable database security and participant/steward browser journeys at 390/1440; failed only on removed community world entry. New isolated run removes that retired world UI scenario while retaining platform security gates.
- Exact new revision must pass full CI and produce both viewport screenshot artifacts before merging PR #67. No successful deployment of the consolidation yet.
- Step 2 (one-time community move) and Step 3 remain gated by the preceding step's completion. No hosted database mutation, Lemuria website change, deployment workflow change, or archive deletion.

## Next
Verify exact PR head's phase, isolated Supabase and Rust checks; correct any failure and merge only after green. Then perform the one-time Lemuria repository transfer according to ORGANIZE-PROMPT.md.

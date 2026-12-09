# V12 private service and property contract checkpoint

The B-09–B-14 repository foundation is accepted at edc63ffe4c925ff5888ad4e9355746615dac4b5b. Do not repeat those migrations.

## Implemented candidate

Use `privateProjectsForSession({userId,token})` from `src/lib/playground/private-projects.ts` for accepted B-10 metadata, tasks, logs, mission links and verified progress. The typed contract exposes loading (caller sets while awaiting), empty, success, conflict, permission-denied and recovery. An empty progress result is not zero verified XP. Keep stable caller-generated UUIDs for retries; reload on conflicts or ambiguous transport failures. Do not cache results across account changes. Use `usePrivateProjectOperation` for UI state and pass a callback that receives the bound service. It sets loading, suppresses superseded responses and clears on session change. The adapter verifies the originating session before sending, pins the existing Auth token per request and rejects a response if the session changed. Existing RLS and RPCs remain the authority; no client award, second auth stack or GitHub JSON persistence.

This candidate does not switch the legacy canvas UI, because its geometry persistence and ownership contract is not approved. Existing world draft persistence is limited to the accepted owner-private concept layout, not a full asset/graph service.

## Recovered owner requirements

HANDOFF.md (2026-12-03, Paul → GPT) requests Lemuria network plus six property entries (Black Mountain Ranch, Sulphur Mountain, Howard, Keri's, Cher's, Rose Valley), relationship/region/position and honest stage, real verified join and community missions filter. src/data/communities.ts is the current presentation registry; docs/ECOSYSTEM.md assigns private community data to its own repo. Neither source establishes acquisition, land permissions or verified membership. Black Mountain remains proposal. No precise property coordinates or private owner details copied or published by this candidate.

Paul decision required: whether public node cards or community-owned private property records hold geometry; approved field schema, provenance and per-property permission; separate invitation, membership, editor/reviewer ACL, revocation and audit rules; graph schema and owner/task relationship, revisions, quotas and import consent; creator asset ownership/retention and operation-specific permissions. No automatic legacy import. These are proposed acceptance questions, not an approved B-15 architecture. Canonical numbered B-15 scope is not confirmed. Keep new schema and hosted mutations blocked until approved. Existing identity, mission review, contribution and progression remain canonical.

Operator: independently verify dedicated hosted project inventory/recovery and deployment; forward-only reviewed migrations under founder authorization. No finance, rewards, voice, multiplayer, real event publication, package execution or unrestricted publication.

## V13 accepted-schema recovery extension (candidate)
The same session-bound service now exposes `getProject(projectId)`, `listTasks(projectId, after?)`, `listLogs(projectId, after?)`, and `getTaskLink(taskId)`. Each queries the existing owner-only B-10 tables using an explicit field list. Foreign and nonexistent singleton records are indistinguishable (empty); malformed payloads or transport failures are recovery, not empty. Lists contain at most 50 rows sorted by immutable UUID; use the last returned UUID as the next exclusive cursor. These are individually authorized reads, not a transactional snapshot or complete account export. Archive does not erase records or verified attribution. Do not use log text as evidence or allow automatic import/replay. No schema, RLS, deployment, feature flag or AI authority changes.

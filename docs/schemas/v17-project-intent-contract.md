# V17 private project engine — proposed interface for owner review
This is a design contract, not approved B-15 scope, a runtime, an ACL, or a migration. Based on main 2be276bf and #113. #116 b1bfc7cb is an unchanged, separate review gate. Do not depend on its four reads until owner merge and main acceptance. Existing ecosystem ownership in ECOSYSTEM.md prevails.

## Existing service / user intent
| Intent | Existing authority | Constraint |
|---|---|---|
| My projects | listProjects | 50-row offset page, mutable ordering; not snapshot/export |
| Open project | getProject (#116) | one exact owner record; foreign/missing both empty |
| View tasks / activity | listTasks/listLogs (#116) | UUID keyset, 50 rows, explicit projections; UI sorts only retrieved rows |
| New project / task | saveProject/saveTask | caller-generated stable UUID and expected=-1; create only after explicit user action |
| Edit project / task | same RPC | current expected revision; no last-write-wins; preserve fields not edited |
| Archive | same RPC | explicit manual action; no AI archive; archive is not erasure |
| Add activity note | appendLog | append-only; stable ID for same content on retry |
| Link contribution | linkMission | explicit manual action; canonical eligible unstaged accepted instance; immutable, no auto-link |
| Progress | getProgress | canonical verified projection; empty is unavailable, not zero |

Existing /projects legacy JSON must remain explicitly demo/legacy until owner wires actual private service to the same route. No automatic import, local cache of private records, or GitHub writes as private persistence. Use existing session-bound service and operation hook. Hide/clear account-specific data synchronously at auth change, supersede outstanding operations, and show loading/empty/recovery/conflict/permission-denied distinctly. Capture current account and revision on user action. On uncertain write outcome reload and compare, never blindly replay or generate a new UUID. Project listing is offset-paged and not consistent under concurrent changes. Read recovery pages are individually authorized, not an atomic snapshot.

## Proposed expansion decisions — no persistence changes
| Area | Proposed boundary | Owner decision / acceptance |
|---|---|---|
| Graph | stable typed edges referencing canonical IDs, no duplicate project record | allowed kinds, cycle policy, parent/child and cross-project ownership, graph revision, quotas, transaction scope |
| Milestones / tasks | extend accepted task semantics only after approval | status transitions, completion distinct from verified impact, dependencies, dates, archive rules |
| Spatial | reference versioned authorized public node or private creator draft, do not copy sensitive geometry | provenance, coordinate system, permission for each association; Black Mountain remains proposal |
| Notes / files | existing append-only logs; file reference only after approved private asset policy | MIME/size, storage access, retention, scan, signed URL lifetime, deletion; no arbitrary URL fetching |
| Calendar | derived view of approved dated tasks only | time zone/date-only semantics, range limit, no invented external synchronization |
| Creator drafts | link accepted owner-private draft ID and revision; not a copied asset | relation cardinality, deleted draft handling, cross-service permission recheck, no publication |
| Collaboration | owner-only until shared ACL is approved; no cross-account private data | roles/capability map, invite target+expiry, revocation, per-request checks, grant revision, audit retention, owner transfer |
| Export | individually authorized reads are not a complete export | consistent snapshot manifest, file permissions, redaction, expiry and revoked downloads; no exported raw tokens |
| Deletion | existing delete_my_account lifecycle, no competing delete API | retained/pseudonymized canonical attribution per approved policy; graph/files/grants and export cleanup must be tested before activation |

## AI proposal boundary
The inert parser in src/lib/playground/private-project-intent.mjs accepts JSON proposals for eleven operations, six reads and five writes. No service invocation, credentials, model-selected owner, access grant, raw RPC/SQL, URL, publication, archive, deletion, invite, mission link, evidence submission or XP award. The runtime does not exist in this change. It must obtain identity from the trusted application session (never model input), recheck consent and service availability, scope reads to user-selected records and bounded pages, minimize what leaves the account, and treat logs/files as untrusted content. Render proposed write with exact target, old/new values and revision for independent human confirmation. Confirmation is a trusted one-time binding to operation+args+account+session+expiry, not a model boolean. The app generates new stable UUIDs and binds expected revision from the current read; never trust a model's revision as authority. Reject stale confirmations, cancel queued work on account change, and recheck the session and RLS at execution. No automatic batch execution or retries. Four reads marked requiresAcceptedRecoveryReads stay unavailable before #116 owner acceptance. Parsing valid JSON is not authorization, review, or confirmation.

## Acceptance after owner integration
Existing candidate CI is not hosted or workspace acceptance. Test two distinct users plus steward/admin in disposable and approved hosted settings. A: create project and task, reload, edit two tabs with same revision (one winner), recover without overwriting, replay same log with same ID, verify exact text. B/steward/admin: no A data or direct writes; missing and foreign indistinguishable. Switch/logout during fetch and mutation: no A content on B screen, no replay as B; recover uncertain mutation under original account only. Link eligible accepted mission before evidence; self-review denied; independent review twice yields exactly one verified contribution and exact canonical XP. Archive preserves attribution. Re-login and deletion exercise existing lifecycle. Future shared ACL tests: revoke before acceptance and between read/write; stale invite, wrong recipient, expiry, duplicate acceptance, demotion during edit, stale cached access, file/download revocation, graph cross-owner edge and creator ownership. Until owner approval these are tests to implement, not passing features. Future export/deletion tests cover consistent manifest, account scope, expired downloads and cleanup with approved retention. No hosted migration, finance, rewards, voice, multiplayer, or public activation.

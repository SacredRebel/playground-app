# Launch checklist — not complete
- [ ] Phase 1 green including lint, browser, local Supabase and Vercel preview.
- [ ] Phase 2 authenticated account, two-user RLS, avatar persistence, deletion/revocation, final privacy/terms.
- [ ] Phase 3 editor/versioned catalog, five steward-approved pilots, all other drafts clearly marked; accessible screenshots.
- [ ] Phase 4 private upload/review/appeals/replay tests.
- [ ] Phase 5 XP concurrency, badges, opt-in leaderboard suppression.
- [ ] Phase 6 verified community provenance and mobile performance.
- [ ] Phase 7 dedicated domain, public endpoint, embed and approved shared login; Lemuria PR reviewed by owner with inventory checks.
- [ ] Phase 8 devnet end-to-end receipts, legal/founder approvals before any real money.
- [ ] Phase 9 local Holochain contract parity and optional proof-linked NodeID.
- [ ] Phase 10 monitoring, backups, PWA, accessibility, security review, final launch gate.
Owner steps: Vercel commit author authorization, dedicated Supabase and environment config, domain, approved terms/legal, designated founder signer, owner merge of Lemuria website PR.
## December 1 PST / December 2 UTC checkpoint
Main b3a9b790 contains tested backend readiness; integration PR #24 head 7b52b94 passed exact application and disposable database gates (46797760459, 46797760505). Website PR32 head 83ea771 passed both exact workflows (46794505463, 46794505505). This staged branch restores phase 8 devnet QA, phase 9 local contract and phase 10 public health/readiness/help from archived commits, preserving newer journey and committed migrations. New combined CI is mandatory. No deploy or phase merge until hosted acceptance and owner review. Project ref prxxjicrzhfosqggqtup access denied. Vercel team authorization unresolved; no new project needed. PWA asset delivery and worker registration withheld to preserve unchanged Vercel configuration. Real device, actual conductor, authorized devnet signer/mint, privacy/terms, restoration/security and real geographic integration remain outstanding.

## Latest exact-head result
Staged head 54aa5f4 passed frontend 46800953233, isolated database 46800953107 and Rust reference 46800953136. New beta manifest and health hardening need exact-head checks; not deployment authorization. Private beta draft runbook is in docs/launch/PRIVATE-BETA-RUNBOOK.md. No new project or domain choice.

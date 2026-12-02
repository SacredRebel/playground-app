# Playground operations — preview
1. Keep main protected until every preceding PR passes. Stacked draft branches are implementation work, not live releases.
2. Authorize access to existing dedicated Playground Supabase project; never create a duplicate or use Lemuria sale database. Configure public URL/key only in Vercel, server secrets in Supabase.
3. Apply candidate SQL only to disposable local stack first, in numeric order; generate reviewed migrations, run RLS/advisor tests, never paste into hosted SQL editor untested.
4. Stewards review all 200 draft missions, starting with five pilots; require specific instructions, access, accessibility, capacity, deadline, evidence retention and independent assignment. Private property requires written permission. No invented cultural claims.
5. Incident: pause affected features, revoke compromised credentials, preserve audit records, notify operator, restore last verified build. Do not delete ledgers to resolve retries.
6. Finance stays off for real money. Unknown settlement must be reconciled before retry. No automatic XP conversion.
7. Website changes remain unmerged by this agent; do not touch sale, checkout, treasury or production DB.

## Deployment and health drill
1. Confirm the dedicated Playground project; never link the Lemuria production project. Review all migration and edge function gates on disposable stack first.
2. In Vercel set environment-specific public URL and publishable key; restrict allowed origins; leave QA reward control paused. Configure server-only function secrets in Supabase. No keys in logs or PRs.
3. Configure uptime checks on / and /api/health; latter returns 503 until the anonymous catalog backend is reachable, 200 only for its bounded public read. It does not certify Auth, evidence uploads, database durability, or financial readiness. Alert to owner on repeat failures; use provider dashboard for error rates, not public error messages.
4. Run restore drill only on a new isolated staging project; verify RLS, verified contribution counts and private object metadata against approved backups, then destroy the staging copy after retention approval. Do not restore over production. Record timestamp, backup checksum, recovery time, operator and evidence in release record.
5. Rollback app by Vercel previous deployment; pause reward control, preserve reservations and review history; never replay unknown financial transactions. Escalate privacy/security incidents to designated owner. No monitoring service is enabled by this document.

The manual approved-domain smoke workflow is now included. It uses no secrets and must be run after the domain is live; no scheduled monitoring was enabled. See docs/design/launch-acceptance.md.
## Beta readiness and public health
See docs/launch/PRIVATE-BETA-RUNBOOK.md. Health uses the existing publishable-key header convention, validates privacy-suppressed count shape and rejects URL paths/ports. Still only an anonymous read probe; no deployment, monitoring subscription or hosted test. Backup restore, PWA and independent review remain pending.

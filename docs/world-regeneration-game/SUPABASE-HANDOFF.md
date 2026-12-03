# Supabase mirror — pending permission
Target only the existing dedicated Playground Supabase project prxxjicrzhfosqggqtup. Permission denied during this session. Never write into Lemuria Life or Lemuria Life Testing, create another project, expose service credentials, or make a public bucket.

## Proposed private folder
Private Storage bucket: playground-project-archive (proposed, inspect existing storage inventory before creating).
Object prefix: world-regeneration-game/v1/<approved-commit>/
Mirror this folder's five documents, source manifest, and only explicitly approved non-personal canonical data referenced there. Versioned immutable object keys; no overwrite; check hash, MIME, length and source commit. Store no user face scans, private chats, raw location, secrets, financial information or unlicensed external images. Repository remains canonical.

## Durable structured records
Reuse existing candidate supabase/schema-drafts/world-builder-records.sql, not a parallel table. Review whether existing private schema and privileges are correct. Plan record_key world-regeneration-game, version 1, kind project-plan, content source manifest and archive paths, source_commit approved exact archive commit. Additional asset-manifest/founder-direction entries only after review. Draft is not applied or verified. Do not expose records via browser Data API; operator-only storage and versioned record access. Validate local schema, RLS, privileges, advisor output, anonymous/nonmember denial and authenticated access scope before authorized migration. Use official Supabase migration CLI, no invented timestamps.

## Authorized acceptance
1. Paul resolves existing issue #15; inspect exact project health and storage/table/migration inventory.
2. Use approved disposable local/staging environment to validate storage policies and versioned records, then follow existing hosted acceptance sequence.
3. Upload reviewed archive, verify each object exists in private storage and compare SHA-256 to repository source. Verify anonymous denial, scoped operator access, and no modification to other databases.
4. Record bucket/prefix, object count, hashes and verified source commit in continuity record. Never report mirrored until read-back succeeds.

Status: GitHub archive prepared; hosted Supabase mirror blocked. No SQL applied, bucket created, object uploaded or production environment modified.
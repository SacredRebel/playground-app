# Security gate — not certified
- Verify all RLS and grants as anon, participant A/B, steward A/B, admin; no client role grants, no self-review.
- Test expired/revoked auth, account deletion including retention and stale JWT; authorize all provider functions, rate limit, validate inputs and sanitize logs.
- Review private evidence upload, MIME/size, metadata removal, authorized download, retention and delete. No public chain/DHT payload.
- Validate external URLs, public embed origins, CSP, CORS, redirects and dependencies.
- Devnet only; no wallet keys, custody, unapproved transaction or reward. Budget invariants must be enforced atomically on server.
- Backup/restore drill, monitoring, incident escalation, independent security review, legal approval, accessibility and browser gates required before launch.

## Reward QA and launcher additions
Account wallet proof binds a signed challenge to user, active session, origin, address, two-minute expiry and one use. Service-only QA reservation re-reads verified contribution, wallet and capped offer; defaults paused. No broadcast or finalized receipt path. Restrict service credential access; review signer authorization, rate limits, account deletion/anonymization, retention and actual devnet reconciliation before enabling. Launcher adapter rejects incompatible capability; never accept a browser's claim of trusted signed event or auto-switch backend. No private proof on DHT or chain.

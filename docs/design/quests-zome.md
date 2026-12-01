# Quests zome contract proposal (Holochain 0.6, not installed)
Preserve docs/missions/adapter-contract.v1.ts. Reference UI client is read-only; existing nodes and projects are not quest capability.
## Proposed entries and validation
MissionVersion: stable ID, version, title, steps, criteria, evidence policy, capacity/deadline, XP, status; authorized steward publish; immutable content after publish. Instance: participant AgentPubKey, mission action hash, revision, transition. Review: independently assigned steward, decision, reason reference, prior revision. XPEvent: unique logical instance, canonical verification action, nontransferable integer XP. Private evidence stays outside public DHT; public event contains only minimal consented identifiers and digest where safe. No private proof content or exact location.
## Transport
Map contract calls to explicit signed zome calls through supported conductor client. Negotiate schema version and actual capability at startup; no fallback to simulated progress. Dedupe retry keys, handle partitions and eventual consistency, reconcile conflicting capacity/awards before counting. Global capacity requires a defined authority or reservation protocol; do not assume DHT alone enforces uniqueness.
## NodeID
Opt-in server nonce, account binding, signed challenge with origin/expiry, proof against authoritative agent key, replay prevention, unique link, unlink/revoke. No seed export or compulsory linking.
## Gate
Build Rust zome in owner repo separately (no push from this agent), local conductor with two participants and two stewards, test contract parity, concurrency, offline conflicts, revocation and privacy. Solana settlement is separate; no automatic XP conversion.
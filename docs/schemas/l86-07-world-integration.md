# L86-07: existing sovereign-world interfaces — candidate
No new backend, auth provider, financial model, registry, route or database migration.
This is a review candidate for the existing three plugs; not a hosted release.

## Authority and wire contracts
- Identity: current Playground account via the existing same-project Auth, independent origin sessions; no tokens in links. Optional consented NodeID proof/link is a later adapter, not a second account or proof of decentralization. Reuse Worlds app/src/plugs/playground-auth.ts and platform identity links.
- Avatar/inventory: my_portable_character_card_v1, parsePortableCard, existing consented profile and item catalog. Base look and approved item IDs are not legal ownership/IP transfer. No private GLB or wallet secret crosses worlds.
- Community discovery: existing community-card.v1.json + destination.json (Black Mountain spatial pack). Keep proposal status and source; county assessor 63 parcels / 3380.2 acres vs historical masterplan estimates. Do not use county rings for siting or publish sensitive coordinates.
- Render: existing World Builder and community-owned assets; proposal edits are distinct from surveyed/county records and must not overwrite them. Academy: existing activities / published mission catalog, never automatic financial reward.
- Practice: lemuria_live_v1 shared response contains done[] and caller's keepsakes[]. The adapter in src/lib/playground/lemuria-practice.mjs projects these into a fixed coop-* key under GameSave v1 progress.activities only. Validate save with parseSave and persist via createGameSync (owner, device, write UUID, expected revision). Clear/ignore stale responses on account/session/world change. Same-account independent origin login, not token-passing SSO. Save data is untrusted practice, never evidence.
- Contribution: canonical PlaygroundAdapter, community_missions, accept_mission, submit_evidence, independent assigned steward review, get_progress. Only a separately authorized published mission and reviewed evidence can generate verified XP. No automatic gameplay-to-evidence conversion. Explicitly opt into each physical activity, verify site permission/safety before accepting, no BMR on-site activity authorized. No wallet, token, treasury, land title, financial asset or ownership write; all switches unchanged.
- User control: preserve local-only mode; consent for portable look and device import; private evidence, no raw proof on DHT or public logs; permission revocation and account-scoped caches. Central services remain necessary today.

## Academy / regenerative gameplay mapping
Existing live practice protocol: garden (four cared beds with >=2 contributors); habitat (six restoration steps); water (five water steps); gathering (shared meeting space); explore (cooperative discovery). These are candidate server actions, not verified live gameplay. Keep existing mission library separate.
Additional designs, pending Worlds lane mapping and review (no new activity IDs accepted by the current server):
- Food forest: assess shade, plant compatible layers, care for four beds; existing garden is the initial practice analogue, not a real planting claim.
- Habitat: clear simulated invasive growth, sow approved virtual natives, create shelter and perches.
- Water: mulch, swale, gravel, leak and gauge; simulated water budget only.
- Monitoring: compare baseline/follow-up simulated observations, identify uncertainty; no fabricated sensor readings.
- Community planning: two players place gathering pieces and review tradeoffs; no votes with legal effect.
- Architecture: compare material/placement/energy scenarios through existing Render proposals; no construction approval.
- Renewable energy: balance a simulated load/storage/renewable scenario; not a performance guarantee.

## Acceptance
Run node --test scripts/test-l86-practice-projection.mjs. Run the integrated disposable gate with Node 22 and existing local dependencies:
L86_DISPOSABLE=1 API_URL=http://127.0.0.1:54321 ANON_KEY=... SERVICE_ROLE_KEY=... node --experimental-strip-types scripts/test-local-l86-interoperability.mjs
The disposable stack must already contain the reviewed game save and live protocol migrations; an authorized local fixture operator must open its practice switch separately. The script never changes any switch, publishes missions or contacts hosted infrastructure. Run existing test-local-contribution.mjs with TEST_PROGRESSION=1 on its own fresh fixture for independent contribution/duplicate ledger proof. Run existing resume-browser and live-room acceptance; then repeat in two separate browser contexts across both actual app origins. Require exact-head CI, no skips and Paul approval; don't claim production, two-user browser or decentralized acceptance from a projection test.

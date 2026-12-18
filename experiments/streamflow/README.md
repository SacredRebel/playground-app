# Streamflow devnet experiment — isolated, not production
Base: ff6c6585fad8bdd33b6d7b63750969490e32e3db. Existing app routes, wallet, identity, missions, reward QA and backend untouched. This is an experimental neutral platform module, not a replacement for the existing financial system.
## Run
- From repo root: node --test experiments/streamflow/policy.test.mjs (no dependencies).
- With existing Vite dev server, open /experiments/streamflow/index.html. No production route or nav added.
- For SDK evaluation: cd experiments/streamflow; npm install --ignore-scripts; review generated lockfile and dependencies before approval. Set STREAMFLOW_EXPERIMENT=devnet and PLAYGROUND_EXISTING_TEST_MINT to the owner-confirmed existing devnet test mint. No key material is required.
- node sdk.mjs inspect <public-owner>
- node sdk.mjs prepare-stream <public-sender> <public-recipient> <base-units> vesting (or lock)
- No signing, broadcasting, mint creation, or capital movement. SDK install and calls NOT executed in this session (npm DNS EAI_AGAIN). Versions selected from vendor documentation, not independently resolved. Preview browser not run. No transaction signature exists.
## Existing seams and authorization
Use existing src/lib/playground/devnet.ts, Wallet.tsx, IdentityContext, StewardReview and docs/missions/adapter-contract.v1.ts. VerifiedContributionEvent is a server-authenticated input only, never client input; the fixture preview does not enforce real authorization. In a future adapter, verify current review and mission/offer revision, independent steward, community membership, consent and wallet challenge, approved budget and designated signer. Atomically reserve per community+instance+offer, unique event and signature, bind exact message to approval; reconcile ambiguous submission before retry; release only on proven failure. Preserve XP and reward QA separation. The app must never custody keys; only designated community wallets may sign via reviewed wallet/multisig adapter. No public evidence or identities in distribution metadata.
## Remaining SDK gates
1. Verify dependency/peer compatibility, browser polyfills, license (SDK repository GPL-3.0), exact versions and program IDs/cluster.
2. Verify devnet genesis hash and existing mint/decimals, build transaction with wallet, independently decode instructions, simulate, authorize exact message, sign from dedicated test-only wallet; finalize and check transaction success, expected program/instructions, signer, mint, recipient, amounts and metadata account state. A signature alone does not establish payment.
3. Distributor: use independently verified Merkle root, allocation manifest and proof per claimant. Vendor API requires an API key; request devnet endpoint/credentials or exact local tree encoding. No keys or private contribution data in repo/browser. Verify root/amounts, claims/replay, fee payer, timing, clawback and close permissions.
4. Before any live use, Paul must approve integration, secure server policy and transaction lifecycle, legal review and community treasury controls. RWA remains a separate legal ownership/rights registry; stream is not title, equity or an investor contract. No new tokenomics or mint.
## Questions for Streamflow
- Recommended mutually compatible SDK versions for Vite/React and browser wallet transaction preparation? Exact supported devnet program IDs and mint extensions?
- Supported devnet distributor API and local Merkle implementation/test vectors? Maximum allocations, proof retrieval and privacy, costs and partial claim semantics?
- Can escrow creation and claims use hardware wallet or Squads multisig, with explicit fee payer? Which cancellation, transfer, update, and clawback permissions are immutable?
- How should an integration safely recover from unknown confirmation, duplicate submissions and expired blockhashes? Which event/account fields prove exact finalized settlement?
- License implications of linking the GPL SDK to a neutral modular app; approved distribution pattern?
## Sources
https://github.com/streamflow-finance/js-sdk
https://js-sdk-docs.streamflow.finance/modules/_streamflow_stream.html
https://js-sdk-docs.streamflow.finance/modules/_streamflow_distributor.html

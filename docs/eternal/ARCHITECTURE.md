# How a contribution receipt works

```
member ── evidence ──> Playground ── review ──> steward (never the same person)
                           │ verified_contributions
member ── "Record" ──> contribution-receipt function
                           │ fingerprint = SHA-256(network, wallet, mission, version, XP, evidence hash, time, random salt)
                           │ memo = fingerprint + Playground's Ed25519 signature
member's wallet signs one Memo instruction ──> Solana
                           │
contribution-receipt function reads the finalized transaction itself ──> receipt is final
anyone: proof file + Solana RPC ──> verify-contribution-receipt.mjs
```

## Choices

- **Not a token.** No mint, amount, transfer or custody. The repository allows devnet tests only until there is legal approval, and XP must never convert.
- **The existing Memo program, no program of our own.** Nothing to audit or upgrade. The cost: other programs cannot read receipts on chain. If a partner needs that, move to an attestation program.
- **Member pays and signs.** The receipt belongs to their wallet. The cost: they need a little SOL. Sponsored fees would remove that step.
- **The app sends the transaction itself,** with a devnet blockhash, so a wallet set to mainnet cannot spend anything real.

## What each attack meets

| Attempt | Result |
|---|---|
| Client says "it is on chain" | Ignored. The server reads the finalized transaction |
| Someone else's transaction, or a copied memo | Refused: the linked wallet must be the payer and signer |
| One transaction for two contributions | Refused: each fingerprint is unique, and so is each signature |
| Another member's contribution | Refused by row security |
| Changed XP or mission in a proof file | Fingerprint does not match |
| A memo nobody at Playground issued | Issuer signature fails |
| RPC pointing at another network | Genesis hash does not match |
| Tab closed after signing | "Check the chain again" finds it in the wallet's history |

## Privacy

On chain: wallet address, time, sealed code. Never the name, mission or evidence. The random salt stops anyone guessing the contents. It is permanent, so the member must agree first. Deleting the account deletes our copy, not the chain's.

## Known limits

- The issuer key is one server secret. If it leaks, someone could sign false receipts until it is replaced. Verifiers must be told the new address.
- A steward's review is a person's judgment. The chain proves it was recorded, not that it was right.
- No request limit on the function yet beyond each member's own contributions.
- Not independently audited.

Files: `supabase/migrations/20261222190000_contribution_receipts.sql`, `supabase/functions/contribution-receipt/`, `supabase/functions/_shared/contribution-receipt.mjs`, `src/lib/playground/solana-wallet.ts`, `src/lib/playground/receipts.ts`, `src/components/wallet/ContributionReceipts.tsx`.

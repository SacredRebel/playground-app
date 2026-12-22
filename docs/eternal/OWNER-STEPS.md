# Steps only the owners can take

## Mark: first public devnet receipt

Devnet's automatic faucet is closed, so a person has to ask for test SOL. It is free and has no value.

1. On your computer, in this repository: `node scripts/new-devnet-test-key.mjs`
2. Paste the **address** into [faucet.solana.com](https://faucet.solana.com) (choose devnet).
3. GitHub → playground-app → Settings → Secrets and variables → Actions:
   - secret `ETERNAL_DEVNET_KEY` = the key from step 1 (never share it, never send it real funds)
   - variable `ETERNAL_DEVNET` = `on`
4. Re-run the `Eternal receipts` workflow. It films the journey on public devnet and saves the transaction.

## Paul: review and release

1. Review `eternal/sprint`. It contains `platform/L65-candidate`, so merging it also merges that branch's unapplied multiplayer migration. Merge L65 first, or say if you want this rebuilt on `main`.
2. **Defect on the live site:** the hosted project has no `wallet-proof` function (only `evidence-photo`, checked 22 December). A signed-in member cannot link a wallet today. Receipts depend on it.
3. If approved, on the hosted project: apply `20261222190000_contribution_receipts`, deploy `wallet-proof` and `contribution-receipt`, and set
   - `PLAYGROUND_ALLOWED_ORIGINS` = `https://playground-app-main.vercel.app`
   - `PLAYGROUND_RECEIPT_ISSUER_PKCS8` = a new Ed25519 key. Publish its address. Without this value receipts stay off.
4. Judges need accounts and at least one published mission. Every mission is still a draft until a steward approves it.

To turn receipts off: remove the issuer key. Nothing else changes.

## Founders: the application

- Confirm no venture capital was raised, and describe LEMU accurately.
- Team background, and who built what.
- A pitch video in your own words. The film here is the technical demo, not the pitch.
- Lemuria Life is private and no repository has a licence file. Decide what judges may see and reuse.

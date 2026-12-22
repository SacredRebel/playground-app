# Playground OS – Lemuria Life · Colosseum Eternal

**Community work, checked by a person, provable on Solana.**

People do useful local work (soil, water, repair, teaching) and have nothing to show for it that others can trust. In Playground a member takes a mission, submits private evidence, and a different person reviews it. New in this sprint: the member can record that result on Solana from their own wallet, and anyone can check it without asking us.

## See it

- **Film (under two minutes) and screenshots:** the [`eternal/evidence`](https://github.com/SacredRebel/playground-app/tree/eternal/evidence/runs) branch, newest folder.
- **The public apps** (no receipts there until the owner steps are done): [Playground](https://playground-app-main.vercel.app) · [Lemuria Worlds](https://lemuria-worlds.vercel.app)
- **Run every test yourself:** fork this repository, push to a branch named `eternal/sprint`, and the `Eternal receipts` workflow starts a real Solana validator, a throwaway database and the app, runs the acceptance tests and records the film. It needs no secret.

## Check a receipt without us

You need Node 22, the member's proof file and any Solana RPC. No install, account or server of ours.

```
node scripts/verify-contribution-receipt.mjs proof.json --issuer <Playground issuer address> [--rpc <url>]
```

It recomputes the fingerprint, checks the issuer's signature, reads the network's genesis hash, and reads the finalized transaction. Change any detail in the file and it fails.

## What is on and what is not

| | State |
|---|---|
| Receipt flow in the app, server check, public verifier | Working and tested on a real local Solana validator |
| Public Solana devnet transaction | **Not done yet.** Needs test SOL a person must request ([owner steps](OWNER-STEPS.md)) |
| Phantom, Solflare or Backpack on a real device | **Not tested.** The tests use a test wallet behind the same Wallet Standard interface |
| Live site | **Not deployed.** Waits for Paul's review |
| Tokens, payments, mainnet | Not used by this product. XP never becomes a token. A LEMU mint made before the sprint exists on mainnet; see [baseline](BASELINE.md) |
| Users and revenue | None claimed |

More: [what existed before the sprint](BASELINE.md) · [how it works](ARCHITECTURE.md) · [evidence for each mission](EVIDENCE.md)

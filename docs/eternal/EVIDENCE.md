# Evidence ledger

"Done" means a check anyone can repeat. Runs are linked to the commit they tested. Status on 22 December 2026, day 1.

| # | Mission | Status | Evidence, or what is missing |
|---|---|---|---|
| 1 | Pre-sprint baseline | Done | [BASELINE.md](BASELINE.md) |
| 2 | Eligibility and existing code | Researched | Founders must confirm no venture capital, team roles, and that a non-hackathon project may continue |
| 3 | Sprint branch and ledger | Done | `eternal/sprint`, `eternal/evidence`, this file |
| 4 | Wallet and account authentication | Built, not live | Any Wallet Standard wallet, linked by signature. Missing: real Phantom or Solflare on a device; `wallet-proof` is not on the hosted project |
| 5 | Contribution and reward workflow | Built, not live | Mission → evidence → steward → XP → on-chain receipt. The reward is XP and a receipt, never a token |
| 6 | Independent on-chain verification | Done on a real local validator | **Public devnet: none yet.** Needs test SOL ([owner steps](OWNER-STEPS.md)) |
| 7 | Playground, Life and Worlds together | Not started here | They are linked today (Worlds opens Playground missions). No new integration in this branch: Worlds bans reward code, and Life is Paul's |
| 8 | Multiplayer, accounts, environments | Other lanes, in progress | Worlds `L65-candidate` `44d7cca8`: `ci` and `live` green. Worlds `main` `75f39a3c`: **red**; issue #33 has the cause and fix. No two people have played together yet |
| 9 | Security, browser, performance, end to end | Partly | Security and end-to-end cover receipts only. Performance, real devices and an outside review are not done |
| 10 | Judging environment | Not live | Anyone can run it from a fork. A hosted one needs Paul's release and test accounts |
| 11 | Demo, screenshots, weekly videos | First cut | Film and screenshots on `eternal/evidence`. A pitch draft is in the L65-11 review on issue #33. The pitch and three weekly videos need the founders |
| 12 | Final submission pack | Draft | These five documents. Final version in the week of 12 January |

## Runs

| Commit | Workflow | Result |
|---|---|---|
| `171d9471` | [Eternal receipts](https://github.com/SacredRebel/playground-app/actions/runs/51143916746), with the current film. Phase gate and Isolated Supabase also passed | Pass |
| `e82dbbc1` | [Eternal receipts](https://github.com/SacredRebel/playground-app/actions/runs/51141792133): 14 acceptance groups on Agave 4.4.2, and the film | Pass |
| `e82dbbc1` | [Phase gate](https://github.com/SacredRebel/playground-app/actions/runs/51141792314): lint, types, all unit tests, build, browser | Pass |
| `e82dbbc1` | [Isolated Supabase](https://github.com/SacredRebel/playground-app/actions/runs/51141792377): fresh and upgrade databases, participant and steward journey | Pass |
| `76f18073` | [Eternal receipts](https://github.com/SacredRebel/playground-app/actions/runs/51140052321) | Pass |
| earlier | [51137347187](https://github.com/SacredRebel/playground-app/actions/runs/51137347187), [51138337078](https://github.com/SacredRebel/playground-app/actions/runs/51138337078) | Fail: test setup (validator address, closed devnet faucet, missing mission drafts) |

Later runs are in the `eternal/evidence` branch, one folder each.

## Metrics

Real users, revenue, public transactions from this sprint: **none to report.** The November devnet mock payment is earlier work. Test accounts and local transactions are never counted.

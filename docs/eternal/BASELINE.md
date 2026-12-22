# Baseline and eligibility

Sprint start: 22 December 2026, 18:09 UTC (1:09 PM EST), four weeks before the deadline of 19 January 2027, 1:09 PM EST.

## Exact state at the start

Taken from GitHub's push log, not only commit dates.

| Repository | `main` at the start | Note |
|---|---|---|
| playground-app | `19ce209453eda33e903c1980f212712665406753` | |
| lemuria-worlds | `6c19c8259d23c8c20f7db336e42b73fcf45b82b5` | Three later commits, up to `03bcaef29bf4a4ad7db41d21cbc1c3d06a546385`, were written and on branches before the start. They reached `main` at 18:12 UTC. **They do not count as sprint work.** |
| lemuria-life (private) | `4885b497c7ac35dea38eed3568c1604205a90c2f` | |
| black-mountain-spatial | `3ae292317b18681e9eeaf6b4284fb424d649578b` | |
| Tools-skills | `7a2e67c4fc532f83cd3f89aa89e7c44d6bc2a0f6` | |

The sprint branch `eternal/sprint` starts from `f28056f5212f987f18817437071eaa7f94c719f6` (`platform/L65-candidate`, pushed 16:26 UTC, not merged). To see only sprint work:

```
git diff f28056f5212f987f18817437071eaa7f94c719f6...eternal/sprint
```

These commits are all in branch history, so no tags were needed (tag pushes were refused in this session).

## Before and during

| Already existed | New in the sprint |
|---|---|
| Accounts, profiles, communities | |
| 200 draft missions, private evidence, steward review, XP | |
| Phantom ownership signature and account link | Any Wallet Standard Solana wallet |
| Read-only devnet balances | |
| Token reward schema, switched off and never used on chain | Untouched, still off |
| | On-chain contribution receipts: database, server function, member screen |
| | Server check against finalized chain records, with recovery of lost signatures |
| | Public verifier and proof file |
| | Validator-based acceptance tests and the filmed journey |
| A mainnet LEMU mint (1 billion units, mint authority still active) and one mock-payment test on devnet in November, as recorded in the L65-11 review on issue #33. Not re-checked here | Not used, not touched |
| Lemuria Worlds, Living Earth, multiplayer (built, not switched on), the Lemuria Life website | Nothing from this branch |

## Eligibility

Read on 22 December 2026 from Colosseum's [Eternal](https://colosseum.com/eternal) and [Accelerator](https://colosseum.com/accelerator) pages.

| Rule | Position |
|---|---|
| Existing projects may continue; new progress in the four weeks is what counts | Met by the split above. The page says this about past hackathon projects. Ours was not one, so ask Colosseum to confirm |
| The repository shows significant sprint work and a meaningful on-chain integration | Started. More than this first piece is needed |
| The team did the work, not a third party | **Founders to state** who did what, including the use of AI agents |
| Eternal Award ($25,000): no venture capital raised for this startup | **Founders to confirm.** Disclose LEMU too: the mainnet mint, any presale plans and any money taken |
| Accelerator ($250,000 investment): Solana integration, an interview, time in San Francisco | It is an investment (SAFE plus token warrant, or STAMP), not a prize. Colosseum says about 0.7% of submissions get in |
| Weekly one-minute videos | Recommended, not required. Windows are the last 48 hours of weeks 1 to 3 |
| Final submission | Name, description, team background, GitHub repository, pitch video, technical demo |

Video windows (EST, each opens and closes at 1:09 PM): **27–29 December, 3–5 January, 10–12 January.** Final: 12–19 January.

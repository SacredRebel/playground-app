# V17 evolution — owner integration and acceptance
Baseline: Playground main 2be276bf09b38602d348dc94b16b3f69a64db31c. The existing verified_contributions row is the XP ledger; get_progress is authoritative. No migration, award, new reward, publication, financial or hosted write.

| Class | Authority | Persistence | Visibility |
|---|---|---|---|
| Virtual gameplay | Community world activity rules | Existing world-owned account/guest browser storage; no account sync implied | Within world, no verified XP |
| Private personal development | User self-report | Existing B-06 device store, explicit account save only where sync enabled | Owner only; no leaderboard or XP |
| Verified contribution | Existing independent review and unique ledger | Canonical server records, pinned mission/review versions | Own account, existing opt-in cohort policies only |

The six paths are discovery/navigation labels over existing routes and verified category counts, not new mission definitions or XP awards. Category counts are distinct mission IDs per category, not totals of instances. No artificial spiritual rank or environmental measurements. Existing rank thresholds are contribution milestones. No financial participation required.

This candidate hardens the existing read hook (exact session, latest request, malformed response rejection) and replaces the existing dashboard EvolutionPanel, which the MemberDashboard already uses. Progress and phone are owned by the active navigation candidate #112: preserve its head, no competing edits. Paul should wire the existing EvolutionPaths component into Progress with authenticated data only, explicitly label contribution XP in phone Today, and add /progress and /worlds links using its existing Go component. Do not read Worlds local storage across origins or send a gameplay proof to the verified ledger. Worlds JourneyPanel already distinguishes simulated practice from verified XP; no new cross-origin protocol approved. No real gameplay progress count in Playground until the Worlds owner approves a versioned, account-bound, nonfinancial read contract.

Acceptance required: exact-head phase gate, disposable fresh/upgrade gate, desktop and 390px screenshots, actual two-account switch/logout/relogin, concurrent focus refresh, rejected/malformed response, reload, independent review replay and exactly-once ledger, revision, withdrawal of leaderboard consent, private device practice and account sync. Verify no changes to ledger, missions, rewards, identity architecture or deployment configuration. Do not merge until Paul reconciles #112 and reviews evidence. No test or screenshot claims until executed.

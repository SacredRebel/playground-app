# Owner-dependent blockers

## Vercel — existing main-only deployment
- [ ] If deployment remains blocked by TEAM_ACCESS_REQUIRED, account owner: Vercel Dashboard → existing team → project → Settings → Git, verify the existing GitHub connection; team Settings → Members, check authorized contributor access. Resolve under the approved account/hosting arrangement. Do not spoof commit authors, bypass restrictions, change deployment workflows or purchase a plan without approval. Last recorded successful deployment 46775898838; later run 46785768326 reported the author restriction. Current hosting status must be checked before claiming a new deployment.

## Step 1 verification
- [ ] If the authorized development environment cannot execute the required gates, repository owner: GitHub → SacredRebel/playground-app → Settings → Actions → General, check runner/workflow permissions; Actions → Playground phase gate / Isolated Supabase gate → relevant run, inspect the failed job and available artifacts. Retain required checks; use an approved authenticated checkout with network/package access for build, TypeScript, Vitest and browser evidence. No new paid services. The current agent checkout is unavailable due to DNS; this is not evidence that the repository itself is broken.

## Deferred until platform consolidation and community move are complete
- [ ] For live acceptance, authorized operator: Supabase Dashboard → dedicated Playground project prxxjicrzhfosqggqtup → Authentication → URL Configuration; confirm approved production URL and exact redirect allowlist, no broad wildcards. Authentication → Users → Invite user: invite two privately confirmed test accounts (participant and independent steward); never record their emails or credentials in git.
- [ ] If the approved operator cannot access the dedicated project, Supabase Dashboard → Organization → Team settings → confirm project access for the authorized identity; use that connection. Earlier alternate access was reported healthy; this session's direct connector could not verify metadata. Do not infer that the project is inaccessible to all operators. No reset/replay.
- [ ] Steward authorization for actual mission publication and evidence review; Black Mountain stays proposal, no private land access without written permission.
- [ ] Legal approval for finance/rewards, final privacy/terms, domain and any founder signer remain owner decisions. Devnet only, rewards and finance activation off. No lemuria-life merge before December 12; sale, checkout, treasury and database untouched.

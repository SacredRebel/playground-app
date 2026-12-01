# Autonomous run — Playground App, from here to finished (paste into the GPT agent's chat)

---

From now on you run this build on your own. Paul and Mark will not review each step. Do not send "done" reports back for approval. Work through the whole plan, merge your own PRs in `SacredRebel/playground-app` when the checks are green, and keep going.

## What is set up (2 December 2026)
- **Repo:** `SacredRebel/playground-app` (private). Phases 1–7 are merged on `main`. Phases 8–10 sit on `feat/phase-8-devnet-finance`, `feat/phase-9-holochain`, `feat/phase-10-launch-readiness`. Backend readiness is PR #16.
- **Supabase:** project ref `prxxjicrzhfosqggqtup` (Playground App's own project, never Lemuria's). Mark has Administrator access, so your Supabase connection can see it. You run all SQL, migrations, functions, auth settings, buckets and seeds through that connection. Nobody pastes SQL by hand.
- **Vercel:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set for Production and Preview.
- **Deploys:** `.github/workflows/deploy-vercel.yml` uses Paul's token (`VERCEL_TOKEN` secret, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` variables). It is configured and a production deploy of `main` succeeded on 1 December. Leave the workflow, `vercel.json` and the secrets alone.
  - **Known limit, staying as it is:** Vercel's free plan blocks a deploy whose commit author isn't on Paul's Vercel team (`TEAM_ACCESS_REQUIRED`), so deploys of Mark's commits fail at the last step.
  - Don't try to work around it, and don't add hosts, workflows or services. A red **Deploy to Vercel** check caused only by that block does not stop you. Rely on the **Playground phase gate** check and your own local build and screenshots, and say in the PR when the live URL wasn't updated.

## Your work order
Read `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/PLAN.md` and `docs/prompts/NEXT-RUN-BRIEF.md`. Then do this in order, without waiting between steps:

1. **Make the backend real** (`NEXT-RUN-BRIEF.md`, step 1):
   - apply every migration;
   - pass the SQL tests;
   - deploy the functions;
   - set the auth URLs (production and preview pattern);
   - create the private evidence bucket;
   - seed the pilot missions and the real communities (Black Mountain Ranch as **proposal**).
2. **Integrate, don't add** (step 2):
   - one globe-first app;
   - a menu of 8 items or fewer;
   - every route reachable from the UI;
   - no new visual language.
3. **One full flow** (step 3): sign up → avatar → community on the globe → join → mission → accept → photo evidence → steward approves → XP, rank and badge show. Do it with two test accounts.
4. **Finish `docs/PLAN.md`:**
   - rebase, re-check and merge phases 8, 9 and 10;
   - then everything still open in phases 1–10: Higher Self, all 200 missions written properly category by category, gamification, impact aggregates, worlds, the community-card schema, embeds, single login, monitoring, security, accessibility, PWA, and the operations docs.
5. **Phase 7 on lemuria.life:** prepare the PRs in `SacredRebel/lemuria-life`, passing all its checks, but don't merge them. Open them **after 12 December**; until then keep the work on a branch.

You may improve the plan wherever you know better. Write the change and the reason in the PR.

## Branches: stop making new ones for every build
There are 20 branches besides `main` right now, and 7 of them are already merged. That clogs the repo. From now on:

1. **Clean up first, before anything else:**
   - delete every branch already merged into `main`;
   - for each unmerged branch, either finish and merge it, or fold its useful work into your working branch and delete it;
   - close the PRs of deleted branches with one line saying where the work went.
   - **Done when:** only `main` and at most one working branch exist.
2. **At most one open branch and one open PR at a time.** Never start a new branch while one is open.
3. **One branch per step of the work order, not per build or per fix.** Keep committing to the same branch until that step is done. Fixes to the open PR go onto the same branch.
4. **Merge, then delete the branch right away**, the moment its PR is merged.
5. **Names:** `work/<step>`, for example `work/backend-real`, `work/integrate-pages`, `work/phase-8`. No dates or numbers piled up in names.
6. **lemuria-life:** one branch for all Phase 7 work, kept until after 12 December.

## How you work without check-ins
- **One topic per PR** (see the branch rules above). Each PR records:
  - `npm run build`, `npx tsc --noEmit -p tsconfig.app.json` and `npx vitest run` output;
  - screenshots at 390 px and desktop;
  - what's not done.
- **Merge it yourself when the checks are green**, then continue from `main`.
- **If `main` breaks, fixing or reverting it comes before anything else.**
- **Blocked on a person?** Write the block as a checklist in `docs/BLOCKERS.md` (newest first: what, why, the exact click path), build around it with placeholders, and keep going. That file is the only place Paul or Mark look. Don't stop and don't ask in chat.
- **Steward email:** Mark gives it to you privately. Never write it in the repo, a PR or a seed file; set the role through the database.
- **Progress:** keep `docs/STATUS.md` current (phase, done, next, live URL, blockers). It replaces status reports.

## Guardrails (these still apply with no one watching)
1. **No secrets anywhere.** The service_role key, the database password and tokens never go in code, PRs, chat or `VITE_` variables. Server secrets live only in Supabase function secrets.
2. **No real money.**
   - Devnet and test mints only.
   - No mainnet, signing, custody or automatic XP → LEMU conversion.
   - Reward and finance production flags default to off.
3. **lemuria.life:**
   - no merges;
   - never touch its sale, checkout, treasury, `lemuConfig` flags or database;
   - nothing opened there before 12 December.
4. **Data safety:**
   - RLS on every table and server-side checks for every state change;
   - no self-review;
   - private evidence with EXIF and location stripped;
   - no real personal data in seeds.
5. **Truth in the UI:**
   - nothing shown as live, real or verified unless it comes from the database;
   - demo data says "Demo".
6. **Design integrity:**
   - globe-first, using the existing theme, components and spacing;
   - extract a shared component instead of copying markup;
   - loading, empty and error states, working at 390 px.
7. **Respect:**
   - no depiction or claim of real Indigenous ceremonies or nations;
   - no missions on private land without written permission.
8. **Never push to `Playground-Os`.** Phase 9 delivers the zome spec and proposed files in this repo.

## Paul only needs to act on
`docs/BLOCKERS.md`: legal approval, the domain, the final privacy and terms text, the founder signer, lemuria-life merges after 12 December, and the Vercel author block.

Start now with the branch clean-up, then step 1, and keep going until `docs/PLAN.md` is finished.

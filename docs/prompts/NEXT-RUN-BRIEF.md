# Next run — Playground App (paste into the GPT agent's chat)

---

You've built phases 1–7 fast. The next run is about making it **one real, working, beautiful app**, not more pages. Work in `SacredRebel/playground-app`.

## State right now
- Supabase is connected. The new `playground-app` project's `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are in Vercel (Production and Preview).
- Deploys run through `.github/workflows/deploy-vercel.yml` with Paul's token: `main` goes to production, PRs get previews. Do not change that workflow or `git.deploymentEnabled` in `vercel.json`.
- **The problem:** the new features were added as separate pages bolted onto the app. They don't feel like part of it, and none of the backend has run against a real database yet.

## Order of work (do it in this order; don't skip ahead)

### 1. Make the backend real (Supabase)
- Using your Supabase connection, apply every file in `supabase/migrations/` in order to the `playground-app` project. Fix migrations until all apply cleanly on a fresh project.
- Run `supabase/tests/` against it and fix failures.
- Deploy every function in `supabase/functions/`.
- Set Authentication → Site URL and Redirect URLs to the production Vercel URL, plus the preview pattern.
- Create the private storage bucket(s) the evidence flow needs.
- Seed: the published pilot missions, real Lemuria communities (Black Mountain Ranch as **proposal**), and one steward account for Paul (ask for his email).
- **Done when:** a fresh sign-up on the live URL creates a profile row, and every page that reads data works with no console errors.

### 2. Integrate, don't add. Design integrity is a hard rule.
The app's identity is the **globe-first, cosmic Playground look**: the globe home, the `MenuDrawer`, `UniversalHeader`, the existing theme, Tailwind tokens, shadcn components, typography and spacing. Everything new must look and behave like it was always there.
- **Audit every page you added.** For each one: merge it into an existing surface (a globe panel, a node or community detail, a tab inside Projects or Worlds, the profile), or make it a real section of the menu with a clear place in the flow. Nothing stays as a standalone page that's only reachable by typing its URL.
- **Target structure** (adjust only with a reason in the PR):
  - **Globe:** communities and missions on the globe. Tapping a community opens its panel (about, join, its missions).
  - **Me:** profile, avatar, Higher Self progress, my missions, badges.
  - **Missions:** catalog and detail, accept, submit evidence.
  - **Worlds and Projects:** keep as they are.
  - **Wallet:** devnet, read-only.
  - **Steward:** role-gated, not in the menu for others.
  - **Settings.**
- **No new visual language.** No new color palettes, fonts or component libraries. Reuse the components that exist, and extract a shared component instead of copying markup.
- **Every screen needs:** loading, empty and error states; works at 390 px with no horizontal scroll; keyboard focus visible; demo data labelled "Demo".
- Remove dead routes and duplicate pages once merged, and keep redirects for any URL that was already shared.
- **Done when:** the menu has 8 items or fewer, every route is reachable from the UI, and screenshots at 390 px and desktop show one consistent app.

### 3. One flow, start to finish, on the live URL
Sign up → create avatar → find a community on the globe → join it → open one of its missions → accept → upload photo evidence → the steward approves → XP, rank and badge update → it shows on the profile and in the community.
- **Done when:** you post a screen recording or a screenshot series of the whole flow on production, done with two real test accounts (participant and steward).

### 4. Then continue `docs/PLAN.md`
Merge phase 8 (devnet wallet), 9 and 10 only after steps 1–3 hold, rebased and re-checked. After that, go as far as you want.

## Guardrails (non-negotiable)
1. **Branch → PR → checks green → merge** in playground-app. Each PR includes:
   - `npm run build`, `npx tsc --noEmit -p tsconfig.app.json` and `npx vitest run` output;
   - screenshots at 390 px and desktop;
   - what's not done.
   One topic per PR.
2. **Never break production.** If `main` breaks, fix it or revert first, before anything else.
3. **Secrets:** never put the service_role key, the database password or any token in code, PRs, chat or `VITE_` variables. Server secrets go only in Supabase function secrets.
4. **Data safety:** RLS on every table, server-side checks for every state change, no self-review, private evidence, no real personal data in seeds.
5. **No real money:** devnet and test mints only. No mainnet, no signing, no custody, no automatic XP → LEMU conversion.
6. **lemuria.life is off-limits until after the 12 December sale:** no merges there, and never touch its sale, checkout, treasury or database.
7. **Truth in the UI:** nothing presented as live, real or verified unless it comes from the database.
8. **Respect:** no depiction or claim of real Indigenous ceremonies or nations; no missions on private land without written permission.
9. **Ask, don't guess, for anything that needs Paul:** his email for the steward role, legal questions, money, domains. Put it as a checklist in the PR and keep working around it.

## Report after each session (short)
- the step you're on: done, not done;
- the live URL tested;
- check results;
- anything Paul must do.

Start with step 1 now.

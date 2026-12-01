# Deploys

- Vercel builds `main` for production and every branch for previews.
- **Known block:** the Vercel project is on the Hobby plan and this repo is private, so Vercel blocks deploys of commits whose Git author is not a member of Paul's Vercel account ("Deployment Blocked"). Mark's and his agent's commits hit this.
- **Chosen fix (2026-12-01): option 2.** `.github/workflows/deploy-vercel.yml` deploys `main` to production and every PR to a preview with Paul's token. Vercel's own Git deploys are switched off in `vercel.json` (`git.deploymentEnabled: false`), so there are no blocked duplicates.
- **Fixes considered:**
  1. Vercel Pro, and add Mark as a member (cleanest).
  2. A GitHub Actions workflow that deploys with Paul's `VERCEL_TOKEN` (repo secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`), like lemuria-life does.
  3. A commit by Paul with a real file change (an empty commit is skipped by `ignoreCommand`).
- **Env vars** (Config type, Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Never put the service_role key in a `VITE_` variable.

## One-time setup for the deploy workflow (Paul)
1. vercel.com → avatar → **Account Settings** → **Tokens** → **Create** (name `playground-app-github`, scope: your account, no expiry or 1 year) → copy the token.
2. Vercel → the Playground project → **Settings** → **General**: copy the **Project ID**. The **Team/Org ID** is under your account or team **Settings** → **General** (`team_…`).
3. GitHub → `SacredRebel/playground-app` → **Settings** → **Secrets and variables** → **Actions**:
   - **Secrets** tab → New repository secret: `VERCEL_TOKEN` = the token.
   - **Variables** tab → New repository variable: `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
4. GitHub → **Actions** → **Deploy to Vercel** → **Run workflow** to deploy now.

# Deploys

- Vercel builds `main` for production and every branch for previews.
- **Known block:** the Vercel project is on the Hobby plan and this repo is private, so Vercel blocks deploys of commits whose Git author is not a member of Paul's Vercel account ("Deployment Blocked"). Mark's and his agent's commits hit this.
- **Fixes, pick one:**
  1. Vercel Pro, and add Mark as a member (cleanest).
  2. A GitHub Actions workflow that deploys with Paul's `VERCEL_TOKEN` (repo secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`), like lemuria-life does.
  3. A commit by Paul with a real file change (an empty commit is skipped by `ignoreCommand`).
- **Env vars** (Config type, Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Never put the service_role key in a `VITE_` variable.

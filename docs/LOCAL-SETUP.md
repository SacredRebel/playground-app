# Local setup (Playground only)
1. Clone this repository, checkout the phase branch, run npm ci.
2. Install Supabase CLI and Docker following official docs. Run supabase --version and supabase start --help, then supabase start in this repo. Use supabase status for the local public URL/key only.
3. Copy .env.example to .env.local; configure the local public URL and anon/publishable key, or leave both empty for preview. Set VITE_APP_ENV=development. No server credentials in VITE_ variables.
4. Run npm run dev, npm run typecheck, npm run lint, npm test, npm run build. Test the globe, Settings and demo finance routes at 390px and desktop.
5. Do not link to any existing Lemuria or legacy Lovable database. No migrations are deployed in Phase 1.

## Account owner checklist (not required for preview)
- In https://supabase.com/dashboard create a separate Playground project. Use its Connect panel to obtain only the public project URL and publishable/anon key.
- In https://vercel.com/dashboard open the Playground project > Settings > Environment Variables and set the two public values for the correct environment; preview should use a dedicated staging project. Do not reuse Lemuria production keys.
- Keep real-money operations off. Configure server secrets separately in Supabase function secrets only after the corresponding authenticated server endpoints are ready.
- Revoke previously entered GitHub PAT / OpenAI / OpenRouter credentials at the issuing provider if used with the prototype.

# Phase 1 foundation audit — 2026-12-01
Source: seeded main 7106879a443ba5e89db989150661261808b3c803. Static source review, not a runtime certification.

| Surface | Current state and disposition |
| --- | --- |
| Home / globe | React Three Fiber globe, bundled demo nodes via useNodes. No canonical live network. Preserve existing rendering; verify in browser. |
| Avatar | Browser-local AvatarContext, DiceBear external SVG generation. Hive, ModelsLab, Replicate and ReadyPlayerMe functions parked; provider secrets server-only when enabled. |
| Worlds | Curated external links; not proof of ownership or live community operation. |
| Projects | Canvas editor and v1 GitHub Contents API to playground-cosmos-view/main. Disable legacy direct reads/writes and PAT entry; migrate to authenticated app-owned storage, without touching old data. |
| Create, Tools, Zomes | UI catalogs and entry points; verify actual capabilities before calling them installed/working. |
| Settings | Local settings, theme, avatar and export; legacy credential entry removed. Existing user credentials can be cleared and should be rotated at their providers. |
| Wallet / Invest | Simulated balances, assets and prices; pages remain demo and no real settlement. Phase 8 owns devnet and reward work. |
| NodeDetail / NotFound / Index | Detail and fallback components; NodeDetail imported but no active explicit route in App; Index is legacy candidate, do not delete without reference audit. |
| Voice | GlobalVoiceAgent, VoiceAgent, VoiceBotButton, ChatContext and recording hook use browser media and provider services. OpenRouter chat and OpenAI transcription previously used browser keys; now credentials unavailable until authenticated server functions exist. |
| Header / navigation | UniversalHeader, PageHeader, MenuDrawer; fix invalid Settings prop. |
| Globe components | Globe3D, GlobeObject, GlobeGrid, NodeMarker, NodePortal, Decorations; keep intact, test WebGL and mobile. |
| Project components | CreateProjectDialog and NodeCustomizationPanel; preserve editor components. |
| UI components | Existing shadcn/Radix primitives; retain, no additional framework. |
| Supabase | No app client yet. Six existing avatar/status functions are not a live backend; previous project_id removed. QA SQL remains reference only, never install in production. |
| reference/ | Read-only v2 UI snapshot; not shipped as runtime. |
| lovable-tagger | Used by vite.config.ts in development; retain until dependency/lock can be regenerated and tested. |

## Open security and readiness items
- Existing provider service error text and project buttons still need UI consistency review; no browser credentials are returned by the compatibility boundary.
- Audit every edge function's authorization, CORS, input validation, rate limits and provider secret use before deployment.
- Inventory exact demo/preview labels, inaccessible/dead routes, third-party assets and globe performance in actual browser.
- No changes to Lemuria production or Playground OS. No real money, no migrations applied.

## Gate
Local environment cannot resolve github.com and lacks Docker and Supabase CLI. Static inspection is not a passing gate. Full build, lint, typecheck, test, local Supabase and mobile/desktop evidence are required before merge.

## Verified frontend gate
Run https://github.com/SacredRebel/playground-app/actions/runs/46708445685 on 3dc849b passed lint, typecheck, five unit tests, production build and 390/1440 browser smoke with screenshot artifacts. Local Supabase now has a separate disposable CI gate; no hosted project is linked. Legacy provider and GitHub credential interfaces are disabled. The current audit is a grouped source inventory; detailed edge function security review remains before enabling providers.

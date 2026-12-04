# Playground consolidation plan (draft for Paul, 4 Dec 2026)

## The line between Playground and Lemuria
- **Playground = the person.** Account, Higher Self, Avatar System, personal goals and daily practice, missions from every source, XP and evolution, the community directory and globe, profile and wallet.
- **Lemuria = one community.** In Playground it appears in exactly two places: its node on the globe (with its card) and its card on Explore Worlds. Its worlds, village, looks and token live in lemuria-worlds and lemuria.life.
- Cleanup in Playground: the Missions page says XP "never converts to LEMU" → say "never converts to tokens". The community card's "Enter Lemuria Worlds" button → "Enter worlds" for any community with a worlds link. Old Lemuria URLs keep redirecting to the Lemuria card. Old storage key names stay (invisible, keeps saved data).

## What exists today (live, checked 4 Dec)
- 36 routes. Two menus in the drawer: Paul's original (Globe Home, Avatar System, Explore Worlds, Projects, Create & Connect, Tools, Zomes, Settings) and Mark's "Platform" list (Dashboard, Missions, Communities, Create & build, Wallet, Steward). Globe, Create and Settings appear twice.
- Dashboard, Missions, My missions, Higher Self, Progress, Challenges: plain white pages. The Dashboard shows only a sign-in card to guests.
- Mark's backend: steward-verified missions (category, difficulty, XP ≤ 250), linked to communities, campaigns and teams; verified contributions are the only XP source; rank, category skills, streaks, achievements; Higher Self = name, colours and a path (earth / community / creative / technology).
- **Missing:** personal goals and daily practice. Nothing lets a person set Higher Self intentions or daily tasks.

## Missions: three sources, one place
1. **Community missions:** from a community, steward-verified, give XP (exists).
2. **Playground missions:** platform campaigns and team challenges (exists).
3. **Personal:** Higher Self goals and daily practice (new). Self-reported, private, no XP (keeps Mark's verified-only rule); they build a practice streak and show on the Higher Self. A goal can suggest community missions that match its path.

## Steps
0. **Done:** Mark's PR #73 merged (25e4e32), the journey gate fixed on main. lemuria-worlds PR #6 and its CI belong to Mark's Claude.
1. **Sub-agent U-03 (screens only):** one merged menu; one gold-on-night page shell for all personal pages; the Dashboard rebuilt as "Today" (Higher Self, today's practice, active missions by source, evolution, my communities, next step) with a labelled demo preview for guests; restyle Missions, My missions, Higher Self, Progress, Communities, Challenges, Account, Steward; the /avatar portrait area; the Lemuria wording cleanup.
2. **Mark's GPT, backend B-06:** tables `personal_goals`, `daily_practices`, `practice_checkins` (owner-only RLS, tests), hooks in `src/lib/`, HANDOFF entry.
3. **Sub-agent U-04:** Goals and daily practice screens on those hooks; My missions with the three sources; mission suggestions by Higher Self path.
Each step: screenshots desktop + phone, PR, merge, live check.

## Personal like a desktop (added 4 Dec, Paul)
- The look stays **natural and organic**: Paul's original emoji icons, soft rounded shapes, gentle glows. Not a technical control panel.
- Every person makes Playground their own, like the avatar: theme presets (Night Gold, Dawn, Forest, Ocean, Desert Sun, Cosmic Violet, Earth Clay, High Contrast) and a custom builder (colours, roundness, card style, fonts, icon style, motion, globe look), several saved themes, export/import, contrast auto-fix.
4. **Sub-agent U-06:** Settings → "Make it yours" with the theme system (CSS variables from one typed theme object), saved in the browser first.
5. **Mark's GPT B-07:** `interface_preferences` table + `useInterfacePreferences` hook, so a person's themes follow their account.

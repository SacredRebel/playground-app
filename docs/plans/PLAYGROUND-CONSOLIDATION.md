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

## Home and maps (added 4 Dec, Paul)
Paul's picture: like PlayStation Home or Decentraland. **Playground is home:** you make your account, your avatar and your wallet there. **Each community is a map:** you walk in with that avatar, meet people, join missions, earn rewards, invest. **Whatever you do in a community comes back to your Playground account.**
- Example: I make my avatar in Playground and join Lemuria. In Lemuria I take a mission, earn a reward and invest in the community. My Playground dashboard and wallet now show my Lemuria membership, its missions, the reward and the investment.
- Communities can give **character items**: looks, mounts, badges. They go into my Playground inventory and work on my avatar everywhere. A community's own looks (Lemuria's linen) stay in that community's repo; Playground holds the generic body, rig, motion and the inventory.
- Money stays off until Paul says go: devnet only, reward and finance flags off. Until then Playground shows these as **"from <community>"** records, read-only, clearly labelled test or demo.
6. **Mark's GPT B-08, the community ledger:** one place where communities report back to a person's Playground account: membership, missions joined, rewards, holdings (amount and token as numbers, devnet), and items granted (an id, a name, a kind: look, mount or badge, and the community). The community writes through a server function with its own key, never the browser. Owner-only reads. Hooks: `useMyCommunityLedger`, `useInventory`.
7. **Sub-agent U-08:** the wallet and dashboard show the ledger by community; the avatar shows inventory items.

## U-07: one Playground (added 4 Dec, survey of every live page)
**What the survey found** (28 routes, desktop and phone):
- 13 pages are still cream and black: Worlds, Projects, Create & Connect, Tools, Zomes, Wallet, Help, World Builder, Asset Studio, My assets, Land atlas, Invest and Propose a community.
- Settings and Projects have no page heading.
- Communities repeats "Enter through the community portal".
- The Avatar page opens on the flat built-in figure. The old DiceBear and Replicate creation tiles sit under the realistic human.
- The Land atlas scrolls sideways on a phone.
- The globe keeps turning while you drag or zoom, and turns away from what you were looking at.
- Lemuria's 7 worlds are not shown in Playground, only one link.

**The work** (screens only; everything Mark built keeps working):
1. **One kit for every page:** the night-gold organic shell, Paul's emoji icons, one heading pattern, one card, one button set, one empty-state. Every page follows the person's theme. Pages a person rarely needs fold into their parents: Tools → Create, My assets → Wallet.
2. **Navigation:** the menu, a top bar with back and the page's place ("Playground › Communities › Lemuria"), and a next step at the bottom of each page. Nothing is more than two taps from the Dashboard.
3. **Avatar:** the realistic human is the default, with its 13 movements and the Higher Self colours. Bring in Mark's newest generic fixes from lemuria-worlds PR #6 (skeleton disposal, rollback). Generic body only, no Lemuria linen. The old creation tiles go under "Other ways to make a portrait".
4. **Globe:**
   - It stops turning the moment you touch, drag or zoom, and stays still while zoomed in.
   - It starts again slowly after 20 s idle, and only when zoomed out.
   - A setting in Make it yours → Globe: turn on its own (on/off, speed).
5. **More communities on the globe:**
   - Paul's other communities from Explore Worlds (Lightbody Love, Sulphur Mountain Village, Edenverse and the rest).
   - A place-based community stands on its real place.
   - An online community floats in a ring above the globe: no made-up location.
   - Lines only where there is a real link (Lemuria and Black Mountain Ranch, Lemuria and its worlds).
6. **Lemuria's worlds in Playground:** on the Lemuria card and on Explore Worlds, the 7 worlds as cards with a picture and their status ("concept"), each opening that world in lemuria-worlds.

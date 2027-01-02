# Lane P: Playground becomes a top-tier app

Repository: `SacredRebel/playground-app`. Read [START-HERE.md](START-HERE.md) first, then `docs/plans/P1-SHELL.md` (every address and where it lives).

**Already there, use it:** the kit in `src/components/kit` (`Page`, `Section`, `TabRow`, `Field`, `InPlace`, `Chip`, `Status`, `Confirm`), shown on `/style`; the colours in `src/lib/playground/theme/dream.ts`; the menu list in `src/lib/playground/navigation.ts`. If a kit part is missing something, improve the kit part once, not the page.

**Playground rule:** real pages, no pop-up cards. Details open in place. Only something that can't be undone may ask for a small confirmation.

**Paul's original interface stays.** This is polish on it, not a replacement.

---

## P1. The page frame: from four headers to one
**Why:** on a phone, "You", then the tab "Overview", then "Playground · Today · Your Playground dashboard", then a paragraph fill the top third before anything useful.
**Files:** `src/components/kit/Page.tsx`, `TabRow.tsx`, `Section.tsx`, `src/components/frame/`.
**Do:**
- One header: back, place name, menu, profile. The tab row says which page it is. The small gold label and the intro paragraph become one short line, or an "i" that opens the full text in place.
- Tabs: "You" has eight. Show at most five on a phone, the rest under "More" in the same row. The chosen tab is always fully visible, and the row fades at the edge so it is clear that it scrolls.
- One look for notes such as "Test network only", "Demo preview" and "Concept": a small chip that opens its full text in place.
- One set of designed states: empty, loading (page-shaped placeholders, no lonely spinner), error with Retry, signed out.
- At 320 px the "Playground" pill in the top bar covers the Home button. Fix it.
**Done when:** every page uses it, and the first useful thing is visible without scrolling at 375 x 667.

## P2. Today: your home screen
**Files:** `src/pages/MemberDashboard.tsx`, `src/components/me/`, `src/components/home/`.
**Now:** 3.2 screens, 267 words, 77 controls.
**Do:** a home screen in the spirit of a phone or a watch. On top your character and one "Next step" card. Below it four to six tiles with live content: mission, practice, world, wallet (test), community, earned. "All of Playground" becomes a searchable sheet of icons, not a list of links.
**Gamified:** a progress ring for the week from real practice and verified missions, and the next thing that unlocks. Signed out: the same screen as a preview with one button, clearly labelled as a preview.
**Done when:** at most 2 screens, at most 25 controls visible, and every former link is reachable in two taps.

## P3. Globe, Explore and Communities
**Files:** `src/pages/Explore.tsx`, `NodeDetail.tsx`, `CommunityPortal.tsx`, `CommunityApplications.tsx`, `LandAtlas.tsx`, `Residences.tsx`, `src/components/explore/`, `community/`, `portal/`.
**Now:** Explore is 3.9 screens with 63 controls.
**Do:**
- One search field, one row of filters, and three views of the same list: Cards, Map, Globe. The view choice is remembered.
- A community card: picture or map tile, name, one line, status chip, one button. Details open in place with tabs: About, Places, Missions, Join.
- "Propose a community" becomes a guided form of short steps with a progress bar, a review page and a clear end. Text already typed survives a reload.
- Land atlas uses the same cards and the same globe as the front page.
**Leave alone:** the globe on `/` was finished today (`src/components/globe`, `src/components/onboarding`).

## P4. Wallet and Practice trading
**Files:** `src/pages/Wallet.tsx`, `Invest.tsx`, `src/components/wallet/`.
**Now:** Wallet 2.7 screens. "Practice trading" opens with two warning paragraphs and a budget form.
**Do:**
- Wallet like Apple Wallet: your holographic ID card on top, then test balance, tokens, items and history as calm rows that open in place. "Connect a wallet" is one button with its choices inside.
- Practice trading is a clean simulator: practice balance, one chart, a list, one ticket with a review step, and history. The label "Practice only, made-up prices" is always visible as a chip.
**Never:** real prices, real orders, advice, returns, a buy link, or changes to signing, ownership check or balance reading. This is layout only, and the wallet tests must pass unchanged.

## P5. Missions, teams and learning
**Files:** `src/pages/Missions.tsx`, `CampaignMissions.tsx`, `MyMissions.tsx`, `WorldChallenges.tsx`, `Pathways.tsx`, `Guide.tsx`, `src/components/regenerate/`, `guide/`.
**Now:** the library says "No published missions yet", with the drafts behind a second button. Pathways and Guide are 2.4 and 2.9 screens of text.
**Do:**
- A mission board like a good game: picture or drawn icon, name, time, place, difficulty, what it earns. Drafts are shown as "Coming, in review", clearly marked and not joinable, so the page is never empty.
- One mission: what, why, steps, proof needed, one button. My missions is a track: accepted, doing, proof sent, reviewed.
- Pathways: a path you travel, one stop at a time, with your real progress on it.
- Guide: a clean question page. The suggested questions are chips, and the answer appears in place with its source.
**Never:** award XP for clicking, or change the rule that a steward confirms before XP counts.

## P6. You: character, room, higher self, earned, profile, settings
**Files:** `src/pages/Avatar.tsx`, `MyHome.tsx`, `Practice.tsx`, `Progress.tsx`, `Account.tsx`, `Connect.tsx`, `Settings.tsx`, `src/components/avatar/`, `me/`, `profile/`, `settings/`.
**Do:**
- Character: the figure stays in view while you choose. Options are swatches and pictures, not sliders and lists, where the option allows it. Save is always reachable.
- Earned: a collection. Badges as objects, locked ones as outlines with what is needed. Real data only.
- Practice: today's few things as large check rows, with a week view.
- Profile and Settings like iPhone settings: grouped rows with the current value on the right, each opening in place. Remove the feeling of two profile forms: say clearly once which name is public.
- Connect: a good "opening soon" page with what you can do now.
**Leave alone:** what is saved and where, sign-in, privacy defaults.

## P7. Studio
**Files:** `src/pages/WorldBuilder.tsx`, `AssetStudio.tsx`, `Projects.tsx`, `Create.tsx`, `Tools.tsx`, `Zomes.tsx`, `src/components/projects/`.
**Now:** Tools is 7.2 screens. World Builder shows 77 controls.
**Do:**
- World Builder: the world fills the screen. A small tool bar for add, move, turn, delete, undo; a drawer of things to place, with pictures; settings for the chosen thing only. Save, export and import live in one menu. Works with touch.
- Tools: one page of tiles in two groups, Ready and Planned. Planned ones open in place with their text.
- Projects: a board you want to use, with one clear first step.
- Asset briefs and Zomes: short cards, details in place.

## P8. The last ten percent
Go through all pages in one sitting, as a new visitor and as a returning one:
- same spacing, corner, title size and button everywhere; light and dark both beautiful;
- keyboard, screen reader names, focus ring, reduced motion;
- Back always returns to the same place and scroll position;
- no layout jump while loading; first load and every page change measured before and after;
- write a list of every address with its screens, words and controls, before and after, into `docs/tasks/done/P8.md`.

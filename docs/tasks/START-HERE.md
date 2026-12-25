# Lemuria and Playground: open tasks

Written 23 December 2026 by the architect, for Claude Duet. This folder is the one place for tasks across all four repositories.

> **The 20 game tools: [TOOLS-20.md](TOOLS-20.md).** Who uses which, for what, and the proof it was used.

> **Newest, 25 December: read [UPDATE-1225.md](UPDATE-1225.md) first.** It says what is live, who works where and what your next tasks are. Where anything here says something else, that file counts.

> **New, 23 December, late evening: read [NEW-INTERFACE.md](NEW-INTERFACE.md) first.** The map and Worlds get a new interface. Nothing is designed in the old one any more, and finished steps go to `main`. Where this page says something else about the interface or about `main`, that file counts.

## The goal, in Paul's words
"Playground looks like a top tier app that you can use. It's almost like a Apple app, like super clean Apple style design."
"I hate when it's so much content and context and you scroll so much down and you have to read so much."
"Gamified UI UX interface. No pages are broken, no pages are leaving."

"The maps need to be unified." "I hate seeing so many pages in the UI and UX of all of this. That's like my biggest issue."

Playground and Lemuria are two brands. Playground is calm, light and precise. Lemuria is a living game world in deep green glass, warm gold and ivory.

## The first rule: one land, fewer pages

- **One map.** The Black Mountain Ranch map is the Lemuria headquarters map, with one switch: **Today | Vision**. Every other map leads into it.
- **A building is a place on the map, not a page.** Tap it, a card opens, walk in.
- **Consolidate before you polish.** For every page, ask first: can this be a card, a tab or a panel somewhere else? If yes, move it there and let the old address open the right spot. No task may add a new page.
- **Nothing is lost** on the way. See rule 3 below.

Keep one table per repository in `docs/tasks/done/pages.md`: every page of today, where it goes, and whether its old address still works. Paul wants to see that number go down.

**Mark's L70 brief:** the 15 missions and where each one stands are in [L70-STATUS.md](L70-STATUS.md).

**Review of the first round, and what comes next:** [REVIEW-1.md](REVIEW-1.md). Read it before your next task.

**Do this first:** [X-marks-new-work.md](X-marks-new-work.md), Mark's new light, nine residences, the Signature Estate and the Temple of Resonance. It comes before every other new task.

**Then, in the same run:** [Q-fast-and-sharp-map.md](Q-fast-and-sharp-map.md), a map that opens fast, looks sharp and shows Mark's buildings from above.

**Add-on, plan it into the same run:** [FINISH.md](FINISH.md), what is new and how it all comes together in one finished branch per repository.

**In the same run, right after it:** [NEW-INTERFACE.md](NEW-INTERFACE.md), the new game menu for the map and the worlds, approved by Paul. How it looks: [game-menu/README.md](game-menu/README.md). What it does: [G-game-menu.md](G-game-menu.md).

## The lanes

| Lane | Repository | File | Live |
|---|---|---|---|
| P | `SacredRebel/playground-app` | [P-playground.md](P-playground.md) | https://playground-app-main.vercel.app |
| L | `SacredRebel/lemuria-life` | [L-lemuria-life.md](L-lemuria-life.md) | https://lemuria.life |
| M | `SacredRebel/black-mountain-spatial` | [M-black-mountain-map.md](M-black-mountain-map.md) | https://black-mountain-spatial.vercel.app/twin/ |
| W | `SacredRebel/lemuria-worlds` | [W-lemuria-worlds.md](W-lemuria-worlds.md) | https://worlds.lemuria.life |

Lanes P, L, M and W can run at the same time, because each has its own repository. Inside one lane, do the tasks in order, one at a time. **Lane M comes first**: the other lanes link into its map. If you can only run one lane, take M, then W, then P, then L.

## What was measured on 23 December (phone, 375 x 812, signed out)

- **lemuria.life:** each of the 18 pages checked is 8 to 11 screens long, with 400 to 850 visible words. This is the worst scrolling of all.
- **Playground:** most pages fit in 1 to 3 screens. The long ones are Tools (7.2), Explore (3.9), Today (3.2) and World Builder (3.2, with 77 controls). Many pages show a title, a tab name, a small label and a paragraph before anything useful.
- **Lemuria Worlds:** Drawn buildings 12.4 screens, World Builder 7.8, Resort 7.7, Regenerate 5.9, Library 5.1, Estates 4.7, Masterworks 4.7. The Missions button in the bottom bar opens a page that only says "This page is on Playground". So do My missions, Wallet, Settings, Today and Progress.
- **The map:** 30 controls and 428 words over the land on a computer. On a phone, the button rows run off the screen and the photo credit covers the last button.
- **Maps:** at least seven places show the same land today. Lane M, task M5, lists them.

## The bar for every screen

1. **One thing first.** A visitor knows within three seconds where they are and what to do. One title, one main button.
2. **Short.** At most 40 words before the first thing you can touch. At most 2 phone screens in Playground and in Worlds menus, 4 on lemuria.life. If a list is long, show the best few, then search, filter or "Show all".
3. **Nothing lost.** Before you change a page, list everything on it: text, buttons, links, fields, functions. After, tick off where each one lives. Move, group, shorten or fold; never delete. Repeated text may be merged into one place.
4. **Show it, don't explain it.** A picture, a number, a ring, a map or a preview replaces a paragraph where it can. Notes that must stay (test network, proposal, not verified) become one small label with the full text one tap away. Never remove such a note.
5. **Forms feel easy.** One question group at a time, clear labels, the right keyboard on phones, errors beside the field, saved input never lost, a clear "done" moment.
6. **It plays.** Real progress is visible: next step, level, streak, collection, unlocked place. Only from real data. No invented numbers, no fake people, no fake rewards.
7. **No dead ends.** Every button does something. Every page has a way back. Nothing of ours opens a new tab.
8. **Empty, loading, error and signed-out states** are designed too. An empty page shows what will be there and one way to start.
9. **Feel.** Press feedback at once, 160 ms for small things, 280 ms for panels, no bounce for its own sake, and calm when reduced motion is on. Touch targets at least 44 px, text contrast at least 4.5 to 1, no text under 11 px.
10. **375, 820 and 1366 px**, light and dark where the site has both.

## Rules that are never broken

- Start from the current `main`. Read `AGENTS.md` and `HANDOFF.md` of the repository first.
- Work on your own branch, named `duet/<task number>-<short name>`, for example `duet/P1-today`. Never deploy, never force-push. In the map and in Worlds a finished, tested step goes to `main` under the conditions in [NEW-INTERFACE.md](NEW-INTERFACE.md); in the other two repositories never push to `main`, the architect checks and publishes after Paul says yes.
- Never delete or overwrite work from Mark or another agent. Never push to their branches. If two pieces conflict, stop and write it down.
- Mark's characters, animals, worlds and looks stay exactly as he made them.
- Money and tokens stay on the test network. Do not touch the sale switch, checkout, wallet signing, database schema or any secret. No new buy link, price or promise of return.
- Black Mountain is a proposal. The words that say it is not acquired, surveyed or entitled stay visible.
- Keep every old web address working.
- Reuse the kit and libraries that are there. No new UI library and no second 3D engine.
- Paul's PC has only built-in graphics. No page or world may get slower. Measure before and after.
- No account creation, no passwords, no purchases, no messages to anyone.
- Commit with the git identity already set on the PC. A made-up author blocks publishing.

## How to do one task

1. Fetch, then branch from `main`.
2. Open the live page at the three sizes and take "before" pictures.
3. Write the content list for the page (rule 3) into `docs/tasks/done/<task>.md` on your branch, in the repository you are working in.
4. Sketch the new layout in a few lines in the same file. Then build it.
5. Run the types, the tests and the build. Click every button and fill every field in a real browser.
6. Take "after" pictures at the three sizes and compare them with the bar above. Fix what you would not show to Apple.
7. Push the branch. End `docs/tasks/done/<task>.md` with: branch and sha, what changed, screens and words before and after, test results, what you did not check, and questions for Paul.
8. Go to the next task in the lane. Branch it from your previous branch if it needs those changes, otherwise from `main`, and say which.

If something blocks you, write it in that file, skip to the next task and carry on. Do not wait.

## Who is working where

- **Lemuria Worlds movement, camera and keys** belong to another agent on `worlds/W2-one-control`. Do not touch those files. Lane W lists them.
- **Already built by the architect:** the Today | Vision switch and 107 real buildings on the map (on `main` and live), and twelve new walkable buildings (on `main` and live).
- **Mark** builds worlds, buildings and animals on his own branches.
- **The architect** merges, checks and publishes.

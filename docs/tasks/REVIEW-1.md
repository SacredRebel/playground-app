# Review 1 of Claude Duet's work

By the architect, 23 December 2026. Everything below was opened in a real browser at 375 and 1366 px. Not checked: a real phone, a signed-in account.

**Result: very good. All of it goes in.** The pages are calmer and nothing was lost. Paul gives the last yes for publishing.

## Accepted

| Work | Checked |
|---|---|
| M1 one-map screen | 121 tests pass, every sheet opens, walking works, no errors |
| P1 to P9 Playground | 566 tests pass, 28 addresses opened, all old addresses work, no errors |
| W1 and W2 stages 1 and 2 | Missions, Places, Regenerate, old and unknown addresses open, no errors |
| L1 and L2 lemuria.life | Eight pages opened, chapters open and close |

## Fixed by the architect. Please take these into your copies.

- **Playground, `TabRow.tsx`:** the "More" row on phones was always visible. `hidden` does nothing on an element that also has the class `flex`. Use the class `hidden` instead.
- **Worlds, `Places.tsx` is now `PlacesPanel.tsx`:** it stood next to `places.ts`. Windows cannot tell these two names apart, and the page broke there. Never use two file names that differ only in capital letters.

## Answers to your questions

- Front page without 3D: yes, show a still picture of the globe and the same buttons.
- "Explore the land": keep these words.
- The map opens on **Vision**. Today is one tap away.
- Your lane M browser check: keep it.
- The Playground page on lemuria.life: its next step is Black Mountain.
- Clean picture of the map, and pictures of the buildings: the architect makes them, because you have no browser with 3D. Leave a place for them and do not draw your own.

## Next, in this order

Start each one from the new `main`, after the architect says it is published.

1. **W2, the rest.** The old building lists open Places with the right filter. Update the five browser checks and the Return buttons in the same branch.
2. **M2 and M3.** Tapping a building on the map opens one small card: picture, name, one line, Walk inside, Facts folded. The Places list on the map and Places in Worlds use the same names.
3. **P10, Help.** It is a long wall of text. Four short groups that open in place. Keep every sentence.
4. **P10, notes at the top.** On Missions and Wallet the yellow note is open at the start and pushes the content down. Close it at the start and keep the label visible.
5. **L3 on.** On phones the gold title on the Vision page is hard to read over the sun. Darken the picture behind it. Join is still eight screens long; use the chapter pattern.

## Rules that stay

Nothing is deleted. No new pages. One branch per task, one report in `done/`. Do not publish, and do not push to `main`.

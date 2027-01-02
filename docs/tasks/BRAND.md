# One brand on every site (Playground, the map, Worlds, lemuria.life)

Polish only: keep the design and every word on a page. Fix the shared part, never the same thing page by page.

| What | Value | Where it lives |
|---|---|---|
| Gold | light pages `#d8b36a`, on dark `#ecd08f`. For the one main action and the chosen thing, nothing else | `--pg-accent`, `--pg-fill`; menu `--gold` |
| Dark ground | ink `#f8f2e2`, dim `#c9d4c9`, deep `#081c1a`, glass `rgba(8,29,27,.84)`, line `rgba(236,208,143,.34)` | the shared menu |
| Headings | Iowan / Palatino, 600, normal letters, balanced lines | `.pg-heading` |
| Text and controls | one plain sans, 14 px or more on a phone, 16 px in fields | |
| Icons | line icons, one weight, the colour of the words. No colour emoji, no letters in circles | Playground: `Glyph` only |
| Ornament | seed of life. Behind things, never over words | `SeedOfLife` |
| Shape | card 24 px, card in a card 16 px, buttons and chips round | |
| Touch | 44 px or more, gives under the finger (.98) at once | `index.css`, last block |
| Motion | 90 ms press, 200 ms arrive, 280 ms panel, `cubic-bezier(.23,1,.32,1)`, only opacity and transform, off with reduced motion | `--pg-panel`, `--pg-ease` |
| Phone frame | one bar on top, one at the bottom. Menu top right, Back closes what is open first | `AppFrame` |

Skills used and to use, from Tools-skills (design-and-ui): `impeccable` polish (order: broken, missing states, hierarchy, looks), `jakubkrehel/skills` better-ui, better-layout, better-typography, better-motion (exact values), `emilkowalski/skills` (motion). Read the text on GitHub; install nothing.

## P12, for Claude Duet, after M8

`duet/P11-polish` did the shared parts above for Playground. What is left is per page, at 390 px and 1366 px, each with a before and after picture:

1. **Overview:** the first card says three things at once. One clear first line, one main button; the three links stay, quieter.
2. **Missions:** "In review" and "Draft library" repeat on every card. Say it once at the top, keep the card's own word small. A picture or mission colour per group, so twelve cards are not twelve equal boxes.
3. **Wallet:** six equal closed rows. Group yours first, demo data after, under one heading.
4. **Settings, Identity:** "Profile" appears five times. One row to Profile, the note under it.
5. **Black Mountain residences:** ten cards without a picture. Use the pictures that exist in the repo; if a home has none, its plan or a line icon.
6. **Tools:** the page opens scrolled half way when you come from /tools. Six services show a letter in a circle: use line icons.
7. **My room:** the characters stand still and stare. The idle breathing from Worlds.
8. **Signed-in pages** and a real iPhone: nobody has looked yet. Say what you could not check.

Done means: the pictures, all checks green, the content guard untouched, and nothing gone from any page.

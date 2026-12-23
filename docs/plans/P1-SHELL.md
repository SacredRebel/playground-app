# P1: the Playground shell

Blueprint 162, package P1. Shell only: menu, tabs, look, kit and pop-ups. The other pages and the globe animation are P2.

- **One list:** `src/lib/playground/navigation.ts` (`PLACES`, `HELP`) feeds the side menu, the phone's bottom bar and menu sheet, the tabs and the dashboard's links.
- **One token file:** `src/lib/playground/theme/dream.ts`. Dark is Night Gold, unchanged. Light is the onboarding's morning sky. Moods a person picked stay as they are. The globe, a place's page, At home and the walkable worlds are always dark.
- **Kit** (`src/components/kit`, all shown on `/style`): `Page` (header, empty state), `TabRow`, `Section` (card, section, row, fold), `Field`, `InPlace` (`SidePanel`), and `ui/button`.
- **Icons:** pages keep naming icons by Paul's emoji; `Glyph` draws the line icon. Settings still offers Emoji.

## Every address

Nothing was deleted and every old address still opens. "More" pages are listed under their place in the phone's menu and in "All of Playground" on Today.

| Address | What it holds | Place › tab |
|---|---|---|
| `/` | The globe of communities; the first visit starts with the dream onboarding | Globe › Globe |
| `/node/:id` | The globe with one community's card open beside it | Globe (breadcrumb) |
| `/explore` | Every community, world and project: list, map, globe | Globe › Explore |
| `/worlds` | Explore, showing worlds | Globe › Explore (more) |
| `/communities` | Explore, showing communities | Globe › Explore (more) |
| `/portal` | Explore, on "Join a community" | Globe › Explore |
| `/explore/black-mountain` | Conceptual residences | Globe › Black Mountain residences |
| `/land-atlas` | Places and proposals | Globe › Land atlas |
| `/community-applications` | Propose a community | Globe › Propose a community |
| `/world-portal` `/play` `/activity-studio` `/community-design` `/build-future-earth` `/spatial` `/regenerate` `/worlds/*` | Forward to `/node/lemuria`, as before | Globe |
| `/enter/:communityId` | The full-screen community world | Outside the frame, as before |
| `/dashboard` | Next step, missions, practice, links to everything | You › Today |
| `/home` | Your own space and the Playground phone | You › Today (more: At home) |
| `/avatar` | Create and dress your character | You › Character |
| `/higher-self` | Forwards to `/avatar`, as before | You › Character |
| `/higher-self/practice` | Goals and daily practice | You › Higher Self |
| `/progress` | Verified contributions, XP, skills, badges | You › Earned |
| `/account` | Name, picture, sign-in, privacy | You › Profile |
| `/connect` | Contacts and private messages | You › Connect |
| `/settings` | Look, globe, data | You › Settings |
| `/wallet` (while finance pages are on) | ID, test balance; test network only | Wallet › Wallet |
| `/my-assets` | Forwards to `/wallet#assets` (or `/`), as before | Wallet › Assets |
| `/invest` (while finance pages are on) | Trading simulator, practice only | Wallet › Practice trading |
| `/missions` `/missions/:id` | Mission library and one mission | Missions › Library |
| `/my-missions` | Accepted missions, evidence, reviews | Missions › Mine |
| `/challenges` `/challenges/:id` `/team/:id` | Seasons, one season, one team | Missions › Teams & seasons |
| `/pathways` | Learning pathways | Missions › Pathways |
| `/guide` | Personal guide | Missions › Guide |
| `/world-builder` | Design a world | Studio › World |
| `/asset-studio` | Briefs for a world's assets | Studio › Asset studio |
| `/projects` | Your project maps | Studio › Projects |
| `/create` | Learning and creative tools, planned ones too | Studio › Tools |
| `/tools` | Forwards to `/create#tools`, as before | Studio › Tools |
| `/zomes` | Holochain modules | Studio › Zomes |
| `/steward-review` | Evidence waiting for a decision (staff) | Steward › Review |
| `/mission-editor` | Write and edit missions (staff) | Steward › Missions |
| `/community-admin` | Community cards (staff) | Steward › Communities |
| `/challenge-admin` | Teams and seasons (staff) | Steward › Seasons |
| `/help` | Help and safety | Help, beside the places |
| `/privacy` | Privacy | Footer |
| `/style` | The brand kit | By address only, as before |
| `/embed/globe` `/embed/missions`, `/avatar?panel=1`, `/wallet?panel=1` | Views for other sites and the game | Without the frame, as before |
| anything else | "Page not found" | |

`/dashboard` and `/home` are different pages: Today is the overview, At home is the 3D room. Both stay, under one tab.

## Every pop-up

| Pop-up | What it held | Where it is now |
|---|---|---|
| `MenuDrawer` | Every page, by place; Help | Still a sheet, phones only |
| `UniversalHeader` | Nothing of its own; opens the menu sheet | Same. On wider screens it now shows the Globe tabs |
| `frame/AppFrame` | Nothing of its own; opens the menu sheet, small name labels on the narrow menu | Same |
| `kit/Confirm` | "Are you sure?" | Kept, only before something that can't be undone. Studio's three browser pop-ups for replacing an unsaved layout and the one for removing an account draft now use it |
| `kit/FloatingCard` | The frame round a community's card | Removed. `kit/InPlace` opens the card in the page. **Dropped:** moving the card about by dragging on a computer; it no longer covers anything |
| `pages/NodeDetail` | A community's card: vision, place, links, worlds, membership | Same content. On the globe a column on the right edge, on a phone the lower part of the page (drag or arrow keys to open it full) |
| `pages/Home` | Opened that card over the globe | Beside the globe; search and filters move over |
| `pages/Explore` | Opened that card over the list, map or globe | In the page: under its own card in the list, under the map or the globe |
| `phone/PlaygroundPhone` | Eleven apps | At home: in the page, beside the room (it fills the room on a phone). Over a community's world it is still the in-game phone |
| `projects/CreateProjectDialog` | Project name, optional description | Not used by any page before or now. Projects are created on `/projects` in the page. File left alone |
| `pages/Style` | A sample of the confirmation | Kept as the sample |

Left for P2: Projects ("Edit node" and "Your maps" overlays on the older canvas) and the plain browser confirmations in Connect (5), Practice (1) and Projects (2). All but two of those guard a deletion; the other two discard unsaved changes or a pending retry.

## P2: You and Missions, content kept

Each row is something that was on the page before P2 and where it is now. ✓ means its words and links were found again in the new source by comparing every visible phrase with 591b34b. Renamed or split phrases were checked by hand.

### Shell

| Was | Now | Kept |
|---|---|---|
| Phone menu: Home, Explore, Contribute, Create, Evolve above the places | The five places are the headings; each word stands in front of the line of its page | ✓ |
| "Today" (/dashboard) | "Overview" | ✓ |
| "At home" (/home, no tab of its own) | "My room", its own tab under You | ✓ |
| Tabs in the title row on a phone | Their own row under the title, with a fade where there is more | ✓ |
| Online-community names cut at the edge of the globe | The name slides along the edge and stays whole | ✓ |

### You

#### Overview (/dashboard, MemberDashboard)
| Was | Now | Kept |
|---|---|---|
| Eyebrow "Playground · Today · Your Playground dashboard", title "Today", purpose | Same eyebrow and purpose; title "Overview" | ✓ |
| "Checking your account…" | Unchanged | ✓ |
| Guest banner: chip "Demo · sign in to make it yours", text, "Sign in to Playground" (gold), "Explore a world as a guest" | Bottom row of the first card; both buttons outline; the guest button is hidden only when it is already the gold next step | ✓ |
| Status line (member / demo / preview), figure, welcome, Higher Self line, contribution path, account permissions | First card, unchanged words | ✓ |
| "Home" (gold) | "My room", outline | ✓ |
| "My character", "Evolve", "Set up my profile" | First card, outline | ✓ |
| "One next step" section with gold button | Inside the first card; the only gold button | ✓ |
| Active missions, "My missions", Playground library / Community / challenges tiles with sign-in, loading, error, retry, empty states | "Active missions" card, unchanged | ✓ |
| "Today's practice", "Goals and daily practice", note, "Open goals and practice" | Left of the two short cards | ✓ |
| "Personal" tile ("Private goals and daily practice.", "Goals and practice" link) | Merged into the practice card (same destination; eyebrow "Today's practice · Personal") | ✓ |
| Verified panel: heading, ledger note, rank/XP, missions, badges, bar, milestone, streak, empty state | Right short card (summary), with link "View skills and achievements" | ✓ |
| Six evolution paths | Earned only | ✓ |
| "Virtual gameplay" and "Private personal development" explanations with "Open worlds" / "Open goals and practice" | Earned only, fold "Play, practice and verified work" | ✓ |
| Quick links (all labels, "Connect inbox") | Visible small row, above the folds | ✓ |
| Fold "Your communities and how you like to help" (My communities, contribution preferences) | Unchanged; "Save preferences on this device" now outline | ✓ |
| Fold "All of Playground" | Unchanged | ✓ |
| Authorized review tools (role) | Card, unchanged | ✓ |
| "Private Connect requires approved backend access. …" | Footnote, unchanged | ✓ |

#### My room (/home, MyHome)
| Was | Now | Kept |
|---|---|---|
| Eyebrow, room name, 3D room, chooser, error text, pill links, joystick, pills, Phone, "Summoning your character…" | Unchanged | ✓ |
| "Walk around. Your phone is in your pocket." | Unchanged, but hidden on phones only while the character chooser covers it | ✓ |

#### Character (/avatar, Avatar + CharacterStudio)
| Was | Now | Kept |
|---|---|---|
| Header, studio tabs, stage, all options, every fold, "Save character" (gold), bottom links | Unchanged places | ✓ |
| Download note shown both on the stage and in the Body panel while choosing | Stage only while choosing; Body panel once a human is chosen | ✓ |
| "Sign in to save" in the Name tab | Under "Save character", so it shows on every tab | ✓ |
| Emoji in colour labels, "Any" chip and Inventory | Glyph line icons | ✓ |

#### Higher Self (/higher-self/practice, Practice)
| Was | Now | Kept |
|---|---|---|
| Name, path and description, two links | First card | ✓ |
| "Today's practice · Higher Self", heading, "Private self-reports, never verified contributions, XP or rewards. Nothing uploads automatically." | Visible at the top of the journal card | ✓ |
| "Device saves stay in this browser profile; avoid sensitive reflections on shared devices." and the account-sync note | Fold "Where your practice is kept" | ✓ |
| Goal list, title, status, save/new/remove buttons | Left column; "Save goal on device" is the only gold | ✓ |
| Date, completed, minutes, reflection, check-in saves | Right column; check-in save now outline | ✓ |
| "Load account practice (replace editor)", "Clear device practice" (window.confirm) | Bottom row; in-page confirm, same words | ✓ |
| Loading and status notices | Unchanged | ✓ |

#### Earned (/progress)
| Was | Now | Kept |
|---|---|---|
| Header | Unchanged | ✓ |
| Evolution paths (first) | Second: one card, one row per path, same texts and links | ✓ |
| "Independently verified contributions", XP note, error, preview/signed-out/loading states, ring, stats, streak note | First | ✓ |
| (signed out) no button | Gold "Sign in"; otherwise "Discover missions" is the gold one | ✓ |
| Milestones, Skills, Achievements | Under the ring card: skills left, achievements and milestones right | ✓ |
| Virtual gameplay / Private personal development explanations (were in the panel here and on two other pages) | Fold "Play, practice and verified work" | ✓ |
| Optional contribution leaderboard (all texts, opt-in, selects, entries) | Closed fold; its save button now outline | ✓ |
| "Explore teams and challenges", "Discover missions" | Under the verified section | ✓ |

#### Profile (/account)
| Was | Now | Kept |
|---|---|---|
| Header | Unchanged | ✓ |
| "Create your Higher Self" link, ProfileSummary | After the form; in preview it is the gold button in the first card | ✓ |
| Preview notice, "Loading account…" | Top | ✓ |
| Email, "Send sign-in link" (gold), "Continue with Google", OAuth note | Top card when signed out | ✓ |
| Signed in as, role, "Open my dashboard", saved avatar, name, region, opt-in, avatar links, "Save profile" (gold), "Sign out" | Top card when signed in; dashboard button now outline | ✓ |
| Verified panel | Short summary with a link to Earned | ✓ |
| My communities | Unchanged | ✓ |
| Delete account (text, DELETE field, button) | Closed fold at the bottom | ✓ |
| Status/error line, "Privacy and terms preview" | Bottom | ✓ |

#### Connect (/connect)
| Was | Now | Kept |
|---|---|---|
| Own header with a second "Connect" title | Kit page header; a screen-reader "Connect" heading kept | ✓ |
| Beta notice, three buttons | Card, unchanged words | ✓ |
| Inbox: contacts, privacy, conversations, messages, notices, safety line | Unchanged | ✓ |
| Five window.confirm calls | In-page confirm, same words, same code after "yes" | ✓ |
| Several gold buttons in the inbox | Gold: "Send"/"Retry message" (conversation open), "Accept group invitation" (invitation), otherwise "Request connection" | ✓ |

#### Settings (/settings)
| Was | Now | Kept |
|---|---|---|
| Section tabs (wrapping) | Side sub-list on wide screens; sideways chip row on phones, open chip scrolled into view | ✓ |
| Identity hint | Says it does not change the account profile and links to Profile; "Profile" button is the gold one | ✓ |
| Export note (long) | Fold "What is in the file"; "Export my data (JSON)" is the gold one | ✓ |
| All other tabs and controls | Unchanged | ✓ |

#### All these pages (MePage footer)
| Was | Now | Kept |
|---|---|---|
| "My missions", "Connect" links | Same, smaller and muted | ✓ |

### Missions

#### Library /missions

| Was | Now | Kept |
|---|---|---|
| Eyebrow "Contribute · Evolve · Regenerative missions" / "Mission details", title, purpose | Same, top of page | ✓ |
| "My missions" button | Quiet link, same place | ✓ |
| Draft / published library line (XP, tokens wording) | Same words, visible plain line | ✓ |
| "Published missions" / "Draft library" buttons | Selectable pills (aria-pressed), same place | ✓ |
| "Steward editor" link (steward/admin) | Same row, quiet link | ✓ |
| Search box | First, full width | ✓ |
| Five filters (Category, Difficulty, Time, Location scope, Broad region) | One row on wide screens; closed "Filters" fold with count below 1024 px; same aria-labels | ✓ |
| Card: status, category, source, title, level, time, XP | Title first, chips for category, time and level, then one quiet line: XP, status, source | ✓ |
| Card opens /missions/:id | Plain click opens details under the card; ctrl-click / copy link / direct URL still open the page | ✓ |
| Loading, error, empty state, "Browse the draft library" | Same; error gained "Try again" | ✓ |
| "First page" / "Next page" | Same; Next page turns outline while a mission is open | ✓ |

#### Mission details (page and in place)

| Was | Now | Kept |
|---|---|---|
| "Back to missions" | Single page only | ✓ |
| Title, status, minutes, XP | Title and chips | ✓ |
| Instructions, "awaiting editorial review" text, Success criteria | Left column, visible | ✓ |
| Evidence (private), Safety and permissions, accessibility notes | Right boxed column, visible | ✓ |
| Accept mission + "once it is published" note | Same, gold; accept error now shows under the button (page no longer replaced) | ✓ |
| Draft Planned tag and note | Same | ✓ |
| "Sign in to accept this mission" link | Gold button | ✓ |
| "Mission not found… Browse missions" | Same | ✓ |
| FieldPipeline: heading "Prepare for real-world work" | Fold title; open on the mission page, closed in place | ✓ |
| Pipeline steps, status, checklist, site select, download packet, submit/track link, XP/land statement | Inside that fold, wording unchanged | ✓ |

#### Mine /my-missions

| Was | Now | Kept |
|---|---|---|
| Eyebrow, title, purpose | Same | ✓ |
| SectionNav (You tabs) | Fold "More about you" at the bottom | ✓ |
| Signed out: text + "Account" link | Same text; gold "Sign in" button to /account + "Browse missions" link | ✓ |
| Saved / error note | Top; inside the evidence form while it is open; "Try again" on error | ✓ |
| Loading, "Your next contribution starts here", "Find a mission" | Same | ✓ |
| Card: mission id and version, state, revision | Card; state in plain words, "Revision n." | ✓ |
| Reward status, review updates | Same, in the card | ✓ |
| "Submit private evidence", "Request independent appeal" | Same, in the card | ✓ |
| Evidence form at page bottom (label, privacy text, text file, JPEG, textarea, Submit, Cancel) | Opens in place under its card; first privacy sentence visible, rest in fold "About files, photos and review" (wording unchanged); asks before discarding typed evidence | ✓ |
| "Browse missions" link | Bottom (signed in with items) or in the signed-out state | ✓ |
| "Your Higher Self" link | In "More about you" | ✓ |

#### Teams & seasons /challenges

| Was | Now | Kept |
|---|---|---|
| Title, purpose, eyebrow "Teams & seasonal challenges" | Same | ✓ |
| Preview empty state | Same plus "Choose a mission from the library to start contributing." | ✓ |
| Loading | Same; on failure says so with "Try again" | ✓ |
| Verified contributions, "Manage teams and campaigns", By region | Two cards, same | ✓ |
| Open teams: cards, Team missions, Join/Leave | Same; emoji heading is a Glyph | ✓ |
| Current campaigns: cards, Explore campaign missions | Same; emoji heading is a Glyph | ✓ |
| Empty teams / campaigns text | Same plus "Until then, choose a mission from the library." | ✓ |
| Notice line | Same | ✓ |
| "Mission library" link | Gold button, bottom | ✓ |

#### Campaign / team missions /challenges/:id, /team/:id

| Was | Now | Kept |
|---|---|---|
| Heading "Team missions" / "Campaign missions" | Kit Page title | ✓ |
| "Choose an approved mission." | Page purpose line | ✓ |
| "No published missions available." | Empty state ("Pick another team or season.") | ✓ |
| Error message | Alert line | ✓ |
| Mission links: title, XP, Team/Campaign mission badge | Library-style cards | ✓ |
| "Back to challenges" | Button (gold in empty state, outline otherwise) | ✓ |

#### Pathways /pathways

| Was | Now | Kept |
|---|---|---|
| Title, purpose, seven chips, safety note | Unchanged | ✓ |
| Pathway card: icon, name, suggestion badge, library count, overview | Unchanged | ✓ |
| 1 Explore virtually links, 2 library previews, 3 published list and states | Unchanged; preview title and level/time are one tap target | ✓ |
| "Browse … missions" chip | Gold button | ✓ |

#### Guide /guide

| Was | Now | Kept |
|---|---|---|
| Question box and Ask | First | ✓ |
| Starter questions | Right under the box | ✓ |
| "Built-in guide · no AI model connected" privacy note | Under the starters | ✓ |
| Answers, "Here, on this page" entries, Clear this conversation | Below (entries two-up on wide screens) | ✓ |
| Home / Explore / Contribute / Create / Evolve cards | Below the guide, smaller | ✓ |
| "Turn an idea into a private project" + "Plan a private project" | Bottom | ✓ |
| Phone guide (compact) | Original order kept | ✓ |

## P2 part 2: Wallet, Studio, Globe pages and choosing a character, content kept

Each ✓ was checked the same way as above, against `b011736`. Signed-in states were compared in the source only.

#### Wallet /wallet (layout only)

| Was | Now | Kept |
|---|---|---|
| "Test network only" line and purpose | First, as before | ✓ |
| Seven section buttons | One row above the ID card; it scrolls sideways on a phone | ✓ |
| Holographic ID card | Left, with Tokens under it; first on a phone | ✓ |
| Your wallets: Phantom, MetaMask, address form, balance, copy, notes | Beside the ID card. Connect Phantom is the one gold button | ✓ |
| Transfer / swap, Send, Bridge (planned) and the "disabled" line | Same place in Your wallets | ✓ |
| Tokens (LEMU test token) | Under the ID card | ✓ |
| Rewards: "No rewards yet", "switched off", link to verified XP | Under Your wallets, as one line | ✓ |
| Portfolio, holdings, investments, items, history (demo) | Folds, unchanged | ✓ |
| `/my-assets` | Opens Items, scrolls to it, and keeps the Assets tab chosen | ✓ |

#### Practice trading /invest (layout only)

| Was | Now | Kept |
|---|---|---|
| Demo note, simulated alert, test budget check | Same order, line icons | ✓ |
| Trading simulator: trading, portfolio, analytics, alerts | In "Earlier ideas · archive", unchanged | ✓ |
| Back to your wallet | Bottom | ✓ |

#### Choosing a character: /avatar and /home

| Was | Now | Kept |
|---|---|---|
| "Who will you be?" over the 3D stage | Its own card under the stage; beside the room on a wide screen | ✓ |
| Empty stage behind the box | Aarav and Ananya stand on it as pictures until one is chosen | ✓ |
| Emoji faces and leaves | Small pictures of the four real characters | ✓ |
| Download note | In the choice card | ✓ |
| Lemurian linen, feminine and masculine, "Coming" | Same, with their real pictures. The note now says they are live in Lemuria Worlds | ✓ |
| Explore a world as a guest, Evolve | Under the choice in My room | ✓ |

#### Studio: World builder

| Was | Now | Kept |
|---|---|---|
| Title card: "Creation studio · concept only", World Builder, purpose | Compact intro; name is in the shell title row | ✓ |
| Residence concept aside + "Back to the residences" | Same, under the intro | ✓ |
| "How it works" fold (local-draft statement, four steps, "Go to layout editor") | Same fold, moved to the bottom | ✓ |
| Preview on foot, Go to save or reopen, object count | Above the stage; Preview on foot is the only gold button | ✓ |
| Walkthrough (status, Move N/S/W/E, Return to editor) | Same; Return is outline | ✓ |
| 3D stage | Same logic; on wide screens stretches to the editor's height | ✓ |
| Export layout JSON, Export concept GLB, Import layout, hints, notice | Under the stage, outline | ✓ |
| Layout editor: Undo, Redo, snap, help, World name, Asset type, Add, Place, Cancel placement, Selected asset, 4 sliders, Move, Duplicate, Remove, Reset | Beside the stage (below it under 1280 px), all kept | ✓ |
| Save/reopen fold: 10 templates and My worlds (all buttons and states) | Same fold | ✓ |
| Design ideas and community review fold | Same fold | ✓ |
| Import a 3D environment asset card (text, rights tick, file, info, remove, status) | Fold with the same title and a one-line summary | ✓ |
| AI production prompt fold | Same fold | ✓ |

#### Studio: Asset studio

| Was | Now | Kept |
|---|---|---|
| Title card: eyebrow, "Human & world asset studio", purpose | Intro (title row says "Asset briefs") + h2 with the same heading | ✓ |
| "No generator is called and no face photo is uploaded..." | Visible under the intro | ✓ |
| 4 brief cards with technical budget | 4 cards with a plain line; budget under "Technical targets" in the opened brief | ✓ |
| Brief title, prompt, Copy production prompt, notice | Opens in place under its card; Copy is gold | ✓ |
| Avatar brief open by default | Closed at start; "Start with the human brief" (gold) opens it | ✓ |
| Acceptance checklist and count | Same, always visible | ✓ |
| Preview existing licensed human models, Open World Builder | Bottom, outline | ✓ |

#### Studio: Projects

| Was | Now | Kept |
|---|---|---|
| Intro | Same | ✓ |
| Signed out: sentence + Sign in | Same sentence plus one line on what a project is for; Sign in gold | ✓ |
| Loading and error states | Same; empty list says "No projects yet. Choose New private project to start one." | ✓ |
| New private project, Reload list, proposal import, list, paging, note | Same; New private project gold | ✓ |
| Project editor | Same; submit gold, then "Open saved project" gold | ✓ |
| Project detail: navigation, edit, composers, tasks, journal, verified contribution | Same, kit buttons | ✓ |
| Earlier ideas: legacy map canvas + Open | Kit fold, same content | ✓ |
| Legacy canvas window.confirm (discard, delete) | useConfirm | ✓ |
| Legacy canvas everything else | Same; Save outline until a map is open; 44 px targets and labels added | ✓ |

#### Studio: Tools (/create)

| Was | Now | Kept |
|---|---|---|
| Intro | Same | ✓ |
| Also in Studio: 4 big cards | Compact row list, same links and descriptions | ✓ |
| Planned fold | Unchanged | ✓ |

#### Studio: Zomes

| Was | Now | Kept |
|---|---|---|
| Intro | Same text plus a plain first sentence on what a zome is | ✓ |
| MindForge card: Open Projects, Ask the built-in guide | Same; Open Projects gold | ✓ |
| Render card: Open World Builder | Same, outline | ✓ |
| Earlier ideas: modules, search, 10 zomes, Create Your Own Zome | Same, kit fold | ✓ |

#### Studio: Shared

| Was | Now | Kept |
|---|---|---|
| EarlierIdeas custom details (also /invest) | Kit Fold, same props, title and summary | ✓ |

#### Globe: Explore

| Was | Now | Kept |
|---|---|---|
| Intro: eyebrow, title, purpose | unchanged | ✓ |
| View tabs List / Map / Globe / Portal (gold when chosen) | same tabs, one row of 4 on a phone; chosen one is tinted | ✓ |
| Kind chips All / Place-based / Online / Worlds | one "Show" dropdown beside the search, same four values, same URL ?kind | ✓ |
| Search communities (placeholder "Search communities…") | same field and accessible name; placeholder shortened to "Search…" | ✓ |
| "Enter through the community portal" (list view only) | the one gold button, now under the controls in list, map and globe | ✓ |
| Propose a community or land partnership, Land atlas, Manage community cards (admin) | text links beside the gold button (list, map, globe) | ✓ |
| Heading "Regenerative communities" / "Communities with worlds" | unchanged | ✓ |
| Lemuria's seven worlds block (Worlds kind) | unchanged | ✓ |
| What the labels mean fold | unchanged | ✓ |
| Card: name, status and place, description | visible | ✓ |
| Card: "No site access authorized." | visible | ✓ |
| Card: mission, its worlds, source / attribution, website or portal link, regional missions | fold "More about it" inside the card | ✓ |
| Card: Open its card / Close its card (opens in place under the card) | unchanged | ✓ |
| More communities fold, Regional verified mission activity fold, Return to globe | unchanged | ✓ |
| Empty "No community matches. Try another kind or word." | same words plus button "Show all communities" (clears search and kind) | ✓ |
| Map, Globe, Online no place list, NASA credit | unchanged | ✓ |
| Start states of /explore, /communities, /worlds, /portal, ?view, ?kind | unchanged (presetFor not touched) | ✓ |

#### Globe: Virtual worlds (Worlds kind)

| Was | Now | Kept |
|---|---|---|
| Nine world cards and their buttons (gold) | same buttons, outlined; picture area lower (h-24) | ✓ |
| Search worlds, Load More / Show Less, planned and Coming Soon cards | unchanged | ✓ |
| "No world matches" | plus button "Clear search" | ✓ |

#### Globe: Community portal

| Was | Now | Kept |
|---|---|---|
| Header, progress bar, steps 1-4, all links, preview and not-joining notes | unchanged | ✓ |
| Chosen theme chip gold | tinted | ✓ |
| "No communities are published yet." | plus link "Propose a community" | ✓ |
| Join Lemuria (also on the community card): all words, calls, guards | unchanged; Join and dashboard buttons outlined; checkbox row 44 px | ✓ |

#### Globe: Community card (NodeDetail)

| Was | Now | Kept |
|---|---|---|
| Everything | unchanged; "Discover regional missions" is outlined when "Enter Lemuria Worlds" is already the gold button | ✓ |

#### Globe: Residences

| Was | Now | Kept |
|---|---|---|
| Intro, concept notice (word for word) | unchanged | ✓ |
| Ten residence cards | unchanged | ✓ |
| Chosen home below all ten cards on a phone | opens in place under its own card (below 1024 px), with a close button; tapping the card again closes it | ✓ |
| Oak Court open on arrival | still so on wide screens; below 1024 px nothing is open until tapped, or the address has ?residence= | ✓ |
| Home: number, name, character, concept plan, traits, systems, plan disclaimer | unchanged | ✓ |
| Guest text, Open in World Builder, Sign in | unchanged (kit buttons) | ✓ |
| Signed in: design idea box, Save private design idea, saving / saved / error states, Open Projects | unchanged (kit Field and Button) | ✓ |
| Walk the land, Learn the ideas, Reopen your designs and their links | unchanged | ✓ |

#### Globe: Land atlas

| Was | Now | Kept |
|---|---|---|
| Intro | unchanged | ✓ |
| Land research / Communities (gold when chosen) | same, chosen one tinted | ✓ |
| Select + globe | select above the globe, chosen area beside it (wide) or under it | ✓ |
| Area name and status line | unchanged | ✓ |
| Research area in Google Maps (link) | the gold button | ✓ |
| Google Earth link, Land research missions | text links under it | ✓ |
| Export CSV button | unchanged | ✓ |
| "Due diligence — all checks pending" + 8 checks | fold with that title and count 8 | ✓ |
| Community: name, status, description, View community directory | unchanged; the link is now the gold button | ✓ |
| Preview / published card note, "Exact acquisition leads…" note | unchanged | ✓ |
| Nothing chosen (blank) | "No area chosen / No community chosen. Choose a marker on the globe or in the list." | ✓ |

#### Globe: Propose a community

| Was | Now | Kept |
|---|---|---|
| Heading "Propose a community" + intro | intro is the page purpose; heading is on the state card | ✓ |
| Community directory link | button (gold only in preview, outlined otherwise) | ✓ |
| "Preview only — private applications are not connected." | same, plus "Nothing can be sent from this preview. You can still look at the communities." | ✓ |
| "Checking account…" | unchanged | ✓ |
| "Sign in to apply" link | gold button, plus "You need an account to send a proposal." | ✓ |
| Private application form: privacy text, 5 fields, consent, Submit for review, all messages | unchanged; fields use kit Field, name/region/type in one row on wide | ✓ |
| My applications / Private review queue, Withdraw, Accept for diligence, Decline, admin note | unchanged; Accept is outlined; a load error also has "Try again" (refetch) | ✓ |

#### Globe: front page and welcome (P2 part 3)

| Before | Now |
|---|---|
| Light intro, "Breathe in…", Skip | The same |
| Welcome box over a dimmed page | The same words, field and two choices in the page itself, under the globe (upright screens) or beside it (wide screens) |
| Search, regions, filters, place names | The same; they appear on landing |
| "Kept from earlier versions of Playground. Paul decides what stays." | "Kept from earlier versions of Playground." |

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

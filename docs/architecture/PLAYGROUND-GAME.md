# Playground: the game architecture (v1, 4 December 2026)

Paul approved this structure on 4 Dec 2026. Every agent, on Paul's side and Mark's, builds against it. When something here and an older doc disagree, this file wins.

## 1. The game in one paragraph
Playground is your **home and your phone**. You enter the game through Playground: you make your account, your ID, your wallet and your character. Then you go exploring.

Exploring is **community-based**. Each community is a **map**: a spatial world you walk into with your own character. There you meet people, take missions, earn rewards, invest, and join events.

Whatever you do in a community comes back to your Playground: missions, projects, rewards, tokens, items.

While you walk in any world, Playground is the phone in your pocket. You open it and it floats up as a holographic interface. From there you can open the globe, find another community, message people, post, check your wallet, then step into the next map.

Anyone can also **create**: their own maps, events, concerts, communities, even a real property opened as a community. And anyone can **plug in**: open-source modules (Zomes) that make their Playground do more.

Like PlayStation Home and Decentraland, but every person and every community is its **own node**.

## 2. The five layers
| Layer | What it is | Who owns it |
|---|---|---|
| 1. Identity | Account, Playground ID, wallet, profile. The first screen of the game: "create your Playground self". | Playground |
| 2. Character | One character per person, made once: body, Higher Self, looks, the 13 movements and face, inventory. Saved to the account. | Playground (the character kit) |
| 3. Home | Your own small walkable space, plus your "phone" (dashboard, missions, projects, social, wallet, settings, the globe). | Playground |
| 4. Maps | Each community's worlds, entered with the same character, full-screen inside Playground with the Playground bar on top. | Each community (Lemuria: lemuria-worlds) |
| 5. Reflection | What you do in a community comes back: membership, missions, projects, rewards, holdings, items. | The community ledger (Playground backend) |

**Every person and every community is a node.** Today the data lives in Supabase. Design every table and hook so that one person's data stays together, is owned by that person, and can be exported whole. That keeps the path open to Paul's target, which is agent-centric nodes on Holochain with Rust for the security-critical parts (the repo already has a Rust domain crate, `quests-domain`). When a person says "off", their data stays on their device. That is a design rule now, even before Holochain arrives.

### The character kit (layer 2)
- All character code lives **only in playground-app**, in one folder:
  - body loading (stock humans A and B, own GLB up to 20 MB, checked);
  - the rig;
  - Higher Self motion v5 (13 clips: Idle, Walk, Run, Wave, HeartGreeting, Meditation, Dance, Sit, Speak, Gesture, Listen, Smile, Blink);
  - face expressions;
  - generic outfits;
  - the walking controller;
  - inventory slots.
- **Mark's newest work moves into it:**
  - from lemuria-worlds: the walking controller (`SanctuaryJourney`, `GameArrival`), `HumanModel` with face, the outfit system (`wardrobe.ts`), and the PR #6 fixes (skeleton disposal, studio rollback);
  - from playground-app: the stock humans, pilot and motion.
- **lemuria-worlds uses the kit** as a pinned shared package, with a CI check that the copy matches. It keeps only Lemuria's own looks, such as the linen.
- **The character card:**
  - When you enter a community, Playground hands it a small character card: body id, Higher Self colours, outfit and item ids. No name, email or other personal data, so guests can play too.
  - Later this becomes "Sign in with Playground", which waits for Paul's Supabase step.
- **One studio, not two:**
  - Today "Create your Higher Self" changes only the simple 3D figure, and the Avatar studio shows the real human separately. That is wrong.
  - The Higher Self colours, outfit and look apply to the **real human body**, live, in one studio.
  - The Higher Self page itself becomes goals and practice: who you are becoming, not what you look like.

## 3. The journey
1. **First run:** Welcome, then create your Playground self: account (or guest), ID, wallet (devnet), character in the studio, Higher Self goals.
2. **Home:** you stand in your home space. Your phone shows Today: practice, open missions and projects, messages, your communities, your wallet.
3. **Explore:** open the globe (on the Home page, or holographic inside any world). Tap a community and its card **floats above the globe**: movable, with join, enter, missions and its feed.
4. **Enter:** "Enter Lemuria" opens its world full-screen inside Playground, with your character and the Playground bar on top (Home · Phone · Wallet · Missions).
5. **Act:** take a mission, join an event, post, invest. Each action lands in your projects, dashboard and wallet.
6. **Create:** build your own map, event or community, publish it, invite people, sell tickets, post jobs as missions.

## 4. The pages (one menu, one kit)
The menu keeps Paul's emoji icons. Every page uses the same night-gold organic kit and follows the person's theme. Each page has:
- a heading pattern (eyebrow, title, one line of purpose);
- Back and a breadcrumb at the top;
- a next step at the bottom.

Nothing is more than two taps from the Dashboard. A page always keeps its old URL; old URLs redirect.

| Page | What it is | Merges | Brings back from Paul's original (`playground-cosmos-view`) | Backend it needs |
|---|---|---|---|---|
| 🌍 Home (globe) | The interactive globe. A tapped community's card **floats above the globe**, movable, not a side panel. The globe stops turning while you touch or zoom. | — | the globe's original feel | U-05 data, communities |
| ☀️ Dashboard | **Today**: your Higher Self and evolution at a glance, today's practice, open missions and projects with progress bars, messages, your communities, wallet summary, one next step. | — | — | B-06, B-08, B-10 |
| 👤 Me | One section with tabs: **Character** (the studio), **Higher Self** (goals and practice), **Evolution** (gamified: XP, milestones, coloured charts by mission kind, completion bars, streaks, badges), **Profile & ID**. | Avatar, Higher Self, Connect (profile part), Progress, Account | Avatar ideas and functions of the original | B-06, B-09 |
| 🌱 Missions | Every mission shows **where it comes from** (community, Playground campaign, or personal), with filters by community, kind, reward and distance. Apply adds it to Dashboard and Projects. | Missions, My missions, Challenges | — | existing + B-10 |
| 📋 Projects | The organiser. Every mission you take, map you build or event you plan is a folder. Views: **folders**, **graph**, **sacred geometry**, **spatial calendar** (each day opens with its items; drag items in and out). Each project has a log, files, evidence and a "submit as done" button. | Projects | the original canvas organiser (615 lines) | B-10 |
| 🌎 Explore | One page for every community and world: list, map and globe views, kinds (place-based, online, worlds), each community's worlds. | Explore Worlds, Communities, Community portal | Explore Worlds' cards | communities, B-08 |
| 🔗 Connect | Your social home: profile, posts (text, images, video), real-time messages, and each community's own space (like a group: feed, channels, members, announcements), where communities self-organise and members follow along. Every person and community is its own node. | Create & Connect (social part), Connect | — | B-11 |
| 🏗️ Create | Build your own: a spatial map (stage, fire circle, woods…), an event (tickets, live stream, cameras, AR/VR/web), a community, or a **real property opened as a community** (APN, public records, goals, missions, collaborators, investors). Publish, invite, post jobs as missions. Tools sit inside, by what you make. | Create & Build, Creator Tools, World Builder, Asset Studio | Tools' list and vision (226 lines) | B-12, B-14 |
| 🧩 Zomes | Open-source plugins anyone can publish and anyone can add to their Playground. Paul's starting set, a manifest per zome, install and remove. | — | the original Zomes (187 lines) | B-13 |
| 👛 Wallet | Everything you hold and are part of: wallets (connect yours), tokens (Lemuria's LEMU as a community token, on devnet until Paul's go), community holdings and real-world assets, investments, rewards, items, history. | Wallet, Invest, My assets | **the original Wallet (690 lines) and Invest page (Live Trading, Portfolio, Analytics, Alerts, 396 lines)**, fed by real ledger data or clearly labelled demo, never fake balances shown as real | B-08 |
| ⚙️ Settings | A real settings page where every switch works: Profile, Make it yours (themes), Globe, Voice, Connections, Data and privacy (export, delete, "off means off"), Notifications, Zomes. | Settings | **everything in the original Settings**, de-duplicated against today's | B-07 |
| 💛 Help · 🛡️ Steward | Help for everyone; Steward only for stewards. | — | — | existing |

**Playground as the phone inside worlds:** the same pages in a compact holographic panel that opens over a world (globe, messages, wallet, missions), so you never leave the game to use them.

## 5. The key flows
**A mission, from start to reward:**
1. Lemuria posts a mission: "Cut the grass on the property".
2. I apply. It appears on my Dashboard as an open mission and as a folder in Projects, with all its information and tasks.
3. I do the work and log it in the project (hours, notes, before and after photos), by hand or later through my AI voice agent ("I cut the grass at Lemuria for 5 hours, here are the photos, mission done").
4. I submit. Lemuria receives it as a submitted job, and its steward checks it.
5. The project is marked completed. The reward arrives, and Dashboard, Projects and Wallet all show it.

**A musician's concert:**
1. Make a character.
2. In Create, build a map: woods, stage, fire circle.
3. Publish it and create an event with tickets.
4. Post jobs for helpers as missions with rewards.
5. On the night, perform live: cameras stream into the world, people join with their characters on web, phone, AR or VR, and it can run physical and virtual at the same time.

**A property owner:**
1. In Create, open the property as a community, tied to the real map (APN, public records).
2. Set goals and missions.
3. Invite collaborators, developers and investors.
4. People join and invest through Playground and receive membership or tokens as set up.

**This flow needs legal review before any real money or security token. Until Paul says go:**
- It is designed and built on devnet only.
- Every amount is labelled test or demo.
- No securities are offered.

**Earning:** tell anyone "get the app, make your account, and start earning". You can be a creator, help communities advance, invest, or all three. You can also bring your wallets in and keep them safe in a wallet only you control.

## 6. The design rules
- **Natural and organic, never technical:**
  - Paul's emoji icons, soft rounded shapes, gentle glows, warm serif headings, sentence case, the seed of life as ornament.
  - **Gamified where it helps:** XP, milestones, colour per mission kind, progress rings and bars, streaks and badges.
- **One kit:** one heading pattern, card, button set, empty state, floating card and holographic panel, all from the theme system (CSS variables), so every person's theme reaches every page.
- **Easy:**
  - every element says what it does;
  - tap targets of at least 44 px;
  - focus always visible;
  - every page works on a phone;
  - no page scrolls sideways.
- **Light:** it must run well on a machine without a graphics card. Measure the frame time before and after every 3D change.
- **Honest:** nothing shows a balance, reward or status that the backend cannot prove. Demo content is labelled as demo.

## 7. Who builds what
- **Paul's side** (this team and its sub-agents): every screen, the menu, the kit, the character kit and its studio, Home, the holographic phone, the in-Playground world frame.
- **Mark's GPT** (playground-app backend only): the B-tasks below, in order, each with RLS and tests, and a HANDOFF entry so Paul's side builds the screen.
- **Mark's Claude** (lemuria-worlds only): Lemuria's worlds and looks, built on the character kit and opened inside Playground.

### The backend queue (Mark's GPT)
| Id | What | Feeds |
|---|---|---|
| B-06 | Personal goals, daily practice, check-ins (no XP) | Me › Higher Self, Dashboard |
| B-07 | Interface preferences (themes) | Settings |
| B-08 | Community ledger: membership, missions, rewards, holdings (devnet), items | Wallet, Dashboard, Me |
| B-09 | Character record: the character card saved to the account, plus inventory | Me › Character, entering worlds |
| B-10 | Projects: a mission application becomes a project; logs, files, evidence, submit, the community's decision, reward | Projects, Dashboard, Missions |
| B-11 | Social: profiles, posts with media, real-time messages, community spaces (feeds, channels, members); data kept per person and per community | Connect |
| B-12 | Maps and events: user-published maps, events, tickets (devnet), jobs as missions | Create |
| B-13 | Zomes registry: plugin manifests, publish, install | Zomes |
| B-14 | Real-property communities: property record (APN, public source), goals; tokenization off until legal review and Paul's go | Create, Explore |

## 8. The build order (Paul's side)
1. **U-07, one Playground:** the kit on every page, navigation, the globe that stops when touched, more communities (place-based and online), Lemuria's worlds as cards, **the floating community card**, and **one Explore page**. In progress.
2. **C-01, character kit and one studio:**
   - the kit folder with Mark's newest work moved in;
   - one studio where Higher Self changes the real human;
   - saved per device until B-09;
   - Me with its four tabs, and Evolution gamified.
3. **C-02, Home and the phone:** a small walkable home with the character; the holographic phone panel.
4. **C-03, enter a community inside Playground:** the world frame with the Playground bar, and the character card handed to lemuria-worlds.
5. **P-01, Projects and Missions:** the organiser with folders, graph, sacred geometry and spatial calendar, and missions with their source (on B-10).
6. **W-01, Wallet and Settings:** the original Wallet and Invest brought back and unified (on B-08); every original setting brought back.
7. **S-01, Connect** (on B-11). **K-01, Create** (on B-12, B-14). **Z-01, Zomes** (on B-13).

Each step ends with screenshots of every page it touched (desktop and phone), the tests, the build, a PR, and a live check after merge.

## 9. Guardrails
- No secrets in code, PRs or the browser. Only the anon key goes to the client.
- Money stays on devnet with reward and finance flags off until Paul says go. **Real-world asset tokenization and any security or utility token offering need legal review first.**
- Open source by default, with each dependency's licence listed.
- Never remove a working feature of Paul's or Mark's. Restyle, merge, redirect.
- lemuria-life: draft PRs only, nothing merged before 12 December.

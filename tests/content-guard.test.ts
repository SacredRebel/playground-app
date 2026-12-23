import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';

// Paul's rule (round 4.2): nothing Paul or Mark put on a page is deleted. Content may move, fold
// into a tab or turn into a "Planned" tag, but these words stay on their page. If one goes, this fails.
// To move a line to another file, move it here too; to drop one, ask Paul first.
const KEEP:Record<string,string[]>={
 'src/pages/Avatar.tsx':['Avatar System · Avatar Creation Studio','Inventory','Items are coming with the community ledger.'],
 // The one character creator (2026-12-13): Mark's options and his linen humans stay on screen.
 'src/character/avatar-style.ts':['Subtle Lemurian','Temple attire','Gold pendant','Fine headband'],
 'src/components/avatar/CharacterStudio.tsx':['Lemurian linen · feminine','Lemurian linen · masculine','Save character','Create your Higher Self'],
 'src/components/avatar/AvatarStyleControls.tsx':['Not on real humans yet.'],
 'src/components/avatar/AvatarCreationMethods.tsx':['Portrait maker','Choose Creation Method','DiceBear','Replicate AI','AI-generated portraits','The Hive','High-quality AI art','Ready Player Me','3D game avatars','ModelsLab','Professional AI models'],
 'src/pages/Settings.tsx':["'voice', '🎙️', 'Voice'",'Voice agent','Enable voice agent','AI model','Microphone sensitivity','Voice language','Personality',
  'MetaMask and Phantom wallets','TradingView','ElevenLabs','Portfolio updates','New asset notifications',"'zomes', '🧩', 'Zomes'",'No Zomes added','Dark mode',
  'To delete your account itself'],
 'src/pages/Worlds.tsx':['Load More','Show Less','Coming Soon...','New worlds are being created','Playground Maps','Enter Portal'],
 'src/pages/Create.tsx':['Create & Connect','Make and link','Social Media Platforms','Facebook','Instagram','Twitter','LinkedIn','TikTok','Oomph Integration','Connect to Oomph',
  'Enhance your content creation with AI-powered tools','Content Creation Studio','AI Writing Assistant','Generate engaging content with AI','Design Studio',
  'Create visual content and graphics','Analytics Dashboard','Track performance across platforms'],
 'src/pages/Tools.tsx':['Creator tools','Software Tools','Hardware Tools','Coming soon'],
 'src/pages/Zomes.tsx':['Create Your Own Zome','Create Zome — Coming Soon'],
 'src/pages/Wallet.tsx':['Transfer / swap disabled','Send','Bridge','Mint an NFT — not available','Build a world','Plan an AI asset'],
 'src/pages/Invest.tsx':['Trading simulator','Order type','Market order','Limit order','Stop loss','Execute trade — disabled'],
 'src/pages/MemberDashboard.tsx':['Playground · Today','Your Playground dashboard',"Your Higher Self, today's practice, your missions and how you are evolving.",'Set up my profile','My character','Evolve'],
 'src/components/me/MePage.tsx':['My missions','Connect'],
 'src/pages/Missions.tsx':['Regenerative missions','Mission details','My missions','Draft — not open for acceptance','Steward editor'],
 'src/pages/MyMissions.tsx':['My missions & contributions','SectionNav kind="me"'],
 'src/pages/Projects.tsx':['>Settings<','Private projects','Open legacy map canvas','Create and resume your private work.'],
 // Mark's v29 work, merged into the frame in round 4.2 Part C.
 'src/pages/WorldBuilder.tsx':['Your first world in four steps','Preview on foot','Back to the residences'],
 'src/pages/Progress.tsx':['Independently verified contributions','No purchase required.'],
 'src/pages/Guide.tsx':['Your personal guide'],
 'src/lib/playground/navigation.ts':["'/guide'","'/pathways'","'/explore/black-mountain'","label:'Contribute'","label:'Evolve'"],
 'src/pages/Account.tsx':['Profile & ID','Your Playground identity'],
 'src/pages/Progress.tsx':['Your Higher Self evolution','Evolution'],
 'src/pages/WorldChallenges.tsx':['Teams & seasonal challenges'],
 'src/pages/LandAtlas.tsx':['Land discovery atlas'],
 'src/pages/Help.tsx':['Playground help and safety'],
 'src/pages/Style.tsx':['Playground style'],
 'src/pages/NotFound.tsx':['This page does not exist','World','Missions','Explore'],
 'src/components/kit/PageFooter.tsx':['Next step'],
 'src/components/kit/Page.tsx':['{eyebrow}'],
 'src/components/frame/AppFrame.tsx':['<PageFooter/>','aria-label="Back"'],
 'src/components/UniversalHeader.tsx':['Breadcrumb','aria-label="Back"'],
 'src/lib/playground/navigation.ts':["'Higher Self','✨'",'Help and safety',"'/home','My room'","'🏠','At home: your own space and your phone'","'/zomes','Zomes'","'/worlds','Worlds'","'/asset-studio','Asset studio'","'/invest','Practice trading'"],
};

describe('content guard: what was on a page stays on it',()=>{
 for(const [file,words] of Object.entries(KEEP))it(file,()=>{
  const src=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  for(const w of words)expect(src.includes(w),`${file} lost "${w}"`).toBe(true);
 });
 it('shows a dead control as a Planned tag, never as a disabled "Coming Soon" button',()=>{
  for(const file of ['src/pages/Create.tsx','src/pages/Tools.tsx','src/pages/Zomes.tsx','src/pages/Worlds.tsx','src/pages/Wallet.tsx'])
   expect(/<Button[^>]*disabled[^>]*>\s*Coming Soon/i.test(readFileSync(new URL('../'+file,import.meta.url),'utf8')),file).toBe(false);
 });
});

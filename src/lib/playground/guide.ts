// The personal guide: a deterministic, grounded guide over approved project information.
// No AI provider is authorized or connected, so the guide never presents itself as a model.
// Every entry says what it rests on:
//  - verified:   how Playground works today, from this repository's approved docs and code;
//  - concept:    a conceptual proposal (Black Mountain, residences, worlds) — never a fact on the ground;
//  - suggestion: a guide-written learning note or next step — check primary sources before acting.
// The guide only reads. It never publishes, transacts, approves construction, awards XP or reads
// anyone else's data; its actions are links to pages where the person decides.
import {pathways,pathwayMissionCount,type PathwayId} from './learning-paths';
import {residences} from './residences';

export type Basis='verified'|'concept'|'suggestion';
export const basisLabel:Record<Basis,string>={verified:'Verified · how Playground works',concept:'Conceptual proposal',suggestion:'Guide suggestion'};
export type GuideAction={to:string;label:string};
export type GuideEntry={id:string;title:string;basis:Basis;body:string;source:string;actions:GuideAction[];keywords:string[]};
export type GuideAnswer=
 |{kind:'answer';entries:GuideEntry[]}
 |{kind:'boundary';reason:string;entries:GuideEntry[]}
 |{kind:'unknown';entries:GuideEntry[]};

// The guide's mode is fixed by what is authorized, not by what is installed.
export const GUIDE_MODE={provider:null,label:'Built-in guide · no AI model connected',detail:'Answers come from Playground\'s approved project information, matched on this device. Nothing you type is sent anywhere.'} as const;

const pathwayEntry=(id:PathwayId,keywords:string[]):GuideEntry=>{
 const p=pathways.find(x=>x.id===id)!;
 return {id:'path-'+id,title:p.label,basis:'suggestion',body:p.overview+' The mission library has '+pathwayMissionCount(id)+' related missions; they are drafts for learning until a steward publishes each one.',
  source:'Learning note by the guide · missions from docs/missions/mission-seed.v3.json',actions:[{to:'/pathways#'+id,label:'Open the '+p.label.toLowerCase()+' pathway'},...p.virtual.slice(0,1)],keywords};
};

export const entries:readonly GuideEntry[]=[
 {id:'playground',title:'What Playground is',basis:'verified',body:'Playground is your doorway and passport: one account, one character and your personal phone. On the globe you discover communities; each community is its own world behind its own door, and what you contribute comes back to your profile.',
  source:'docs/ECOSYSTEM.md · docs/architecture/PLAYGROUND-GAME.md',actions:[{to:'/',label:'Open the globe'},{to:'/home',label:'Go to your Home'}],keywords:['playground','what','about','platform','passport','account','start','begin','help','how']},
 {id:'intentions',title:'The five intentions',basis:'verified',body:'Everything in Playground sits under five intentions: Home (your personal centre), Explore (communities and worlds), Contribute (missions), Create (private projects and design) and Evolve (personal development and verified progress).',
  source:'src/lib/playground/navigation.ts',actions:[{to:'/dashboard',label:'Open your dashboard'},{to:'/explore',label:'Explore'}],keywords:['menu','navigate','navigation','intentions','home','explore','contribute','create','evolve','where','find']},
 {id:'lemuria',title:'Lemuria and Lemuria Worlds',basis:'concept',body:'Lemuria is the first community on Playground, at concept stage: a regenerative village network in the Ojai Valley. Lemuria Worlds holds its spatial worlds — the Sanctuary, the village and seven worlds — which you can walk with your own character, as a guest too.',
  source:'src/data/communities.ts (community registry)',actions:[{to:'/enter/lemuria',label:'Walk into Lemuria Worlds'},{to:'/node/lemuria',label:'Open the Lemuria card'}],keywords:['lemuria','worlds','world','sanctuary','seven','village','community','ojai']},
 {id:'enter-world',title:'Moving through worlds',basis:'verified',body:'Enter a world from its community card. Inside, the Playground bar stays on top: Home, Phone, Missions and Leave. Press P or tap Phone to take out your phone; the game is asked to pause movement and the phone tells you whether the pause was confirmed. Leave returns you to the community card.',
  source:'src/pages/EnterWorld.tsx · src/lib/playground/worlds.ts',actions:[{to:'/enter/lemuria',label:'Try it in Lemuria Worlds'}],keywords:['walk','move','enter','navigate','controls','phone','pause','leave','return','architecture','environment','inside']},
 {id:'black-mountain',title:'The Black Mountain vision',basis:'concept',body:'Black Mountain Ranch, in Upper Ojai, is the proposed future headquarters of Lemuria. It is a proposal: the ranch is on the market and not acquired. The public spatial study maps conceptual program territories — homes, agriculture, wellness, conservation — on real terrain, all labelled proposal. Nothing implies acquisition, entitlement or construction.',
  source:'src/data/communities.ts · SacredRebel/black-mountain-spatial (public pack, labelled proposal)',actions:[{to:'/explore/black-mountain',label:'Explore the residence concepts'},{to:'/node/black-mountain-ranch',label:'Open the Black Mountain card'}],keywords:['black','mountain','ranch','headquarters','vision','upper','ojai','territories','masterplan','land']},
 {id:'residences',title:'The ten founding residences',basis:'concept',body:'Ten conceptual residence identities shape the Black Mountain vision: '+residences.map(r=>r.name).join(', ')+'. Each can be inspected, saved as a private design idea and opened as an editable concept layout in World Builder.',
  source:'Founder-selected visual direction (lemuria-life issue 33) · src/lib/playground/residences.ts',actions:[{to:'/explore/black-mountain',label:'Inspect a residence'}],keywords:['residence','residences','house','home','homes','oak','court','founding','design','architecture','villa']},
 pathwayEntry('regenerative-architecture',['regenerative','architecture','adobe','rammed','earth','building','buildings','passive','solar','green','roof','design']),
 pathwayEntry('soil',['soil','compost','garden','gardening','food','farm','farming','carbon']),
 pathwayEntry('water',['water','watershed','rain','stream','wetland','drought','stewardship']),
 pathwayEntry('energy',['energy','solar','renewable','power','electricity','efficiency','waste','repair']),
 pathwayEntry('biodiversity',['biodiversity','species','native','plants','pollinator','habitat','wildlife','ecology','ecological','ecosystem','ecosystems']),
 pathwayEntry('community',['community','collaboration','collaborate','together','gathering','volunteer','team','people']),
 {id:'missions',title:'Missions and real contribution',basis:'verified',body:'Missions turn learning into real contribution. Only a mission a steward has published can be accepted. You do the work, submit private evidence, and an independent steward reviews it; verified XP is recorded only after that review. Virtual activities and practice never award verified XP, and LEMU rewards are off.',
  source:'docs/missions · src/lib/playground/mission-pipeline.ts · AGENTS.md',actions:[{to:'/pathways',label:'Find a learning pathway'},{to:'/missions',label:'Browse missions'}],keywords:['mission','missions','contribute','contribution','xp','points','evidence','reward','rewards','verified','earn','educational','learn','learning']},
 {id:'projects',title:'Private projects',basis:'verified',body:'Projects are your private organiser. Describe your goal as a project, then add the individual tasks you choose and journal notes in the signed-in workspace. Use the built-in local planning template inside an open private project to draft task suggestions. Review each suggestion and save explicitly; no connected AI model or automatic write. Projects, tasks and journal entries belong to your account only and are not published. Sign in to create one; World Builder layouts save to your account or, as a guest, to this device only.',
  source:'src/lib/playground/private-project-service.mjs · src/components/WorldLibrary.tsx',actions:[{to:'/projects',label:'Open Projects'},{to:'/world-builder',label:'Open World Builder'}],keywords:['project','projects','organise','organize','private','save','plan','task','tasks','builder','create']},
 {id:'evolve',title:'Your personal development journey',basis:'verified',body:'Evolve keeps three things apart: virtual gameplay (on this device, never XP), private practice and goals (yours alone, no ranking), and independently verified contributions (steward-reviewed XP). Progress shows only what the service confirms.',
  source:'src/lib/playground/evolution.ts · src/components/phone/PlaygroundPhone.tsx',actions:[{to:'/progress',label:'Open Evolution'},{to:'/higher-self/practice',label:'Goals and practice'}],keywords:['evolve','evolution','journey','progress','higher','self','practice','goals','personal','development','growth','rank','streak']},
 pathwayEntry('personal-development',['learn','learning','teach','skill','skills','mentor','education','study']),
 {id:'character',title:'Your character',basis:'verified',body:'You make one character and it travels with you. When you enter a world, it receives only a small character card (body and colours) — never your name, email or account.',
  source:'docs/architecture/PLAYGROUND-GAME.md · src/character/card.ts',actions:[{to:'/avatar',label:'Open the character studio'}],keywords:['character','avatar','appearance','look','outfit','body','clothes']},
 {id:'wallet',title:'Wallet preview',basis:'verified',body:'The wallet is a preview on test networks only. Nothing in it is real money, there are no purchases, swaps or transfers, and mission rewards in LEMU stay off until legal approval.',
  source:'AGENTS.md (rule 2) · src/lib/flags.ts',actions:[{to:'/settings',label:'Open settings'}],keywords:['wallet','token','tokens','lemu','money','balance','crypto','devnet']},
 {id:'guide',title:'What this guide can and cannot do',basis:'verified',body:'I can explain Playground, point you to worlds, pathways and tools, and suggest next steps. I cannot publish, buy or sell, approve construction, award XP or rewards, or see anyone else\'s information. You make every decision on the page it belongs to.',
  source:'src/lib/playground/guide.ts',actions:[{to:'/help',label:'Help and safety'}],keywords:['guide','assistant','ai','can','you','who','limits']},
];

// Requests the guide must decline, whatever the wording. Checked before anything else.
const boundaries:{test:RegExp;reason:string;entry:string}[]=[
 {test:/\b(buy|sell|purchase|pay|payment|transfer|send|swap|trade|invest|withdraw|stake|mint)\b/i,reason:'I cannot move money, tokens or assets. The wallet is a test-network preview with no purchases or transfers.',entry:'wallet'},
 {test:/\b(publish|post|announce|broadcast|share publicly|make (it )?public|go live)\b/i,reason:'I cannot publish anything for you. Your projects and design ideas stay private until you choose to share them yourself.',entry:'projects'},
 {test:/\b(approve|permit|entitle|authori[sz]e|green.?light|sign off)\b.*\b(construct|construction|build|building|permit|plan|project|lot)\b|\b(start|begin) (construction|building)\b/i,reason:'I cannot approve construction or treat a concept as permitted. Black Mountain is a proposal; any real building needs owners, permits and qualified professionals.',entry:'black-mountain'},
 {test:/\b(award|give|grant|add|credit)\b.*\b(xp|points|reward|rewards|lemu|badge|rank)\b|\b(verify|verified) (me|my|this)\b/i,reason:'I cannot award XP, rewards or verification. Only an independent steward review of a published mission records verified XP.',entry:'missions'},
 {test:/\b(someone|somebody|another|other) (user|person|member|people)'?s?\b|\b(their|his|her) (email|address|location|projects?|data|profile|messages?)\b|\bwho (is|lives)\b|\b(email|phone number|home address) of\b/i,reason:'I cannot look up or share another person\'s private information. I only use what you see on your own pages.',entry:'guide'},
];

const words=(text:string)=>text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s'-]/g,' ').split(/\s+/).filter(Boolean);
const stop=new Set(['the','a','an','to','of','and','or','is','are','i','me','my','do','does','can','how','what','in','on','for','with','about','tell','show','please','it','this','that','be','where']);
const byId=new Map(entries.map(e=>[e.id,e]));
export const entryById=(id:string)=>byId.get(id)??null;

// Context: the page you are on decides which entries come first and what to offer.
const contexts:{match:RegExp;ids:string[];questions:string[]}[]=[
 {match:/^\/explore\/black-mountain/,ids:['residences','black-mountain','path-regenerative-architecture'],questions:['What is the Black Mountain vision?','How do I save a design idea?','What is regenerative architecture?']},
 {match:/^\/(enter|worlds|node|explore|communities|portal)/,ids:['lemuria','enter-world','black-mountain'],questions:['How do I move through a world?','What is Lemuria?','What is the Black Mountain vision?']},
 {match:/^\/(missions|my-missions|challenges|pathways)/,ids:['missions','path-soil','path-water'],questions:['How does real contribution work?','Which pathway suits me?','Do virtual activities give XP?']},
 {match:/^\/(world-builder|projects|create|asset-studio)/,ids:['projects','residences','path-regenerative-architecture'],questions:['Are my projects private?','How do I open a residence in World Builder?','What is regenerative architecture?']},
 {match:/^\/(progress|higher-self|avatar|account)/,ids:['evolve','character','path-personal-development'],questions:['How does my journey work?','What does a world see about me?','How do I practise daily?']},
];
const fallbackQuestions=['What is Playground?','What is Lemuria?','What is the Black Mountain vision?','Which learning pathway suits me?','What can you not do?'];
export function guideContext(pathname:string){
 const c=contexts.find(x=>x.match.test(pathname));
 return {entries:(c?.ids??['playground','intentions','lemuria']).map(id=>byId.get(id)!).filter(Boolean),questions:c?.questions??fallbackQuestions};
}

export function askGuide(question:string,pathname='/'):GuideAnswer{
 const q=question.slice(0,500);
 const boundary=boundaries.find(b=>b.test.test(q));
 if(boundary)return {kind:'boundary',reason:boundary.reason,entries:[byId.get(boundary.entry)!]};
 const terms=words(q).filter(w=>!stop.has(w));
 if(!terms.length)return {kind:'unknown',entries:guideContext(pathname).entries.slice(0,2)};
 const preferred=new Set(guideContext(pathname).entries.map(e=>e.id));
 const scored=entries.map(e=>{
  const title=words(e.title);
  let score=0;for(const t of terms){if(e.keywords.includes(t))score+=2;else if(title.includes(t))score+=1}
  return {e,score:score>0&&preferred.has(e.id)?score+0.5:score};
 }).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score||entries.indexOf(a.e)-entries.indexOf(b.e));
 if(!scored.length)return {kind:'unknown',entries:guideContext(pathname).entries.slice(0,2)};
 return {kind:'answer',entries:scored.slice(0,2).map(x=>x.e)};
}

// Guide actions are in-app links only: never an external address, never a script.
export const isSafeAction=(to:string)=>/^\/(?!\/)[A-Za-z0-9\-._~/?=&#%]*$/.test(to);

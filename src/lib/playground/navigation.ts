import {matchPath} from 'react-router-dom';

// The one list of pages (blueprint 162, package P1). Everything that names a page reads it: the side menu, the phone's
// bottom bar and menu sheet, the tabs on top, the dashboard's links and the footer.
// Five places: Globe, You, Wallet, Missions, Studio (+ Steward for staff); Help sits beside them.
// Every page is a tab of one place, or one of its `more` pages (an older address or a page inside a tab).
// The routes stay as they are, a tab is a link. `match` lists every route the tab stands for.
// Each tab's icon is its own inside its place, so on a phone the icon alone says which page it is (johny, 23 Dec).
// `finance` marks a tab that exists only while the finance pages are switched on (test network only).
export type Tab={to:string;label:string;emoji:string;detail:string;match?:string[];finance?:boolean};
export type MenuItem={path:string;label:string;detail:string;emoji:string};
export type PlaceId='world'|'community'|'me'|'wallet'|'missions'|'studio'|'steward';
export type Place={id:PlaceId;label:string;emoji:string;to:string;detail:string;tabs:Tab[];more?:MenuItem[];match?:string[];staff?:boolean};

const tab=(to:string,label:string,emoji:string,detail:string,match?:string[],finance?:boolean):Tab=>({to,label,emoji,detail,match,finance});
const page=(path:string,label:string,emoji:string,detail:string):MenuItem=>({path,label,detail,emoji});
export const PLACES:Place[]=[
 {id:'world',label:'Globe',emoji:'🌍',to:'/',detail:'The globe of communities',match:['/node/:id'],tabs:[
  tab('/','Globe','🌍','The globe of communities'),
  tab('/explore','Explore','🧭','Every community, world and collaborative project',['/explore','/worlds','/communities','/portal','/land-atlas','/community-applications']),
  tab('/explore/black-mountain','Black Mountain residences','⛰️','Inspect conceptual architecture'),
],
  more:[page('/land-atlas','Land atlas','🗺️','Explore places and proposals'),page('/community-applications','Propose a community','📝','Put a community on the globe'),page('/worlds','Worlds','🪐','Explore, showing worlds to walk into'),page('/communities','Communities','🏡','Explore, showing every community card')]},
 {id:'me',label:'You',emoji:'👤',to:'/dashboard',detail:'Your character, profile and progress',tabs:[
  tab('/dashboard','Overview','☀️','Your next step and your missions'),
  tab('/home','My room','🏠','At home: your own space and your phone'),
  tab('/avatar','Character','🧍','Create your avatar, choose your path, refine your look'),
  tab('/higher-self/practice','Higher Self','✨','Your Higher Self, goals and practice',['/higher-self/practice','/higher-self']),
  tab('/progress','Earned','🏅','Verified contributions, XP, skills and badges'),
  tab('/account','Profile','🪪','Name, picture, sign-in and privacy',['/account','/connect','/privacy']),
  tab('/settings','Settings','⚙️','Look, globe and data')],
  more:[page('/connect','Connect','💬','Contacts and private messages, when enabled')]},
 {id:'wallet',label:'Wallet',emoji:'👛',to:'/my-assets',detail:'Your ID, test balance and assets',tabs:[
  tab('/wallet','Wallet','👛','Test network only',undefined,true),
  tab('/my-assets','Assets','💎','What you hold'),
  tab('/invest','Practice trading','📈','Trading simulator, practice only',undefined,true)]},
 {id:'missions',label:'Missions',emoji:'🌱',to:'/missions',detail:'Real-world tasks',tabs:[
  tab('/missions','Library','🌱','Find meaningful actions and submit real-world contributions',['/missions','/missions/:id','/my-missions','/pathways']),
  tab('/challenges','Teams & seasons','🏆','Teams and seasons',['/challenges','/challenges/:id','/team/:id'])],
  more:[page('/my-missions','Mine','📋','Accepted missions, evidence and independent reviews'),page('/pathways','Pathways','🚶','From learning to real regeneration'),page('/guide','Guide','💡','Ask about Playground and its worlds')]},
 {id:'studio',label:'Studio',emoji:'🏗️',to:'/world-builder',detail:'Make worlds and projects',tabs:[
  tab('/world-builder','World','🏗️','Design concept layouts and prepare AI asset prompts',['/world-builder','/asset-studio']),
  tab('/projects','Projects','🗺️','Your project maps'),
  tab('/create','Tools','🛠️','Learning and creative tools, planned ones too',['/create','/tools','/zomes'])],
  more:[page('/asset-studio','Asset studio','🎨','Briefs for a world\'s assets'),page('/zomes','Zomes','🧩','Holochain modules')]},
 {id:'steward',label:'Steward',emoji:'🛡️',to:'/steward-review',detail:'Running Playground',staff:true,match:['/steward-review','/mission-editor','/community-admin','/challenge-admin'],tabs:[],
  more:[page('/steward-review','Review','🛡️','Evidence waiting for a decision'),page('/mission-editor','Missions','✍️','Write and edit missions'),page('/community-admin','Communities','🏡','Community cards'),page('/challenge-admin','Seasons','🏆','Teams and seasons')]},
];
// Help stands beside the places in the side menu and on the phone's bottom bar.
export const HELP={path:'/help',label:'Help',emoji:'💛',detail:'Help and safety'};
// A place's tabs as a person sees them (finance tabs only while the finance pages are on).
export const tabsOf=(p:Place,finance:boolean)=>p.tabs.filter(t=>finance||!t.finance);
// Wallet opens on the wallet itself when it exists.
export const placeHome=(p:Place,finance:boolean)=>p.id==='wallet'&&finance?'/wallet':p.to;

// One name per page, for pages that are not a tab of their own.
export const PAGE_NAMES:Record<string,string>={
 '/explore':'Explore','/worlds':'Worlds','/communities':'Communities','/portal':'Join a community','/land-atlas':'Land atlas',
 '/community-applications':'Propose a community','/missions/:id':'Mission','/challenges/:id':'Season','/team/:id':'Team',
 '/higher-self/practice':'Goals and practice','/home':'My room','/connect':'Messages','/wallet':'Wallet','/invest':'Practice trading',
 '/asset-studio':'Asset briefs','/guide':'Personal guide','/pathways':'Learning pathways','/explore/black-mountain':'Black Mountain residences','/zomes':'Zomes','/help':'Help','/steward-review':'Steward','/mission-editor':'Steward','/community-admin':'Steward','/challenge-admin':'Steward','/privacy':'Privacy','/style':'Style',
};
export const isStaff=(role:string|null)=>role==='steward'||role==='admin';
const hit=(pattern:string,pathname:string)=>Boolean(matchPath({path:pattern,end:true},pathname));
const tabMatches=(t:Tab,pathname:string)=>(t.match??[t.to]).some(p=>hit(p,pathname));

// Where a page sits: its place, its tab and its one name.
export function placeOf(pathname:string){
 const path=pathname.replace(/\/+$/,'')||'/';
 for(const place of PLACES){
  const t=place.tabs.find(x=>tabMatches(x,path));
  if(t||(place.match??[]).some(p=>hit(p,path))){
   const named=Object.keys(PAGE_NAMES).find(p=>hit(p,path));
   return {place,tab:t??null,name:named?PAGE_NAMES[named]:t?.label??place.label};
  }
 }
 const named=Object.keys(PAGE_NAMES).find(p=>hit(p,path));
 return {place:null,tab:null,name:named?PAGE_NAMES[named]:'Page not found'};
}

// The places a person sees in the rail (Steward for staff only).
export const placesFor=(role:string|null)=>PLACES.filter(p=>!p.staff||isStaff(role));

// Mark's five intentions. In the phone's menu each one stands under the name of the place it leads to.
export const drawerIntentions:{path:string;label:string}[]=[{path:'/home',label:'Home'},{path:'/explore',label:'Explore'},{path:'/missions',label:'Contribute'},{path:'/create',label:'Create'},{path:'/progress',label:'Evolve'}];
export type MenuGroup={id:PlaceId;label:string;emoji:string;items:MenuItem[]};
// Every page a place holds, by name: its tabs, then its other addresses. The phone's menu and the dashboard's "All of Playground"
// show it, so every page that ever had a menu entry is one tap away (docs/plans/P1-SHELL.md).
export function menu(role:string|null,finance:boolean):MenuGroup[]{
 return placesFor(role).filter(p=>finance||p.id!=='wallet').map(p=>({id:p.id,label:p.label,emoji:p.emoji,
  items:[...tabsOf(p,finance).map(t=>page(t.to,t.label,t.emoji,t.detail)),...(p.more??[])]}));
}
const ALL=PLACES.flatMap(p=>[...p.tabs.map(t=>page(t.to,t.label,t.emoji,t.detail)),...(p.more??[])]);
// A link row picked from the one list, in the given order; a second value gives the link its own words.
export const pick=(...rows:[path:string,label?:string][]):MenuItem[]=>rows.map(([path,label])=>{const i=ALL.find(x=>x.path===path);if(!i)throw Error('Not in the page list: '+path);return label?{...i,label}:i});
export const footerLinks=[{path:'/help',label:'Help and safety'},{path:'/privacy',label:'Privacy'}];
// Every page's one next step, shown at the foot of the page (kept word for word from before the frame).
export type Step={to:string;label:string;emoji:string};
const NEXT:Record<string,Step>={
 '/home':{to:'/missions',label:'Take a mission',emoji:'🌱'},
 '/guide':{to:'/explore/black-mountain',label:'Explore the Black Mountain residences',emoji:'⛰️'},
 '/pathways':{to:'/missions',label:'Browse missions',emoji:'🌱'},
 '/explore/black-mountain':{to:'/world-builder',label:'Shape a residence in World Builder',emoji:'🏗️'},
 '/dashboard':{to:'/missions',label:'Choose a mission',emoji:'🌱'},
 '/avatar':{to:'/explore',label:'Walk into a community',emoji:'🏡'},
 '/higher-self':{to:'/avatar',label:'Try your character',emoji:'👤'},
 '/higher-self/practice':{to:'/missions',label:'Practise with a mission',emoji:'🌱'},
 '/account':{to:'/higher-self',label:'Shape your Higher Self',emoji:'✨'},
 '/connect':{to:'/explore',label:'Meet a community',emoji:'🏡'},
 '/progress':{to:'/missions',label:'Take the next mission',emoji:'🌱'},
 '/settings':{to:'/avatar',label:'Dress your avatar',emoji:'👤'},
 '/wallet':{to:'/missions',label:'Earn through missions',emoji:'🌱'},
 '/invest':{to:'/wallet',label:'Back to your wallet',emoji:'👛'},
 '/steward-review':{to:'/mission-editor',label:'Edit missions',emoji:'📋'},
 '/missions':{to:'/my-missions',label:'See your missions',emoji:'📋'},
 '/missions/:id':{to:'/my-missions',label:'See your missions',emoji:'📋'},
 '/my-missions':{to:'/progress',label:'See how you are evolving',emoji:'✨'},
 '/mission-editor':{to:'/steward-review',label:'Review contributions',emoji:'🛡️'},
 '/challenges':{to:'/missions',label:'Choose a mission',emoji:'🌱'},
 '/challenges/:id':{to:'/my-missions',label:'See your missions',emoji:'📋'},
 '/team/:id':{to:'/my-missions',label:'See your missions',emoji:'📋'},
 '/challenge-admin':{to:'/challenges',label:'See the challenges',emoji:'🏆'},
 '/explore':{to:'/missions',label:'Choose a mission',emoji:'🌱'},
 '/communities':{to:'/missions',label:'Choose a mission',emoji:'🌱'},
 '/portal':{to:'/missions',label:'Choose a mission',emoji:'🌱'},
 '/node/:id':{to:'/portal',label:'Enter through the community portal',emoji:'🏡'},
 '/community-applications':{to:'/explore',label:'See the communities',emoji:'🏡'},
 '/community-admin':{to:'/explore',label:'See the communities',emoji:'🏡'},
 '/land-atlas':{to:'/explore',label:'See the communities',emoji:'🏡'},
 '/worlds':{to:'/explore',label:'Find your community',emoji:'🏡'},
 '/create':{to:'/world-builder',label:'Build a world',emoji:'🏗️'},
 '/world-builder':{to:'/asset-studio',label:'Plan its assets',emoji:'🎨'},
 '/asset-studio':{to:'/world-builder',label:'Back to your world',emoji:'🏗️'},
 '/projects':{to:'/world-builder',label:'Build a world',emoji:'🏗️'},
 '/zomes':{to:'/projects',label:'Open your projects',emoji:'📋'},
 '/help':{to:'/dashboard',label:'Back to your overview',emoji:'☀️'},
 '/privacy':{to:'/help',label:'Help and safety',emoji:'💛'},
};
// The route pattern a path belongs to (null for an unknown page).
export function placeKey(pathname:string){
 const path=pathname.replace(/\/+$/,'')||'/';
 const known=[...Object.keys(NEXT),...Object.keys(PAGE_NAMES),...PLACES.flatMap(p=>[p.to,...(p.match??[]),...p.tabs.flatMap(t=>[t.to,...(t.match??[])])])];
 return known.find(k=>hit(k,path))??null;
}
export const nextStepFor=(pathname:string)=>{const path=pathname.replace(/\/+$/,'')||'/';const k=Object.keys(NEXT).find(p=>hit(p,path));return k?NEXT[k]:null};
// The link row on My missions.
export const personalLinks=pick(['/account'],['/higher-self/practice'],['/connect'],['/avatar'],['/my-missions','My missions'],['/progress','Evolution']);

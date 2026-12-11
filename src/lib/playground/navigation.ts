import {matchPath} from 'react-router-dom';

// The six places of Playground (PLAN-round4-structure.md). Each place takes in the old pages as tabs;
// the routes stay as they are this round, a tab is a link. `match` lists every route the tab stands for.
export type Tab={to:string;label:string;emoji:string;detail:string;match?:string[]};
export type PlaceId='world'|'community'|'missions'|'me'|'studio'|'steward';
export type Place={id:PlaceId;label:string;emoji:string;to:string;detail:string;tabs:Tab[];match?:string[];staff?:boolean};

const tab=(to:string,label:string,emoji:string,detail:string,match?:string[]):Tab=>({to,label,emoji,detail,match});
export const PLACES:Place[]=[
 {id:'world',label:'World',emoji:'🌍',to:'/',detail:'The globe of communities',tabs:[],
  match:['/','/node/:id','/explore','/worlds','/communities','/portal','/land-atlas','/community-applications']},
 {id:'missions',label:'Missions',emoji:'🌱',to:'/missions',detail:'Real-world tasks',tabs:[
  tab('/missions','Library','🌱','Every mission you can take',['/missions','/missions/:id']),
  tab('/my-missions','Mine','📋','What you accepted and sent'),
  tab('/challenges','Teams & seasons','🏆','Teams and seasons',['/challenges','/challenges/:id','/team/:id'])]},
 {id:'me',label:'Me',emoji:'👤',to:'/dashboard',detail:'You, in one place',tabs:[
  tab('/dashboard','Today','☀️','Your next step and your missions',['/dashboard','/higher-self/practice']),
  tab('/avatar','Character','🧍','Your character',['/avatar','/home','/higher-self']),
  tab('/account','Profile','🪪','Name, picture and sign-in',['/account','/connect']),
  tab('/progress','Earned','✨','XP, skills and badges',['/progress','/wallet','/invest','/my-assets']),
  tab('/settings','Settings','⚙️','Look, globe and data')]},
 {id:'studio',label:'Studio',emoji:'🏗️',to:'/world-builder',detail:'Make worlds and projects',tabs:[
  tab('/world-builder','World','🏗️','Lay out a world in 3D',['/world-builder','/asset-studio']),
  tab('/projects','Projects','📋','Your project maps'),
  tab('/create','Tools','🛠️','The planned tools',['/create','/tools','/zomes'])]},
 {id:'steward',label:'Steward',emoji:'🛡️',to:'/steward-review',detail:'Running Playground',staff:true,tabs:[
  tab('/steward-review','Review','🛡️','Evidence waiting for a decision'),
  tab('/mission-editor','Missions','✍️','Write and edit missions'),
  tab('/community-admin','Communities','🏡','Community cards'),
  tab('/challenge-admin','Seasons','🏆','Teams and seasons')]},
];

// One name per page, for pages that are not a tab of their own.
export const PAGE_NAMES:Record<string,string>={
 '/explore':'Explore','/worlds':'Worlds','/communities':'Communities','/portal':'Join a community','/land-atlas':'Land atlas',
 '/community-applications':'Propose a community','/missions/:id':'Mission','/challenges/:id':'Season','/team/:id':'Team',
 '/higher-self/practice':'Goals and practice','/home':'At home','/connect':'Messages','/wallet':'Wallet','/invest':'Practice trading',
 '/asset-studio':'Asset briefs','/zomes':'Zomes','/help':'Help','/privacy':'Privacy','/style':'Style',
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

// Paul's drawer (More on a phone): the places and their tabs, one name each, no duplicates.
export type MenuItem={path:string;label:string;detail:string;emoji:string};
export type MenuGroup={label:string|null;items:MenuItem[]};
export function menu(role:string|null,finance:boolean):MenuGroup[]{
 return placesFor(role).map(p=>{
  const items:MenuItem[]=p.tabs.length?p.tabs.map(t=>({path:t.to,label:t.label,detail:t.detail,emoji:t.emoji})):[{path:p.to,label:p.label,detail:p.detail,emoji:p.emoji},{path:'/explore',label:'Explore',detail:'Every community and world as a list',emoji:'🧭'}];
  if(p.id==='me'&&finance)items.push({path:'/wallet',label:'Wallet',detail:'Test network only',emoji:'👛'});
  return {label:p.tabs.length?p.label:null,items};
 });
}
export const footerLinks=[{path:'/help',label:'Help'},{path:'/privacy',label:'Privacy'}];

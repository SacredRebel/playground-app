export type Destination={path:string;label:string;detail:string;icon:'globe'|'user'|'leaf'|'worlds'|'projects'|'wallet'|'shield'|'settings'};
export function destinations(role:string|null,finance:boolean):Destination[]{
 const primary:Destination[]=[
 {path:'/',label:'Globe',detail:'Discover communities across Earth',icon:'globe'},
 {path:'/dashboard',label:'Dashboard',detail:'Identity, avatar and evolution',icon:'user'},
 {path:'/missions',label:'Missions',detail:'Contribute to the real world',icon:'leaf'},
 {path:'/explore',label:'Explore',detail:'Every community and world',icon:'worlds'},
 {path:'/world-builder',label:'Create & build',detail:'Design worlds and collaborate',icon:'projects'}];
 if(finance)primary.push({path:'/wallet',label:'Wallet',detail:'Test network only',icon:'wallet'});
 if(role==='steward'||role==='admin')primary.push({path:'/steward-review',label:'Steward',detail:'Review and manage contributions',icon:'shield'});
 primary.push({path:'/settings',label:'Settings',detail:'Make Playground yours',icon:'settings'});return primary;
}
export const personalLinks=[{path:'/account',label:'Profile'},{path:'/higher-self',label:'Higher Self'},{path:'/connect',label:'Connect'},{path:'/avatar',label:'Avatar System'},{path:'/my-missions',label:'My missions'},{path:'/progress',label:'Evolution'}];
export const worldLinks=[{path:'/explore',label:'Explore'},{path:'/land-atlas',label:'Land atlas'},{path:'/challenges',label:'Challenges'}];
// The one menu: Paul's original eight destinations merged with the platform list, no duplicates.
export type MenuItem={path:string;label:string;detail:string;emoji:string};
export type MenuGroup={label:string|null;items:MenuItem[]};
export function menu(role:string|null,finance:boolean):MenuGroup[]{
 const item=(path:string,label:string,detail:string,emoji:string):MenuItem=>({path,label,detail,emoji});
 const more:MenuItem[]=[];
 if(finance)more.push(item('/wallet','Wallet','Test network only','👛'));
 if(role==='steward'||role==='admin')more.push(item('/steward-review','Steward','Review and manage contributions','🛡️'));
 more.push(item('/settings','Settings','Make Playground yours','⚙️'));
 return [
 {label:'HOME',items:[item('/home','Home','Your own space and phone','🏠'),item('/guide','Personal guide','Ask about Playground and its worlds','🧭'),item('/dashboard','Dashboard','Your day and next step','☀️'),item('/avatar','Avatar System','Your character and its movements','👤'),item('/account','My account','Your profile and privacy choices','🔒')]},
 {label:'EXPLORE',items:[item('/explore','Explore','Discover communities and worlds','🌎'),item('/','Globe Home','Discover communities across Earth','🌍'),item('/explore/black-mountain','Black Mountain residences','Inspect conceptual architecture','⛰️'),item('/connect','Connect','People and contacts','🔗'),item('/land-atlas','Land atlas','Explore places and proposals','🗺️')]},
 {label:'CONTRIBUTE',items:[item('/missions','Missions','Contribute to the real world','🌱'),item('/pathways','Learning pathways','From learning to real regeneration','🌿'),item('/my-missions','My missions','Follow your contributions and reviews','📋'),item('/challenges','Challenges','Explore community campaigns','🏆')]},
 {label:'CREATE',items:[item('/create','Create & Connect','Projects, worlds and tools','🔗'),item('/projects','Projects','Your projects and boards','📋'),item('/world-builder','Create & build','Design worlds and collaborate','🏗️'),item('/create#tools','Tools','Builder tools, inside Create','🛠️'),item('/zomes','Zomes','Holochain modules','🧩')]},
 {label:'EVOLVE',items:[item('/progress','Evolution','Play, practice and verified contributions','✨'),item('/higher-self/practice','Goals and practice','Reflect and develop daily','🌅')]},
 {label:'More',items:more}];
}
// Every page's place in Playground: its label, the page above it, and one next step.
// Paths with ":id" match one dynamic segment. Root of every breadcrumb is Playground (the globe home).
export type Step={to:string;label:string;emoji:string};
export type Place={label:string;parent?:string;next:Step;staff?:boolean;finance?:boolean};
export const ROOT={to:'/',label:'Playground'};
export const places:Record<string,Place>={
 '/home':{label:'Home',next:{to:'/missions',label:'Take a mission',emoji:'🌱'}},
 '/guide':{label:'Personal guide',parent:'/home',next:{to:'/explore/black-mountain',label:'Explore the Black Mountain residences',emoji:'⛰️'}},
 '/dashboard':{label:'Dashboard',next:{to:'/missions',label:'Choose a mission',emoji:'🌱'}},
 '/avatar':{label:'Avatar System',parent:'/dashboard',next:{to:'/explore',label:'Walk into a community',emoji:'🏡'}},
 '/higher-self':{label:'Higher Self',parent:'/dashboard',next:{to:'/avatar',label:'Try your character',emoji:'👤'}},
 '/higher-self/practice':{label:'Goals and practice',parent:'/dashboard',next:{to:'/missions',label:'Practise with a mission',emoji:'🌱'}},
 '/account':{label:'Profile',parent:'/dashboard',next:{to:'/higher-self',label:'Shape your Higher Self',emoji:'✨'}},
 '/connect':{label:'Connect',parent:'/dashboard',next:{to:'/explore',label:'Meet a community',emoji:'🏡'}},
 '/progress':{label:'Evolution',parent:'/dashboard',next:{to:'/missions',label:'Take the next mission',emoji:'🌱'}},
 '/settings':{label:'Settings',parent:'/dashboard',next:{to:'/avatar',label:'Dress your avatar',emoji:'👤'}},
 '/wallet':{label:'Wallet',parent:'/dashboard',finance:true,next:{to:'/missions',label:'Earn through missions',emoji:'🌱'}},
 '/invest':{label:'Trading simulator',parent:'/wallet',finance:true,next:{to:'/wallet',label:'Back to your wallet',emoji:'👛'}},
 '/steward-review':{label:'Steward review',parent:'/dashboard',staff:true,next:{to:'/mission-editor',label:'Edit missions',emoji:'📋'}},
 '/missions':{label:'Missions',next:{to:'/my-missions',label:'See your missions',emoji:'📋'}},
 '/pathways':{label:'Learning pathways',parent:'/missions',next:{to:'/missions',label:'Browse missions',emoji:'🌱'}},
 '/missions/:id':{label:'Mission',parent:'/missions',next:{to:'/my-missions',label:'See your missions',emoji:'📋'}},
 '/my-missions':{label:'My missions',parent:'/missions',next:{to:'/progress',label:'See how you are evolving',emoji:'✨'}},
 '/mission-editor':{label:'Mission editor',parent:'/missions',staff:true,next:{to:'/steward-review',label:'Review contributions',emoji:'🛡️'}},
 '/challenges':{label:'Challenges',parent:'/missions',next:{to:'/missions',label:'Choose a mission',emoji:'🌱'}},
 '/challenges/:id':{label:'Campaign',parent:'/challenges',next:{to:'/my-missions',label:'See your missions',emoji:'📋'}},
 '/team/:id':{label:'Team',parent:'/challenges',next:{to:'/my-missions',label:'See your missions',emoji:'📋'}},
 '/challenge-admin':{label:'Challenge administration',parent:'/challenges',staff:true,next:{to:'/challenges',label:'See the challenges',emoji:'🏆'}},
 '/explore':{label:'Explore',next:{to:'/missions',label:'Choose a mission',emoji:'🌱'}},
 '/explore/black-mountain':{label:'Black Mountain residences',parent:'/explore',next:{to:'/world-builder',label:'Shape a residence in World Builder',emoji:'🏗️'}},
 '/communities':{label:'Communities',parent:'/explore',next:{to:'/missions',label:'Choose a mission',emoji:'🌱'}},
 '/portal':{label:'Community portal',parent:'/explore',next:{to:'/missions',label:'Choose a mission',emoji:'🌱'}},
 '/node/:id':{label:'Community',parent:'/communities',next:{to:'/portal',label:'Enter through the community portal',emoji:'🏡'}},
 '/community-applications':{label:'Propose a community',parent:'/communities',next:{to:'/explore',label:'See the communities',emoji:'🏡'}},
 '/community-admin':{label:'Community administration',parent:'/communities',staff:true,next:{to:'/explore',label:'See the communities',emoji:'🏡'}},
 '/land-atlas':{label:'Land atlas',parent:'/communities',next:{to:'/explore',label:'See the communities',emoji:'🏡'}},
 '/worlds':{label:'Worlds',parent:'/explore',next:{to:'/explore',label:'Find your community',emoji:'🏡'}},
 '/create':{label:'Create & Connect',next:{to:'/world-builder',label:'Build a world',emoji:'🏗️'}},
 '/world-builder':{label:'Create & build',parent:'/create',next:{to:'/asset-studio',label:'Plan its assets',emoji:'🎨'}},
 '/asset-studio':{label:'Asset studio',parent:'/world-builder',next:{to:'/world-builder',label:'Back to your world',emoji:'🏗️'}},
 '/projects':{label:'Projects',parent:'/create',next:{to:'/world-builder',label:'Build a world',emoji:'🏗️'}},
 '/zomes':{label:'Zomes',parent:'/create',next:{to:'/projects',label:'Open your projects',emoji:'📋'}},
 '/help':{label:'Help and safety',next:{to:'/dashboard',label:'Back to your dashboard',emoji:'☀️'}},
 '/privacy':{label:'Privacy',parent:'/help',next:{to:'/help',label:'Help and safety',emoji:'💛'}},
};
export function placeKey(pathname:string){
 const path=pathname.replace(/\/+$/,'')||'/';
 if(places[path])return path;
 const seg=path.split('/');
 return Object.keys(places).find(k=>{const ks=k.split('/');return ks.length===seg.length&&ks.every((s,i)=>s===':id'?!!seg[i]:s===seg[i])})??null;
}
// Playground › … › this page. `name` labels a dynamic page (a community's name).
export function crumbsFor(pathname:string,name?:string){
 const key=placeKey(pathname);if(!key)return [ROOT];
 const chain:{to:string;label:string}[]=[];
 for(let k:string|undefined=key,to=pathname;k;to=places[k].parent??'',k=places[k].parent)chain.unshift({to,label:k===key&&name?name:places[k].label});
 return [ROOT,...chain];
}
export const nextStepFor=(pathname:string)=>{const k=placeKey(pathname);return k?places[k].next:null};
// Links shown on every page's footer (one tap from anywhere, the dashboard included).
export const footerLinks=[{path:'/help',label:'Help and safety'},{path:'/privacy',label:'Privacy'}];

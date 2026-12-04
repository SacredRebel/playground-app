export type Destination={path:string;label:string;detail:string;icon:'globe'|'user'|'leaf'|'worlds'|'projects'|'wallet'|'shield'|'settings'};
export function destinations(role:string|null,finance:boolean):Destination[]{
 const primary:Destination[]=[
 {path:'/',label:'Globe',detail:'Discover communities across Earth',icon:'globe'},
 {path:'/dashboard',label:'Dashboard',detail:'Identity, avatar and evolution',icon:'user'},
 {path:'/missions',label:'Missions',detail:'Contribute to the real world',icon:'leaf'},
 {path:'/communities',label:'Communities',detail:'Discover community cards and websites',icon:'worlds'},
 {path:'/world-builder',label:'Create & build',detail:'Design worlds and collaborate',icon:'projects'}];
 if(finance)primary.push({path:'/wallet',label:'Wallet',detail:'Test network only',icon:'wallet'});
 if(role==='steward'||role==='admin')primary.push({path:'/steward-review',label:'Steward',detail:'Review and manage contributions',icon:'shield'});
 primary.push({path:'/settings',label:'Settings',detail:'Make Playground yours',icon:'settings'});return primary;
}
export const personalLinks=[{path:'/account',label:'Profile'},{path:'/higher-self',label:'Higher Self'},{path:'/connect',label:'Connect'},{path:'/avatar',label:'Avatar System'},{path:'/my-missions',label:'My missions'},{path:'/progress',label:'Evolution'}];
export const worldLinks=[{path:'/worlds',label:'Worlds'},{path:'/communities',label:'Communities'},{path:'/land-atlas',label:'Land atlas'},{path:'/challenges',label:'Challenges'}];
// The one menu: Paul's original eight destinations merged with the platform list, no duplicates.
export type MenuItem={path:string;label:string;detail:string;emoji:string};
export type MenuGroup={label:string|null;items:MenuItem[]};
export function menu(role:string|null,finance:boolean):MenuGroup[]{
 const create:MenuItem[]=[{path:'/projects',label:'Projects',detail:'Your projects and boards',emoji:'📋'},{path:'/create',label:'Create & Connect',detail:'Make and link things together',emoji:'🔗'},{path:'/world-builder',label:'Create & build',detail:'Design worlds and collaborate',emoji:'🏗️'},{path:'/tools',label:'Tools',detail:'Builder tools',emoji:'🛠️'},{path:'/zomes',label:'Zomes',detail:'Holochain modules',emoji:'🧩'}];
 const end:MenuItem[]=[];
 if(finance)end.push({path:'/wallet',label:'Wallet',detail:'Test network only',emoji:'👛'});
 if(role==='steward'||role==='admin')end.push({path:'/steward-review',label:'Steward',detail:'Review and manage contributions',emoji:'🛡️'});
 end.push({path:'/settings',label:'Settings',detail:'Make Playground yours',emoji:'⚙️'});
 return [{label:null,items:[{path:'/',label:'Globe Home',detail:'Discover communities across Earth',emoji:'🌍'},{path:'/dashboard',label:'Dashboard',detail:'Today: your self, missions and evolution',emoji:'☀️'},{path:'/missions',label:'Missions',detail:'Contribute to the real world',emoji:'🌱'},{path:'/avatar',label:'Avatar System',detail:'Your character and its movements',emoji:'👤'},{path:'/worlds',label:'Explore Worlds',detail:'Community worlds to visit',emoji:'🌎'},{path:'/communities',label:'Communities',detail:'The community directory',emoji:'🏡'}]},{label:'Create',items:create},{label:null,items:end}];
}
// Personal pages drawn in the night/gold shell (prefix match).
export const nightPaths=['/dashboard','/missions','/my-missions','/higher-self','/progress','/account','/connect','/communities','/challenges','/steward-review','/mission-editor','/settings','/avatar','/portal','/team'];
export const isNightPath=(p:string)=>nightPaths.some(n=>p===n||p.startsWith(n+'/'));

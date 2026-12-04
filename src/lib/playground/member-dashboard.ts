export const memberSections=[
 {id:'higher-self',title:'My Higher Self',detail:'Create your avatar, choose your path and refine your appearance.',path:'/higher-self'},
 {id:'world',title:'Connect',detail:'Manage contacts and private communications when enabled.',path:'/connect'},
 {id:'missions',title:'Missions',detail:'Find meaningful actions and submit real-world contributions.',path:'/missions'},
 {id:'my-missions',title:'My contributions',detail:'Track accepted missions, evidence and independent reviews.',path:'/my-missions'},
 {id:'earth',title:'Globe',detail:'Explore the community directory.',path:'/'},
 {id:'build',title:'Progress',detail:'See verified contributions and badges.',path:'/progress'},
 {id:'studio',title:'World Builder',detail:'Design concept layouts and prepare AI asset prompts.',path:'/world-builder'},
 {id:'community',title:'Communities & teams',detail:'Find communities and collaborative projects.',path:'/communities'},
 {id:'learning',title:'Learning & tools',detail:'Explore existing learning and creative tools.',path:'/create#tools'},
 {id:'account',title:'Account & privacy',detail:'Manage your private profile and account settings.',path:'/account'}
] as const;
// The dashboard's quick links: with the menu, the footer and the sections above, every page is at most two taps away.
export function quickLinks(finance:boolean){const l=[{path:'/communities',label:'Discover communities',emoji:'🏡'},{path:'/world-builder',label:'Create my world',emoji:'🏗️'},{path:'/connect',label:'Connect inbox',emoji:'🔗'},{path:'/asset-studio',label:'Asset studio',emoji:'🎨'},{path:'/land-atlas',label:'Land atlas',emoji:'🗺️'},{path:'/community-applications',label:'Propose a community',emoji:'🌱'}];if(finance)l.push({path:'/invest',label:'Trading simulator',emoji:'📈'});return l}
export function reviewSections(role:string|null){return role==='admin'?[{title:'Steward review',path:'/steward-review'},{title:'Community administration',path:'/community-admin'},{title:'Challenge administration',path:'/challenge-admin'},{title:'Private applications',path:'/community-applications'}]:role==='steward'?[{title:'Steward review',path:'/steward-review'}]:[]}
export function accountReturn(search:string){return new URLSearchParams(search).get('next')==='dashboard'?'/dashboard':'/account'}

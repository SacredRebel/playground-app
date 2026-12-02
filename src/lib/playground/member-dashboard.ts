export const memberSections=[
 {id:'higher-self',title:'My Higher Self',detail:'Create your avatar, choose your path and refine your appearance.',path:'/higher-self'},
 {id:'world',title:'World Portal & chat',detail:'Walk through Lemurian gardens and opt in to experimental social rooms.',path:'/world-portal'},
 {id:'missions',title:'Missions',detail:'Find meaningful actions and submit real-world contributions.',path:'/missions'},
 {id:'my-missions',title:'My contributions',detail:'Track accepted missions, evidence and independent reviews.',path:'/my-missions'},
 {id:'earth',title:'Future Earth',detail:'Explore communities and proposed regenerative developments.',path:'/worlds/future-earth'},
 {id:'build',title:'Build Future Earth',detail:'Connect virtual projects to physical development stages.',path:'/build-future-earth'},
 {id:'studio',title:'World Builder',detail:'Design concept layouts and prepare AI asset prompts.',path:'/world-builder'},
 {id:'community',title:'Communities & teams',detail:'Find communities and collaborative projects.',path:'/communities'},
 {id:'learning',title:'Learning & tools',detail:'Explore existing learning and creative tools.',path:'/tools'},
 {id:'account',title:'Account & privacy',detail:'Manage your private profile and account settings.',path:'/account'}
] as const;
export function reviewSections(role:string|null){return role==='admin'?[{title:'Steward review',path:'/steward-review'},{title:'Community administration',path:'/community-admin'},{title:'Challenge administration',path:'/challenge-admin'},{title:'Private applications',path:'/community-applications'}]:role==='steward'?[{title:'Steward review',path:'/steward-review'}]:[]}
export function accountReturn(search:string){const next=new URLSearchParams(search).get('next');return next==='dashboard'?'/dashboard':next==='sanctuary'?'/worlds/lemurian-sanctuary':next==='play'?'/world-portal':'/account'}

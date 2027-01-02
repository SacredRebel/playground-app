import {pick} from './navigation';
// The dashboard's quick links, taken from the one page list (navigation.ts). Its "All of Playground" shows the whole list.
export const quickLinks=(finance:boolean)=>pick(['/communities','Discover communities'],['/world-builder','Create my world'],['/connect','Connect inbox'],['/asset-studio'],['/land-atlas'],['/community-applications'],...(finance?[['/invest','Trading simulator'] as [string,string]]:[]));
export function reviewSections(role:string|null){return role==='admin'?[{title:'Steward review',path:'/steward-review'},{title:'Community administration',path:'/community-admin'},{title:'Challenge administration',path:'/challenge-admin'},{title:'Private applications',path:'/community-applications'}]:role==='steward'?[{title:'Steward review',path:'/steward-review'}]:[]}
export function accountReturn(search:string){return new URLSearchParams(search).get('next')==='dashboard'?'/dashboard':'/account'}

import {stockAvatars} from './stock-avatars';
import {gardenResources,type GardenState} from './garden-challenge';
import {activities,type PlayState} from './world-activities';
export type StarterChoice='aarav'|'ananya'|'stylized';
export function validStarter(v:unknown):v is StarterChoice{return v==='stylized'||stockAvatars.some(a=>a.id===v)}
export function starterKey(scope:string){return 'playground:starter:v1:'+scope}
export function readStarter(storage:Pick<Storage,'getItem'>,scope:string):StarterChoice|null{try{const v=storage.getItem(starterKey(scope));return validStarter(v)?v:null}catch{return null}}
export function writeStarter(storage:Pick<Storage,'setItem'>,scope:string,choice:StarterChoice){if(!validStarter(choice))return false;try{storage.setItem(starterKey(scope),choice);return true}catch{return false}}
export function canEnterStarter(choice:StarterChoice|null,loadedId:string|undefined,loading:boolean){return !loading&&choice!==null&&(choice==='stylized'||choice===loadedId)}
export function nextObjective(garden:GardenState,progress:Record<string,PlayState>){
 const r=gardenResources(garden);
 if(r.restored<3)return {title:'Restore the living garden',detail:r.seeds?'Walk west to a marked plot and plant a seed. Water seeded plots to restore them.':'Water the remaining seeded plots.',completed:r.restored,total:3};
 const next=activities.find(a=>!progress[a.id]?.complete);
 if(next)return {title:next.title,detail:'Find the matching golden portal and complete its learning activity.',completed:activities.filter(a=>progress[a.id]?.complete).length,total:activities.length};
 return {title:'Take regeneration into the real world',detail:'Sanctuary practice complete. Open a real mission field kit; verified contributions are reviewed separately.',completed:activities.length,total:activities.length};
}

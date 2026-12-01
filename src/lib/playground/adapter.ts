import type {PlaygroundAdapter,MissionDetail,Filters,MissionRef,MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import seed from '../../../docs/missions/mission-seed.v3.json';
import {backend} from './client';
export type {PlaygroundAdapter,MissionDetail,MissionRef,Filters,MissionSummary};
type Draft = typeof seed.missions[number];
function detail(m:Draft):MissionDetail{
 return {...m,difficulty:m.difficulty as MissionDetail['difficulty'],status:'draft',rewardMode:'xp_only',rewardOfferId:null,steps:'steps' in m?m.steps as string[]:[],evidenceRequirements:'evidenceRequirements' in m?m.evidenceRequirements as string[]:[],safetyNotes:'safetyNotes' in m?String(m.safetyNotes):m.safety,accessibilityNotes:'accessibilityNotes' in m?String(m.accessibilityNotes):'Accessibility review pending.',capacity:null,endsAt:null};
}
function page<T>(items:T[],f:Filters){const offset=Math.max(0,Number(f.cursor)||0),limit=Math.min(50,Math.max(1,f.limit||12));return {items:items.slice(offset,offset+limit),nextCursor:offset+limit<items.length?String(offset+limit):null}}
export function filterMissions(items:MissionSummary[],f:Filters){return items.filter(m=>(!f.search||m.title.toLowerCase().includes(f.search.toLowerCase()))&&(!f.category||m.category===f.category)&&(!f.difficulty||m.difficulty===f.difficulty)&&(!f.maxMinutes||m.expectedMinutes<=f.maxMinutes))}
const unavailable=async():Promise<never>=>{throw new Error('Preview is read-only. No active mission or reward is available.')};
export const PreviewAdapter:PlaygroundAdapter={
 async listMissions(f){return page(filterMissions(seed.missions.map(detail).filter(m=>!f.regionScope||m.regionScope===f.regionScope),f),f)},
 async getMission(ref){const m=seed.missions.find(x=>x.id===ref.id&&x.version===ref.version);if(!m)throw new Error('Mission not found');return detail(m)},
 getMyMissions:unavailable,acceptMission:unavailable,submitEvidence:unavailable,getProgress:unavailable,getRewardStatus:unavailable
};
async function rpc<T>(name:string,args:Record<string,unknown>={}):Promise<T>{if(!backend)throw new Error('Backend unavailable');const {data,error}=await backend.rpc(name,args);if(error)throw error;if(data===null)throw Error('Published mission unavailable');return data as T}
export const SupabaseAdapter:PlaygroundAdapter={
 listMissions:f=>rpc('list_missions',{p_filters:f}),getMission:r=>rpc('get_mission',{p_ref:r}),
 getMyMissions:cursor=>rpc('my_missions',{p_cursor:cursor??null}),
 acceptMission:(r,k)=>rpc('accept_mission',{p_ref:r,p_key:k}),
 submitEvidence:(i,v,e,k)=>rpc('submit_evidence',{p_instance:i,p_revision:v,p_evidence:e,p_key:k}),
 getProgress:()=>rpc('get_progress'),getRewardStatus:i=>rpc('get_reward_status',{p_instance:i})
};
// No automatic fallback from a configured backend to pretend-live data.
// Until the Phase 3 publishing gate is approved, deliberately use the draft-only catalog in every environment.
export const adapter=backend?SupabaseAdapter:PreviewAdapter;
export const isPreview=!backend;
export const categories=[...new Set(seed.missions.map(m=>m.category))];

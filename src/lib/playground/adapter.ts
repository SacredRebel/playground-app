import seed from "../../../docs/missions/mission-seed.v3.json";
import type {PlaygroundAdapter,MissionDetail,MissionRef,Filters,MissionSummary} from "../../../docs/missions/adapter-contract.v1";
type Draft = (typeof seed.missions)[number];
const drafts=seed.missions as Draft[];
export const categories=[...new Map(drafts.map(m=>[m.category,m.categoryLabel])).entries()];
function summary(m:Draft):MissionSummary {return {id:m.id,version:m.version,title:m.title,category:m.category,difficulty:m.difficulty as MissionSummary["difficulty"],expectedMinutes:m.expectedMinutes,xp:m.xp,status:"draft",rewardMode:"xp_only",rewardOfferId:null};}
export const previewAdapter:PlaygroundAdapter={
 async listMissions(f:Filters){const query=(f.search??"").trim().toLowerCase();const filtered=drafts.filter(m=>(!query||(m.title+" "+m.categoryLabel+" "+m.successCriteria).toLowerCase().includes(query))&&(!f.category||m.category===f.category)&&(!f.difficulty||m.difficulty===f.difficulty)&&(!f.maxMinutes||m.expectedMinutes<=f.maxMinutes)&&(!f.regionScope||m.regionScope===f.regionScope));const n=Number(f.cursor??0);const offset=Number.isSafeInteger(n)&&n>=0?n:0;const limit=Math.max(1,Math.min(24,f.limit??12));return {items:filtered.slice(offset,offset+limit).map(summary),nextCursor:offset+limit<filtered.length?String(offset+limit):null};},
 async getMission(ref:MissionRef):Promise<MissionDetail>{const m=drafts.find(x=>x.id===ref.id&&x.version===ref.version);if(!m)throw Error("Mission not found");return {...summary(m),steps:"steps" in m?m.steps:[],successCriteria:m.successCriteria,evidenceRequirements:"evidenceRequirements" in m?m.evidenceRequirements:[],safetyNotes:"safetyNotes" in m?m.safetyNotes:m.safety,requiredPermissions:m.requiredPermissions,accessibilityNotes:"accessibilityNotes" in m?m.accessibilityNotes:"Accessibility details require steward review.",regionScope:m.regionScope,capacity:null,endsAt:null};},
 async getMyMissions(){throw Error("Participation is not active in preview");},
 async acceptMission(){throw Error("Draft missions cannot be accepted");},
 async submitEvidence(){throw Error("Evidence submission is not active in preview");},
 async getProgress(){throw Error("Verified progress is not available in preview");},
 async getRewardStatus(){return {state:"not_eligible",offerId:null,approvedBaseUnits:null,mint:null,network:null,finalizedSignature:null};}
};
export const previewCount=drafts.length;

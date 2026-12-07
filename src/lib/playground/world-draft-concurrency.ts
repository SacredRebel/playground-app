import {validWorldId,type SavedWorld} from './world-library';
import {cleanDraft,validateDraft,type Draft} from './world-builder';
export type AccountWorld=SavedWorld&{updatedAt:string};
export function parseAccountWorld(row:unknown,uid:string):AccountWorld|null{
 if(!row||typeof row!=='object')return null;
 const r=row as Record<string,unknown>;
 if(r.owner_id!==uid||typeof r.id!=='string'||!validWorldId(r.id)||typeof r.updated_at!=='string'||!Number.isFinite(Date.parse(r.updated_at))||!validateDraft(r.layout))return null;
 return {id:r.id,updatedAt:r.updated_at,layout:cleanDraft(r.layout)};
}
export type WorldSavePlan={kind:'create';id:string;layout:Draft;expected:null}|{kind:'update';id:string;layout:Draft;expected:string}|{kind:'conflict'}|{kind:'recovery'};
// Only the revision of the account copy actually opened may authorize an edit.
// A device draft with a coincident UUID must not overwrite an account copy.
export function planWorldSave(id:string,layout:Draft,expected:string|null,loaded:AccountWorld[]|null):WorldSavePlan{
 if(!validWorldId(id)||!validateDraft(layout)||!loaded)return {kind:'recovery'};
 const current=loaded.find(r=>r.id===id);
 if(expected===null)return current?{kind:'conflict'}:{kind:'create',id,layout:cleanDraft(layout),expected:null};
 if(!current||current.updatedAt!==expected)return {kind:'conflict'};
 return {kind:'update',id,layout:cleanDraft(layout),expected};
}

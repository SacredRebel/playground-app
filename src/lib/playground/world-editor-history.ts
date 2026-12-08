import {cleanDraft,validateDraft,type Draft,type Piece} from './world-builder';

export type DraftHistory={past:Draft[];present:Draft;future:Draft[]};
const LIMIT=40;
export const beginHistory=(draft:Draft):DraftHistory=>({past:[],present:cleanDraft(draft),future:[]});
// Allow transient empty title in the editor, but do not relax save/export validation.
export function recordEdit(h:DraftHistory,next:Draft):DraftHistory{
 if(JSON.stringify(h.present)===JSON.stringify(next))return h;
 if(!validateDraft({...next,name:next.name.trim()?next.name:'Untitled'}))return h;
 return {past:[...h.past,h.present].slice(-LIMIT),present:next,future:[]};
}
export function undoEdit(h:DraftHistory):DraftHistory{
 if(!h.past.length)return h;
 return {past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future].slice(0,LIMIT)};
}
export function redoEdit(h:DraftHistory):DraftHistory{
 if(!h.future.length)return h;
 return {past:[...h.past,h.present].slice(-LIMIT),present:h.future[0],future:h.future.slice(1)};
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function groundPosition(x:number,z:number,snap:boolean):{x:number;z:number}|null{
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>15||Math.abs(z)>15)return null;
 const step=snap?1:.1;
 return {x:Math.round(x/step)*step,z:Math.round(z/step)*step};
}
export function duplicatePiece(d:Draft,sourceId:string,id:string):Draft{
 const p=d.pieces.find(q=>q.id===sourceId);
 if(!p||d.pieces.length>=40||d.pieces.some(q=>q.id===id)||!(/^[a-z0-9-]{1,64}$/).test(id))return d;
 // Prefer a nearby clear position rather than dropping onto the original.
 const distance=3*p.scale+1;
 const offsets=[[distance,0],[-distance,0],[0,distance],[0,-distance]];
 for(const [dx,dz] of offsets){
  const pos=groundPosition(p.x+dx,p.z+dz,true);
  if(pos&&d.pieces.every(q=>Math.hypot(q.x-pos.x,q.z-pos.z)>1.5*(q.scale+p.scale))){
   return {...d,pieces:[...d.pieces,{...p,...pos,id}]};
  }
 }
 return d;
}
export function transformPiece(p:Piece,patch:Partial<Pick<Piece,'x'|'z'|'rotation'|'scale'>>):Piece{
 const result={...p,...patch};
 if(![result.x,result.z,result.rotation,result.scale].every(Number.isFinite))return p;
 return {...result,x:clamp(result.x,-15,15),z:clamp(result.z,-15,15),rotation:clamp(result.rotation,-180,180),scale:clamp(result.scale,.5,2)};
}

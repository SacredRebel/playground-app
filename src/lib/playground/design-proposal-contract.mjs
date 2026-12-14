// V19 review-only local design intent. No network, persistence, Blender, auth or publication authority.
// codec MUST be the existing world-builder validateDraft/cleanDraft; ctx is trusted editor state, never model input.
export function parseDesignIntent(input) {
 if(typeof input!=='string'||input.length>256||/[\r\n\u0000-\u001f]/.test(input))return null;
 const s=input.trim().toLowerCase(),num='(-?\\d{1,3}(?:\\.\\d{1,3})?)';
 let m;
 if((m=s.match(new RegExp('^add (?:a )?(home|garden|water(?: feature)?|temple|learning(?: pavilion)?) at '+num+'\\s*,\\s*'+num+'$')))){
  return {operation:'add',kind:m[1].split(' ')[0],x:Number(m[2]),z:Number(m[3])};
 }
 if((m=s.match(new RegExp('^move selected(?: object)? to '+num+'\\s*,\\s*'+num+'$'))))return {operation:'move',x:Number(m[1]),z:Number(m[2])};
 if((m=s.match(new RegExp('^rotate selected(?: object)? to '+num+' degrees$'))))return {operation:'rotate',rotation:Number(m[1])};
 if((m=s.match(new RegExp('^scale selected(?: object)? to '+num+'$'))))return {operation:'scale',scale:Number(m[1])};
 if(/^remove selected(?: object)?$/.test(s))return {operation:'remove'};
 return null;
}

export function parseDesignProposal(json) {
 if(typeof json!=='string'||json.length>1024)return null;
 let q;try{q=JSON.parse(json)}catch{return null}
 if(!q||Object.getPrototypeOf(q)!==Object.prototype||typeof q.operation!=='string')return null;
 const fields={add:['kind','x','z'],move:['x','z'],rotate:['rotation'],scale:['scale'],remove:[]};
 if(!Object.hasOwn(fields,q.operation)||Object.keys(q).length!==fields[q.operation].length+1||fields[q.operation].some(k=>!Object.hasOwn(q,k)))return null;
 const n=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 if(q.operation==='add'&&!['home','garden','water','temple','learning'].includes(q.kind))return null;
 if(['add','move'].includes(q.operation)&&(!n(q.x,-15,15)||!n(q.z,-15,15)))return null;
 if(q.operation==='rotate'&&!n(q.rotation,-180,180))return null;
 if(q.operation==='scale'&&!n(q.scale,.5,2))return null;
 return Object.freeze(q);
}

export function bindDesignPreview(proposalJson,ctx,codec) {
 const fail=()=>({kind:'unavailable'});
 const q=parseDesignProposal(proposalJson);
 const ident=v=>typeof v==='string'&&v.length>0&&v.length<=128&&!/[\u0000-\u001f]/.test(v);
 const valid=c=>c&&c.canEdit===true&&ident(c.workspaceId)&&ident(c.sessionEpoch)&&Number.isSafeInteger(c.revision)&&c.revision>=0&&Number.isSafeInteger(c.now)&&c.now>=0&&c.now<=Number.MAX_SAFE_INTEGER-120000&&codec.validateDraft(c.draft);
 const freezeDraft=d=>Object.freeze({...d,pieces:Object.freeze(d.pieces.map(p=>Object.freeze({...p})))});
 if(!q||!valid(ctx))return fail();
 const before=codec.cleanDraft(ctx.draft);
 let next=codec.cleanDraft(ctx.draft),target,summary;
 if(q.operation==='add'){
  if(next.pieces.length>=40||typeof ctx.newId!=='string'||!/^[a-z0-9-]{1,64}$/.test(ctx.newId)||next.pieces.some(p=>p.id===ctx.newId))return fail();
  target=ctx.newId;
  next.pieces.push({id:target,kind:q.kind,x:q.x,z:q.z,rotation:0,scale:1});
  summary=`Add a ${q.kind} at local position (${q.x}, ${q.z}) metres.`;
 }else{
  const selected=next.pieces.find(p=>p.id===ctx.selectedId);
  if(!selected)return fail();
  target=selected.id;
  if(q.operation==='remove'){next.pieces=next.pieces.filter(p=>p.id!==target);summary=`Remove selected ${selected.kind} from this concept layout only.`;}
  else if(q.operation==='move'){selected.x=q.x;selected.z=q.z;summary=`Move selected ${selected.kind} to local position (${q.x}, ${q.z}) metres.`;}
  else if(q.operation==='rotate'){selected.rotation=q.rotation;summary=`Set selected ${selected.kind} rotation to ${q.rotation} degrees.`;}
  else{selected.scale=q.scale;summary=`Set selected ${selected.kind} scale to ${q.scale}.`;}
 }
 if(!codec.validateDraft(next)||JSON.stringify(before)===JSON.stringify(next))return fail();
 const baseline=JSON.stringify(before),scope={workspaceId:ctx.workspaceId,sessionEpoch:ctx.sessionEpoch,revision:ctx.revision,selectedId:ctx.selectedId},started=ctx.now,expiry=started+120000;
 const preview=Object.freeze({operation:q.operation,target,summary,before:freezeDraft(before),after:freezeDraft(next),expectedRevision:scope.revision,permission:'edit-current-concept',warning:'Concept only; no collision, engineering, ownership, entitlement or physical impact verification. Nothing is saved or published.'});
 let consumed=false;
 return Object.freeze({kind:'awaiting-user',preview,expiresAt:expiry,cancel(){consumed=true;},takeAfterUserConfirmation(current){
  if(consumed)return fail();consumed=true;
  if(!valid(current)||current.now<started||current.now>=expiry||current.workspaceId!==scope.workspaceId||current.sessionEpoch!==scope.sessionEpoch||current.revision!==scope.revision||current.selectedId!==scope.selectedId||JSON.stringify(codec.cleanDraft(current.draft))!==baseline)return fail();
  return Object.freeze({kind:'ready-local-edit',draft:codec.cleanDraft(next),audit:Object.freeze({operation:q.operation,target,workspaceId:scope.workspaceId,expectedRevision:scope.revision,confirmedAt:current.now})});
 }});
}

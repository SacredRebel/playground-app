// V19: local, deterministic design intentions; no provider, network, persistence or tool execution.
export function createDesignIntentEngine(validateDraft,cleanDraft){
 const issued=new WeakMap();
 const number='(-?(?:\\d{1,2})(?:\\.\\d{1,2})?)';
 const kinds=['temple','garden','water','home','learning'];
 const within=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 const fail=message=>({kind:'unsupported',message});
 const snapshot=d=>JSON.stringify(cleanDraft(d));
 function preview(input,draft,selected,revision){
  if(typeof input!=='string'||input.length>180||/[\x00-\x1f\x7f]/.test(input)||!validateDraft(draft)||!Number.isSafeInteger(revision)||revision<0)return fail('Use a short request and a valid concept layout.');
  const command=input.trim().toLowerCase().replace(/[?.!]$/,'').trim();
  const current=draft.pieces.find(p=>p.id===selected);
  if(command==='what am i looking at'||command==='describe this layout'){
   const message=current?`Selected ${current.kind}: local position (${current.x}, ${current.z}) m, turn ${current.rotation}°, size ${current.scale}×. `:'No object selected. ';
   return {kind:'answer',message:message+`${draft.pieces.length} concept objects. This is a local model, not surveyed land or an approved building.`};
  }
  if(command==='prepare project plan'){
   const counts=kinds.map(kind=>({kind,count:draft.pieces.filter(p=>p.kind===kind).length})).filter(x=>x.count);
   return {kind:'answer',message:`Draft project brief: ${draft.pieces.length} concept objects (${counts.map(x=>x.count+' '+x.kind).join(', ')||'none'}). Proposed milestones: review layout and access; identify required assets; compare alternatives; obtain appropriate professional and landholder review; prepare authorized tasks. Use Regenerative design review for draft mission references. Nothing saved to a project or published.`};
  }
  let match,operation,next=cleanDraft(draft),message;
  if((match=command.match(new RegExp('^add (?:a )?(temple|garden|water|home|learning) at '+number+',\\s*'+number+'$')))){
   const x=Number(match[2]),z=Number(match[3]);
   if(next.pieces.length>=40||!within(x,-15,15)||!within(z,-15,15))return fail('Choose a position within the editable ground and stay below 40 objects.');
   if(next.pieces.some(p=>Math.hypot(p.x-x,p.z-z)<=1.5*(p.scale+1)))return fail('Choose a clearer position. The concept footprint would overlap or touch another object.');
   let n=1;while(next.pieces.some(p=>p.id==='design-'+n))n++;
   operation={type:'add',id:'design-'+n,kind:match[1],x,z};
   next.pieces.push({id:operation.id,kind:operation.kind,x,z,rotation:0,scale:1});
   message=`Add ${operation.kind} at (${x}, ${z}) m.`;
  }else{
   if(!current)return fail('Select an object first, or use an add request.');
   let patch;
   if((match=command.match(new RegExp('^move (?:the )?selected(?: object)? to '+number+',\\s*'+number+'$')))){
    const x=Number(match[1]),z=Number(match[2]);
    if(!within(x,-15,15)||!within(z,-15,15))return fail('The editable ground is −15 to 15 metres on each axis.');
    patch={x,z};message=`Move ${current.kind} from (${current.x}, ${current.z}) to (${x}, ${z}) m.`;
   }else if((match=command.match(/^rotate (?:the )?selected(?: object)? to (-?\d{1,3})(?: degrees)?$/))){
    const rotation=Number(match[1]);if(!within(rotation,-180,180))return fail('Choose a turn between −180 and 180 degrees.');
    patch={rotation};message=`Turn ${current.kind} from ${current.rotation}° to ${rotation}°.`;
   }else if((match=command.match(/^resize (?:the )?selected(?: object)? to (\d(?:\.\d{1,2})?)(?:x)?$/))){
    const scale=Number(match[1]);if(!within(scale,.5,2))return fail('Choose a size from 0.5 to 2 times the original.');
    patch={scale};message=`Resize ${current.kind} from ${current.scale}× to ${scale}×.`;
   }else return fail('This local assistant supports add, move, rotate, resize, describe and project-plan requests. Rooms, materials, furniture, terrain and lighting require a separate reviewed production tool. No external action was taken.');
   const changed={...current,...patch};
   if(('x'in patch||'scale'in patch)&&next.pieces.some(p=>p.id!==current.id&&Math.hypot(p.x-changed.x,p.z-changed.z)<=1.5*(p.scale+changed.scale)))return fail('That change would touch or overlap another concept footprint. Refine the request.');
   operation={type:'transform',id:current.id,patch};
   next.pieces=next.pieces.map(p=>p.id===current.id?changed:p);
  }
  if(!validateDraft(next)||snapshot(next)===snapshot(draft))return fail('No valid change to preview.');
  const proposal=Object.freeze({kind:'preview',message,operation:Object.freeze(operation),revision,permission:'current-local-draft',confirmation:'explicit',recovery:'Undo or reopen the original draft; save separately.'});
  issued.set(proposal,{base:snapshot(draft),selected,revision,next:cleanDraft(next)});
  return proposal;
 }
 function apply(proposal,draft,selected,revision){
  const entry=proposal&&issued.get(proposal);
  if(!entry)return {kind:'recovery',message:'Preview the request again.'};
  issued.delete(proposal);
  if(!validateDraft(draft)||entry.selected!==selected||entry.revision!==revision||entry.base!==snapshot(draft))return {kind:'conflict',message:'The layout or selection changed. Preview again.'};
  return {kind:'success',draft:cleanDraft(entry.next),message:'Applied to this concept draft. Undo is available. Save separately.'};
 }
 function inspect(proposal,draft,selected,revision){
  const entry=proposal&&issued.get(proposal);
  if(!entry||!validateDraft(draft)||entry.selected!==selected||entry.revision!==revision||entry.base!==snapshot(draft))return null;
  const id=proposal.operation.id;
  const before=draft.pieces.find(p=>p.id===id),after=entry.next.pieces.find(p=>p.id===id);
  return {before:before?{...before}:null,after:after?{...after}:null,layout:cleanDraft(entry.next)};
 }
 function discard(proposal){return !!proposal&&issued.delete(proposal)}
 return {preview,apply,inspect,discard};
}

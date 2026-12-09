// Manual local-file handoff only. No network, registry trust, geometry or persistence.
export function prepareSpatialProposal(text){
 const fail=()=>({kind:'invalid',message:'Choose an intact local design proposal JSON export (schema 1). Nothing was saved.'});
 if(typeof text!=='string'||text.length>16384)return fail();
 try{
  const d=JSON.parse(text);
  const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
  const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,79}$/.test(v);
  const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v);
  const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  const instant=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
  if(!exact(d,['schema','kind','authority','property','source_generated','source_sha256','scenario','object','object_scope','idea','created_at','status'])||d.schema!==1||d.kind!=='local-design-proposal'||d.authority!=='proposal'||d.status!=='unsubmitted'||!id(d.property)||!date(d.source_generated)||typeof d.source_sha256!=='string'||! /^[a-f0-9]{64}$/.test(d.source_sha256)||!id(d.scenario)||d.object_scope!=='snapshot-only; not a permanent registry reference'||!str(d.idea,1200)||!instant(d.created_at))return fail();
  if(d.object!==null&&(!exact(d.object,['id','type','scenario'])||!id(d.object.id)||!str(d.object.type,240)||!id(d.object.scenario)||d.scenario==='existing'))return fail();
  const description=['Unverified local design proposal — conceptual only. No property ownership, permission, approval or verified source is implied.','Property label (file supplied): '+d.property,'Scenario (file supplied): '+d.scenario,'Object (snapshot only): '+(d.object?d.object.id+' / '+d.object.type+' / '+d.object.scenario:'Entire scenario'),'Source generated (file supplied): '+d.source_generated,'Source SHA-256 (file supplied; NOT independently verified): '+d.source_sha256,'Proposal timestamp (file supplied): '+d.created_at,'','Design idea:',d.idea.trim()].join('\n');
  return {kind:'preview',title:'Design proposal — '+d.property,description};
 }catch{return fail()}
}

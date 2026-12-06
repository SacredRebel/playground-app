// B-10 legacy canvas import candidate based on src/hooks/useProjects.ts at 05b46a270.
// Proposed bounds and exact shape require owner review. No network, storage, ownership, migration, tasks or XP.
// Caller must explicitly preview/consent; no automatic import, no mutation of legacy fixtures.
export function parseProjectCanvasV1(json) {
  const failure=code=>({ok:false,code});
  if(typeof json!=='string'||json.length>256000)return failure('size');
  let bytes=0;for(const ch of json){const cp=ch.codePointAt(0);bytes+=cp<=127?1:cp<=2047?2:cp<=65535?3:4;if(bytes>256000)return failure('size');}
  let p;try{p=JSON.parse(json)}catch{return failure('json')}
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
  const exact=(v,required,optional=[])=>object(v)&&required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
  const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
  const str=(v,max,min=0)=>typeof v==='string'&&v.length<=max&&v.trim().length>=min&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
  const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const optional=(v,k,fn)=>!Object.hasOwn(v,k)||fn(v[k]);
  const color=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v);
  if(!exact(p,['id','name','nodes','connections','settings'],['description','created_at','updated_at']))return failure('project_shape');
  if(!id(p.id)||!str(p.name,120,1)||!optional(p,'description',v=>str(v,4000)))return failure('project_fields');
  // Date.parse alone accepts rollover dates (e.g. February 30 and 24:00).
  // Preserve supported fractional precision while requiring an exact UTC calendar roundtrip.
  const timestamp=v=>{
    if(typeof v!=='string'||v.length>40)return false;
    const m=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,3}))?Z$/.exec(v);
    if(!m||m[0]!==v)return false;
    const ms=Date.parse(v);
    return Number.isFinite(ms)&&new Date(ms).toISOString()===`${m[1]}.${(m[2]??'').padEnd(3,'0')}Z`;
  };
  for(const k of ['created_at','updated_at'])if(!optional(p,k,timestamp))return failure('timestamp');
  if(!Array.isArray(p.nodes)||p.nodes.length>500||!Array.isArray(p.connections)||p.connections.length>1000)return failure('graph_size');
  const nodes=new Set(),edges=new Set();
  for(const n of p.nodes){
    if(!exact(n,['id','x','y','title'],['description','color','shape','fontSize','notes'])||!id(n.id)||nodes.has(n.id)||!number(n.x,-1000000,1000000)||!number(n.y,-1000000,1000000)||!str(n.title,160,1)||!optional(n,'description',v=>str(v,4000))||!optional(n,'notes',v=>str(v,8000))||!optional(n,'color',color)||!optional(n,'shape',v=>['circle','rectangle','diamond','star'].includes(v))||!optional(n,'fontSize',v=>number(v,8,96)))return failure('node');
    nodes.add(n.id);
  }
  for(const c of p.connections){
    if(!exact(c,['id','from','to'],['color','style','label'])||!id(c.id)||edges.has(c.id)||!nodes.has(c.from)||!nodes.has(c.to)||c.from===c.to||!optional(c,'color',color)||!optional(c,'style',v=>['solid','dashed','dotted'].includes(v))||!optional(c,'label',v=>str(v,160)))return failure('connection');
    edges.add(c.id);
  }
  const s=p.settings;
  if(!exact(s,[],['layout','theme','gridSize','snapToGrid'])||!optional(s,'layout',v=>['freeform','tree','fishbone','timeline','radial'].includes(v))||!optional(s,'theme',v=>str(v,80,1))||!optional(s,'gridSize',v=>number(v,1,200))||!optional(s,'snapToGrid',v=>typeof v==='boolean'))return failure('settings');
  return {ok:true,canvas:p};
}

import {parseProjectCanvasV1} from '../docs/schemas/project-canvas-import.v1.mjs';
function runProjectCanvasChecks(parse){
  const p={id:'legacy-1',name:'Fixture project',description:'Private draft only',nodes:[{id:'a',x:1,y:-2,title:'A',color:'#123456',notes:'Note'},{id:'b',x:0,y:0,title:'B',shape:'diamond'}],connections:[{id:'ab',from:'a',to:'b',style:'dotted'}],settings:{layout:'freeform',gridSize:20,snapToGrid:false},created_at:'2026-12-06T00:00:00.000Z'};
  let n=0;const check=(x,label)=>{if(!x)throw Error(label);n++};const call=x=>parse(JSON.stringify(x));
  check(call(p).ok&&JSON.stringify(call(p).canvas)===JSON.stringify(p),'lossless supported import');
  check(call({...p,nodes:[],connections:[],settings:{}}).ok,'empty draft');
  check(!parse('{').ok,'malformed JSON');check(!parse('x'.repeat(256001)).ok,'oversize');check(!parse(null).ok,'not a string');check(parse('😀'.repeat(65000)).code==='size','UTF-8 byte cap');
  check(!parse('{"id":"a","name":"p","nodes":[],"connections":[],"settings":{"__proto__":{}}}').ok,'prototype key');
  for(const x of [null,[],{...p,id:'../private'},{...p,name:''},{...p,owner_id:'spoof'},{...p,revision:2},{...p,xp:99},{...p,published:true},{...p,created_at:'yesterday'},{...p,settings:{...p.settings,remoteScript:'x'}},{...p,settings:{gridSize:0}},{...p,settings:{snapToGrid:'false'}},{...p,settings:{layout:'unknown'}},{...p,nodes:[p.nodes[0],p.nodes[0]]},{...p,nodes:[{...p.nodes[0],x:Infinity},p.nodes[1]]},{...p,nodes:[{...p.nodes[0],x:1000001},p.nodes[1]]},{...p,nodes:[{...p.nodes[0],notes:'x'.repeat(8001)},p.nodes[1]]},{...p,nodes:[{...p.nodes[0],color:'url(x)'},p.nodes[1]]},{...p,nodes:[{...p.nodes[0],fontSize:2},p.nodes[1]]},{...p,nodes:[{...p.nodes[0],taskId:'unverified'},p.nodes[1]]},{...p,nodes:Array.from({length:501},(_,i)=>({...p.nodes[0],id:'x'+i}))},{...p,connections:[{...p.connections[0],to:'missing'}]},{...p,connections:[{...p.connections[0],to:'a'}]},{...p,connections:[p.connections[0],p.connections[0]]},{...p,connections:[{...p.connections[0],style:'unknown'}]}])check(!call(x).ok,JSON.stringify(x).slice(0,100));
  // Both optional timestamps must reject rollover dates and preserve accepted precision.
  for(const key of ['created_at','updated_at']){
    for(const value of ['2026-02-30T00:00:00Z','2026-04-31T00:00:00Z','2026-02-29T00:00:00Z','1900-02-29T00:00:00Z','2026-12-06T24:00:00Z','2026-12-06T12:60:00Z','2026-12-06T12:00:60Z','2026-12-06T00:00:00Z\n','2026-12-06T00:00:00.1234Z','2026-12-06T00:00:00+00:00'])check(call({...p,[key]:value}).code==='timestamp',`${key} rejects ${JSON.stringify(value)}`);
    for(const value of ['2024-02-29T00:00:00Z','2000-02-29T00:00:00.1Z','2026-04-30T23:59:59.12Z','2026-12-06T00:00:00.123Z']){const r=call({...p,[key]:value});check(r.ok&&r.canvas[key]===value,`${key} preserves ${value}`);}
  }
  return n;
}
console.log(`PASS ${runProjectCanvasChecks(parseProjectCanvasV1)} B-10 canvas import assertions`);

#!/usr/bin/env node
// Proves each AR miniature is a faithful copy of its source layers:
// - manifest bytes and sha1 match the committed files;
// - every accessor and buffer view stays inside the buffer, every index is in range;
// - the root node carries exactly the world's tabletop scale;
// - each primitive, expanded through its index buffer, equals the source primitive vertex for vertex
//   (POSITION/NORMAL/TEXCOORD bit-exact, COLOR_0 within one 8-bit step).
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readGlb} from './build-ar-miniatures.mjs';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const worlds=JSON.parse(readFileSync(join(root,'src/data/seven-worlds.v1.json'),'utf8')).worlds;
const manifest=JSON.parse(readFileSync(join(root,'public/worlds/ar-miniatures/manifest.json'),'utf8'));
const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},Ctor={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array};
const MAX_BYTES=4_500_000;let failures=0;const fail=(id,msg)=>{failures++;console.error('FAIL',id+':',msg)};

function read(json,bin,a){
 const A=json.accessors[a],v=json.bufferViews[A.bufferView],c=comps[A.type],T=Ctor[A.componentType];
 const start=(v.byteOffset??0)+(A.byteOffset??0),bytes=A.count*c*T.BYTES_PER_ELEMENT;
 if(v.buffer!==0||start+bytes>(v.byteOffset??0)+v.byteLength||(v.byteOffset??0)+v.byteLength>bin.length)throw Error('accessor '+a+' out of bounds');
 if(v.byteStride&&v.byteStride!==c*T.BYTES_PER_ELEMENT)throw Error('interleaved accessor '+a+' not expected');
 const raw=new T(bin.buffer.slice(bin.byteOffset+start,bin.byteOffset+start+bytes));
 return{A,c,raw,get:(i,k)=>A.normalized?raw[i*c+k]/(T===Uint8Array?255:65535):raw[i*c+k]};
}
function expand(json,bin,p){
 const idx=p.indices===undefined?null:read(json,bin,p.indices);const out={};
 for(const [k,a] of Object.entries(p.attributes)){const r=read(json,bin,a);const n=idx?idx.A.count:r.A.count;const vals=[];
  for(let i=0;i<n;i++){const v=idx?idx.raw[i]:i;if(v>=r.A.count)throw Error('index '+v+' >= '+r.A.count);for(let c=0;c<Math.min(r.c,k.startsWith('COLOR_')?4:r.c);c++)vals.push(r.get(v,c))}
  out[k]={c:r.c,vals}}
 return out;
}
for(const w of worlds){
 const entry=manifest.worlds.find(e=>e.id===w.id);if(!entry){fail(w.id,'missing from manifest');continue}
 try{
  const bytes=new Uint8Array(readFileSync(join(root,'public/worlds/ar-miniatures',w.id+'.glb')));
  if(bytes.length!==entry.bytes)fail(w.id,'bytes '+bytes.length+' != manifest '+entry.bytes);
  if(createHash('sha1').update(bytes).digest('hex')!==entry.sha)fail(w.id,'sha1 mismatch with manifest');
  if(bytes.length>MAX_BYTES)fail(w.id,'over '+MAX_BYTES+' byte budget');
  const out=readGlb(bytes);const rootNode=out.json.nodes[out.json.scenes[0].nodes[0]];
  if(out.json.scenes[0].nodes.length!==1||!rootNode.scale||rootNode.scale.some(s=>s!==w.tabletopScale))fail(w.id,'root scale is not tabletopScale '+w.tabletopScale);
  if(out.json.extensionsUsed?.length)fail(w.id,'uses extensions');
  const sources=entry.layers.map(p=>readGlb(new Uint8Array(readFileSync(join(root,p)))));
  const srcPrims=sources.flatMap(s=>s.json.meshes.flatMap(m=>m.primitives.map(p=>({s,p}))));
  const outPrims=out.json.meshes.flatMap(m=>m.primitives);
  if(srcPrims.length!==outPrims.length){fail(w.id,'primitive count '+outPrims.length+' != '+srcPrims.length);continue}
  let tris=0;
  outPrims.forEach((p,i)=>{const a=expand(out.json,out.bin,p),b=expand(srcPrims[i].s.json,srcPrims[i].s.bin,srcPrims[i].p);
   for(const k of Object.keys(b)){if(!a[k]){fail(w.id,'prim '+i+' lost '+k);return}const tol=k.startsWith('COLOR_')?1/255+1e-6:0;const bv=b[k].vals,av=a[k].vals;
    if(k.startsWith('COLOR_')&&b[k].c===3){/* source RGB, output RGBA */const n=bv.length/3;for(let v=0;v<n;v++)for(let c=0;c<3;c++)if(Math.abs(av[v*4+c]-bv[v*3+c])>tol){fail(w.id,'prim '+i+' '+k+' differs');return}continue}
    if(av.length!==bv.length){fail(w.id,'prim '+i+' '+k+' length '+av.length+' != '+bv.length);return}
    for(let j=0;j<bv.length;j++)if(Math.abs(av[j]-bv[j])>tol){fail(w.id,'prim '+i+' '+k+'['+j+'] '+av[j]+' != '+bv[j]);return}}
   tris+=Math.floor((p.indices===undefined?out.json.accessors[p.attributes.POSITION].count:out.json.accessors[p.indices].count)/3)});
  if(tris!==entry.triangles)fail(w.id,'triangles '+tris+' != manifest '+entry.triangles);
  console.log('PASS',w.id.padEnd(22),entry.bytes,'bytes',tris,'tris',outPrims.length,'primitives identical to',entry.layers.length,'source layers');
 }catch(e){fail(w.id,e.message)}
}
if(failures){console.error(failures+' failure(s)');process.exit(1)}console.log('All '+worlds.length+' AR miniatures valid.');

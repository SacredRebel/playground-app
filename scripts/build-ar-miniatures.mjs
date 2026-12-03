#!/usr/bin/env node
// Builds static AR miniatures for Android Scene Viewer (which cannot open blob: URLs, unlike Quick Look).
// For each of the seven worlds: merge base + landscape detail + architectural landmark GLBs, wrap the
// result in one root scaled to the world's tabletop scale, and de-duplicate byte-identical buffer views.
// Dependency-free glTF 2.0 merge; refuses inputs with features it does not remap (skins, animations,
// cameras, extensions, external URIs) rather than producing a silently broken file.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const worlds=JSON.parse(readFileSync(join(root,'src/data/seven-worlds.v1.json'),'utf8')).worlds;
const outDir=join(root,'public/worlds/ar-miniatures');

export function readGlb(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('Not a glTF 2.0 binary');
 const jsonLen=dv.getUint32(12,true);if(dv.getUint32(16,true)!==0x4e4f534a)throw Error('First chunk is not JSON');
 const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLen)));
 const binHeader=20+jsonLen;let bin=new Uint8Array(0);
 if(binHeader<bytes.byteLength){if(dv.getUint32(binHeader+4,true)!==0x004e4942)throw Error('Second chunk is not BIN');bin=bytes.subarray(binHeader+8,binHeader+8+dv.getUint32(binHeader,true))}
 return{json,bin};
}
const pad4=n=>(n+3)&~3;
export function writeGlb(json,bin){
 const enc=new TextEncoder().encode(JSON.stringify(json));const jl=pad4(enc.length),bl=pad4(bin.length);
 const out=new Uint8Array(12+8+jl+8+bl);const dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);
 dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);out.set(enc,20);out.fill(0x20,20+enc.length,20+jl);
 dv.setUint32(20+jl,bl,true);dv.setUint32(24+jl,0x004e4942,true);out.set(bin,28+jl);
 return out;
}
function assertSupported(j,label){
 for(const k of ['skins','animations','cameras'])if(j[k]?.length)throw Error(label+': unsupported '+k);
 if(j.extensionsUsed?.length)throw Error(label+': unsupported extensions '+j.extensionsUsed.join(','));
 if(j.buffers?.length>1||j.buffers?.some(b=>b.uri))throw Error(label+': external or multiple buffers');
 if(j.images?.some(i=>i.uri))throw Error(label+': external images');
}
const texKeys=['baseColorTexture','metallicRoughnessTexture'];
export function mergeGlbs(parts,{scale,name}){
 const out={asset:{version:'2.0',generator:'lemuria build-ar-miniatures'},scene:0,scenes:[{name,nodes:[]}],nodes:[],meshes:[],materials:[],textures:[],images:[],samplers:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 const chunks=[];let binLen=0;const roots=[];
 for(const {json:j,bin,label} of parts){
  assertSupported(j,label);
  const o={bv:out.bufferViews.length,acc:out.accessors.length,img:out.images.length,smp:out.samplers.length,tex:out.textures.length,mat:out.materials.length,mesh:out.meshes.length,node:out.nodes.length};
  const base=pad4(binLen);if(base>binLen){chunks.push(new Uint8Array(base-binLen));}chunks.push(bin);binLen=base+bin.length;
  for(const v of j.bufferViews??[])out.bufferViews.push({...v,buffer:0,byteOffset:(v.byteOffset??0)+base});
  for(const a of j.accessors??[]){const n={...a};if(n.bufferView!==undefined)n.bufferView+=o.bv;if(n.sparse)n.sparse={...n.sparse,indices:{...n.sparse.indices,bufferView:n.sparse.indices.bufferView+o.bv},values:{...n.sparse.values,bufferView:n.sparse.values.bufferView+o.bv}};out.accessors.push(n)}
  for(const i of j.images??[])out.images.push({...i,bufferView:i.bufferView+o.bv});
  for(const s of j.samplers??[])out.samplers.push({...s});
  for(const t of j.textures??[]){const n={...t};if(n.sampler!==undefined)n.sampler+=o.smp;if(n.source!==undefined)n.source+=o.img;out.textures.push(n)}
  for(const m of j.materials??[]){const n=structuredClone(m);if(n.pbrMetallicRoughness)for(const k of texKeys)if(n.pbrMetallicRoughness[k])n.pbrMetallicRoughness[k].index+=o.tex;for(const k of ['normalTexture','occlusionTexture','emissiveTexture'])if(n[k])n[k].index+=o.tex;out.materials.push(n)}
  for(const m of j.meshes??[])out.meshes.push({...m,primitives:m.primitives.map(p=>{const n={...p,attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,v+o.acc]))};if(n.indices!==undefined)n.indices+=o.acc;if(n.material!==undefined)n.material+=o.mat;if(n.targets)n.targets=n.targets.map(t=>Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v+o.acc])));return n})});
  for(const nd of j.nodes??[]){const n={...nd};if(n.mesh!==undefined)n.mesh+=o.mesh;if(n.children)n.children=n.children.map(c=>c+o.node);out.nodes.push(n)}
  roots.push(...j.scenes[j.scene??0].nodes.map(n=>n+o.node));
 }
 out.nodes.push({name:name+'-tabletop-root',scale:[scale,scale,scale],children:roots});out.scenes[0].nodes=[out.nodes.length-1];
 const bin=new Uint8Array(binLen);let at=0;for(const c of chunks){bin.set(c,at);at+=c.length}
 const merged=dedupe(out,bin);
 return dedupe(...Object.values(optimizeGeometry(merged.json,merged.bin)));
}
const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
/**
 * Core-glTF-2.0-only geometry optimisation (no extensions, so any viewer can read it):
 * - welds byte-identical vertices of unindexed float primitives into an index buffer (lossless);
 * - stores COLOR_0 in [0,1] as normalised UNSIGNED_BYTE RGBA (allowed by the core spec; <0.2% error).
 * Anything unexpected (sparse, interleaved, non-float, already indexed) is copied unchanged.
 */
export function optimizeGeometry(json,bin){
 const views=[],chunks=[];let len=0;const accessors=[];
 const push=(bytes,extra={})=>{const off=pad4(len);if(off>len)chunks.push(new Uint8Array(off-len));chunks.push(bytes);len=off+bytes.length;views.push({buffer:0,byteOffset:off,byteLength:bytes.length,...extra});return views.length-1};
 const src=a=>{const A=json.accessors[a],v=json.bufferViews[A.bufferView];return{A,v,start:(v.byteOffset??0)+(A.byteOffset??0)}};
 const copied=new Map();const copyAccessor=a=>{if(copied.has(a))return copied.get(a);const {A,v}=src(a);if(A.bufferView===undefined){accessors.push({...A});copied.set(a,accessors.length-1);return accessors.length-1}
  const bytes=bin.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);const view=push(bytes,{...(v.byteStride?{byteStride:v.byteStride}:{}),...(v.target?{target:v.target}:{})});accessors.push({...A,bufferView:view});copied.set(a,accessors.length-1);return accessors.length-1};
 for(const img of json.images??[]){const v=json.bufferViews[img.bufferView];img.bufferView=push(bin.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength))}
 const floatOk=a=>{const {A,v}=src(a);return A.componentType===5126&&!A.sparse&&!A.normalized&&(!v.byteStride||v.byteStride===comps[A.type]*4)};
 const done=new Map();
 for(const m of json.meshes??[])for(const p of m.primitives){
  const key=JSON.stringify([p.attributes,p.indices,p.mode??4]);if(done.has(key)){Object.assign(p,structuredClone(done.get(key)));continue}
  const names=Object.keys(p.attributes);
  if(p.indices!==undefined||(p.mode??4)!==4||!names.every(k=>floatOk(p.attributes[k]))){p.attributes=Object.fromEntries(names.map(k=>[k,copyAccessor(p.attributes[k])]));if(p.indices!==undefined)p.indices=copyAccessor(p.indices);done.set(key,{attributes:p.attributes,indices:p.indices});continue}
  const data=names.map(k=>{const {A,start}=src(p.attributes[k]);const c=comps[A.type];return{k,c,count:A.count,f:new Float32Array(bin.buffer.slice(bin.byteOffset+start,bin.byteOffset+start+A.count*c*4))}});
  const n=data[0].count;if(!data.every(d=>d.count===n)){p.attributes=Object.fromEntries(names.map(k=>[k,copyAccessor(p.attributes[k])]));done.set(key,{attributes:p.attributes});continue}
  const map=new Map(),order=[],index=new Uint32Array(n);
  for(let i=0;i<n;i++){let s='';for(const d of data)for(let c=0;c<d.c;c++)s+=d.f[i*d.c+c]+',';let at=map.get(s);if(at===undefined){at=order.length;map.set(s,at);order.push(i)}index[i]=at}
  const attributes={};
  for(const d of data){
   const color=d.k.startsWith('COLOR_')&&d.f.every(x=>x>=0&&x<=1);
   if(color){const out=new Uint8Array(order.length*4);order.forEach((i,j)=>{for(let c=0;c<4;c++)out[j*4+c]=c<d.c?Math.round(d.f[i*d.c+c]*255):255});accessors.push({bufferView:push(out,{target:34962}),componentType:5121,normalized:true,count:order.length,type:'VEC4'});attributes[d.k]=accessors.length-1;continue}
   const out=new Float32Array(order.length*d.c);order.forEach((i,j)=>{for(let c=0;c<d.c;c++)out[j*d.c+c]=d.f[i*d.c+c]});
   const acc={bufferView:push(new Uint8Array(out.buffer),{target:34962}),componentType:5126,count:order.length,type:{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[d.c]};
   if(d.k==='POSITION'){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<order.length;j++)for(let c=0;c<3;c++){min[c]=Math.min(min[c],out[j*3+c]);max[c]=Math.max(max[c],out[j*3+c])}acc.min=min;acc.max=max}
   accessors.push(acc);attributes[d.k]=accessors.length-1;
  }
  const small=order.length<65536;const idx=small?Uint16Array.from(index):index;
  accessors.push({bufferView:push(new Uint8Array(idx.buffer,idx.byteOffset,idx.byteLength),{target:34963}),componentType:small?5123:5125,count:n,type:'SCALAR',min:[0],max:[order.length-1]});
  p.attributes=attributes;p.indices=accessors.length-1;done.set(key,{attributes,indices:p.indices});
 }
 const out=new Uint8Array(pad4(len));let at=0;for(const c of chunks){out.set(c,at);at+=c.length}
 json.accessors=accessors;json.bufferViews=views;json.buffers=[{byteLength:out.length}];
 return{json,bin:out};
}
/** Collapses byte-identical buffer views (shared geometry and textures between layers) and repacks the buffer. */
export function dedupe(json,bin){
 const seen=new Map(),remap=[],keep=[];
 json.bufferViews.forEach((v,i)=>{const bytes=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);const key=createHash('sha1').update(bytes).digest('hex')+':'+(v.byteStride??0)+':'+(v.target??0);if(seen.has(key)){remap[i]=seen.get(key);return}seen.set(key,keep.length);remap[i]=keep.length;keep.push({v,bytes})});
 let len=0;const views=keep.map(({v,bytes})=>{const off=pad4(len);len=off+bytes.length;return{...v,byteOffset:off}});
 const out=new Uint8Array(pad4(len));keep.forEach(({bytes},i)=>out.set(bytes,views[i].byteOffset));
 json.bufferViews=views;json.buffers=[{byteLength:out.length}];
 for(const a of json.accessors){if(a.bufferView!==undefined)a.bufferView=remap[a.bufferView];if(a.sparse){a.sparse.indices.bufferView=remap[a.sparse.indices.bufferView];a.sparse.values.bufferView=remap[a.sparse.values.bufferView]}}
 for(const i of json.images)i.bufferView=remap[i.bufferView];
 for(const k of ['meshes','materials','textures','images','samplers','accessors'])if(!json[k].length)delete json[k];
 return{json,bin:out};
}

export function layersFor(id){
 const base=id==='lemurian-sanctuary'?'public/worlds/lemurian-sanctuary/sanctuary.glb':'public/worlds/seven-worlds/'+id+'.glb';
 return [base,'public/worlds/detail/'+id+'.glb','public/worlds/landmarks/'+id+'.glb'].filter(p=>existsSync(join(root,p)));
}
export function triangles(json){let t=0;for(const m of json.meshes??[])for(const p of m.primitives){if((p.mode??4)!==4)continue;const a=json.accessors[p.indices??p.attributes.POSITION];t+=Math.floor(a.count/3)}return t}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 mkdirSync(outDir,{recursive:true});const manifest={schema:'lemuria-ar-miniatures/v1',purpose:'Static tabletop miniatures for Android Scene Viewer. Concept scenery only; not geographic.',generator:'scripts/build-ar-miniatures.mjs',worlds:[]};
 for(const w of worlds){
  const layers=layersFor(w.id);const parts=layers.map(p=>({...readGlb(new Uint8Array(readFileSync(join(root,p)))),label:p}));
  const inputBytes=layers.reduce((s,p)=>s+readFileSync(join(root,p)).length,0);
  const {json,bin}=mergeGlbs(parts,{scale:w.tabletopScale,name:w.id});const glb=writeGlb(json,bin);
  writeFileSync(join(outDir,w.id+'.glb'),glb);
  const entry={id:w.id,layers,scale:w.tabletopScale,bytes:glb.length,inputBytes,triangles:triangles(json),sha:createHash('sha1').update(glb).digest('hex')};manifest.worlds.push(entry);
  console.log(w.id.padEnd(22),String(glb.length).padStart(9),'bytes (inputs',inputBytes+')',entry.triangles,'tris',layers.length,'layers');
 }
 writeFileSync(join(outDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
}

// Run in Node 20+: node scripts/verify-human-pilot.mjs [output-directory]
// Optional output is local only. No private model, account data, or paid service.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildHumanPilot,readPilotGlb,pilotClipNames,higherSelfClipNames} from '../src/lib/playground/avatar-pilot.mjs';
const manifest=JSON.parse(await readFile(new URL('../src/data/stock-human-avatars.v1.json',import.meta.url),'utf8'));
const outDir=process.argv[2],sourceDir=process.argv[3];
for(const a of manifest.assets){
 const original=sourceDir?new Uint8Array(await readFile(join(sourceDir,a.name))):await (async()=>{const response=await fetch(a.url,{redirect:'error',signal:AbortSignal.timeout(30000)});assert.ok(response.ok);return new Uint8Array(await response.arrayBuffer())})();
 assert.equal(original.length,a.size);
 assert.equal(createHash('sha256').update(original).digest('hex'),a.sha256);
 assert.equal(createHash('sha1').update('blob '+a.size+'\0').update(original).digest('hex'),a.gitBlobSha);
 const result=buildHumanPilot(original),{doc,bin}=readPilotGlb(result);
 assert.deepEqual(doc.animations.map(x=>x.name),higherSelfClipNames);
 assert.deepEqual(higherSelfClipNames.slice(0,10),pilotClipNames,'the ten original clip names stay first and unchanged');
 assert.ok(doc.accessors.length<=512,'private import accessor budget');
 assert.ok(doc.materials.every(m=>m.pbrMetallicRoughness?.metallicFactor===0));
 assert.deepEqual(result,buildHumanPilot(original));
 assert.equal(doc.skins[0].joints.length,80);
 assert.equal(doc.meshes[0].extras.targetNames.length,67);
 assert.ok(doc.asset.extras.rocketboxLicense.includes('Copyright (c) 2020 Microsoft'));
 assert.ok(result.length<8*1024*1024);
 for(const a of doc.animations)for(const c of a.channels){
  const sampler=a.samplers[c.sampler],input=doc.accessors[sampler.input],output=doc.accessors[sampler.output];
  const width=c.target.path==='rotation'?4:c.target.path==='translation'?3:67;
  const iv=doc.bufferViews[input.bufferView],ov=doc.bufferViews[output.bufferView];
  const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
  let last=-Infinity;
  for(let i=0;i<input.count;i++){const t=dv.getFloat32(iv.byteOffset+4*i,true);assert.ok(t>last);last=t;const values=Array.from({length:width},(_,j)=>dv.getFloat32(ov.byteOffset+4*(i*width+j),true));assert.ok(values.every(Number.isFinite));if(width===4)assert.ok(Math.abs(Math.hypot(...values)-1)<1e-5);if(width===67)assert.ok(values.every(x=>x>=0&&x<=1));}
 }
 const triangles=doc.meshes[0].primitives.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);
 assert.ok(triangles<=20000);
 console.log(JSON.stringify({id:a.id,bytes:result.length,triangles,joints:80,morphTargets:67,clips:higherSelfClipNames,accessors:doc.accessors.length,sha256:createHash('sha256').update(result).digest('hex')}));
 if(outDir){await mkdir(outDir,{recursive:true});await writeFile(join(outDir,a.id+'-pilot.glb'),result);}
}

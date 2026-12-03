// Build the two Higher Self GLBs from the pinned MIT Rocketbox sources (no paid service, no personal data).
// node scripts/build-higher-self-avatars.mjs <pinned-source-dir> [--check]
// --check rebuilds in memory and fails if committed GLBs or manifest differ (reproducibility gate).
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {buildHumanPilot,readPilotGlb,higherSelfClipNames,pilotClipNames} from '../src/lib/playground/avatar-pilot.mjs';
import {dressHigherSelf,higherSelfVariants} from '../src/lib/playground/higher-self-dress.mjs';
const root=new URL('..',import.meta.url).pathname,[sourceDir,flag]=process.argv.slice(2);
assert.ok(sourceDir,'usage: node scripts/build-higher-self-avatars.mjs <pinned-source-dir> [--check]');
const stock=JSON.parse(await readFile(join(root,'src/data/stock-human-avatars.v1.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pendant=await readFile(join(root,'public/assets/avatars/lemuria/pendant.glb')),cuff=await readFile(join(root,'public/assets/avatars/lemuria/cuff.glb'));
const outDir=join(root,'public/assets/avatars/higher-self'),assets=[];
for(const [id,v] of Object.entries(higherSelfVariants)){
 const a=stock.assets.find(x=>x.id===v.stock),src=new Uint8Array(await readFile(join(sourceDir,a.name)));
 assert.equal(src.length,a.size);assert.equal(sha(src),a.sha256);assert.equal(blob(src),a.gitBlobSha);
 const png=await readFile(join(root,`assets-src/higher-self/higher-self-${id}-linen.png`));
 const glb=dressHigherSelf(buildHumanPilot(src),{bodyColorPng:png,pendant,cuff});
 assert.deepEqual(glb,dressHigherSelf(buildHumanPilot(src),{bodyColorPng:png,pendant,cuff}),'non-deterministic build');
 const {doc}=readPilotGlb(glb);
 assert.deepEqual(doc.animations.map(x=>x.name),higherSelfClipNames);assert.deepEqual(higherSelfClipNames.slice(0,10),pilotClipNames);
 assert.ok(doc.accessors.length<=512&&doc.nodes.length<=256&&doc.images.length<=16&&glb.length<20*1024*1024);
 const name=`higher-self-${id}.glb`,entry={id:`higher-self-${id}`,label:v.label,name,path:`/assets/avatars/higher-self/${name}`,sourceModel:a.sourceModel,sourceSha256:a.sha256,size:glb.length,sha256:sha(glb),gitBlobSha:blob(glb),clips:higherSelfClipNames,accessors:doc.accessors.length,triangles:doc.meshes.reduce((n,m)=>n+m.primitives.reduce((k,p)=>k+doc.accessors[p.indices].count/3,0),0),joints:doc.skins[0].joints.length,morphTargets:doc.meshes[0].extras.targetNames.length,fit:doc.asset.extras.higherSelf.fit};
 assets.push(entry);console.log(JSON.stringify(entry));
 if(flag==='--check')assert.equal(sha(await readFile(join(outDir,name))),entry.sha256,name+' differs from a fresh build');
 else{await mkdir(outDir,{recursive:true});await writeFile(join(outDir,name),glb)}
}
const manifest={schemaVersion:1,license:'Body, face and rig: Microsoft Rocketbox, MIT (see public/assets/rocketbox-license.txt). Motion, linen texture pass, cord and fitting: original Lemuria work. Pendant and cuff: Lemuria accessory generator v1 (rights review noted in its manifest).',build:'node scripts/build-higher-self-avatars.mjs <dir with pinned aarav.glb and ananya.glb>',assets};
const text=JSON.stringify(manifest,null,1)+'\n';
if(flag==='--check')assert.equal(await readFile(join(root,'src/data/higher-self-avatars.v1.json'),'utf8'),text,'manifest differs');
else await writeFile(join(root,'src/data/higher-self-avatars.v1.json'),text);

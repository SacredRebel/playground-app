import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {worldIds,landmarkGlb} from './world-landmark-generator.mjs';
const base=new URL('../public/worlds/landmarks/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));
assert.deepEqual(manifest.worlds.map(w=>w.id),worldIds);
for(const w of manifest.worlds){
 const actual=readFileSync(new URL(w.id+'.glb',base)),expected=landmarkGlb(w.id);
 assert.deepEqual(actual,Buffer.from(expected.bytes),w.id+' reproducible bytes');
 assert.equal(createHash('sha1').update('blob '+actual.length+'\0').update(actual).digest('hex'),w.sha);
 assert.equal(actual.readUInt32LE(0),0x46546c67);assert.equal(actual.readUInt32LE(4),2);assert.equal(actual.readUInt32LE(8),actual.length);
 const n=actual.readUInt32LE(12),j=JSON.parse(actual.subarray(20,20+n).toString());
 assert.equal(j.asset.extras.world,w.id);assert.equal(j.buffers[0].byteLength,actual.length-28-n);
 let triangles=0;
 for(const p of j.meshes[0].primitives){
  const a=j.accessors[p.attributes.POSITION],normal=j.accessors[p.attributes.NORMAL],color=j.accessors[p.attributes.COLOR_0];
  assert.equal(a.count,normal.count);assert.equal(a.count,color.count);assert.equal(a.count%3,0);triangles+=a.count/3;
  for(const attr of [a,normal,color]){
   const v=j.bufferViews[attr.bufferView],start=28+n+v.byteOffset;
   assert.equal(v.byteLength,attr.count*12);assert.ok(start+v.byteLength<=actual.length);
   for(let i=0;i<attr.count*3;i++){
    const value=actual.readFloatLE(start+i*4);assert.ok(Number.isFinite(value));
    if(attr===a&&i%3===0)assert.ok(Math.abs(value)>33,'Raised scenic detail enters walking envelope');
    if(attr===color)assert.ok(value>=0&&value<=1);
   }
  }
 }
 assert.equal(triangles,w.triangles);assert.equal(j.meshes[0].primitives.length,w.drawCalls);assert.equal(actual.length,w.bytes);
 console.log(w.id,triangles,w.drawCalls,w.bytes,'PASS');
}
console.log('PASS all seven original exterior GLBs, exact hashes, bounds, and budgets');

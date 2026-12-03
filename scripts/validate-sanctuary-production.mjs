import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {inflateSync} from 'node:zlib';
const base=new URL('../public/worlds/lemurian-sanctuary/',import.meta.url),glb=readFileSync(new URL('sanctuary.glb',base)),m=JSON.parse(readFileSync(new URL('manifest.json',base)));
assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);assert.ok(glb.length<=5_000_000);
const n=glb.readUInt32LE(12),j=JSON.parse(glb.subarray(20,20+n).toString().trim()),bin=glb.subarray(28+n);assert.equal(glb.readUInt32LE(16),0x4e4f534a);assert.equal(glb.readUInt32LE(24+n),0x004e4942);assert.equal(bin.length,glb.readUInt32LE(20+n));assert.equal(bin.length,j.buffers[0].byteLength);
assert.ok(j.meshes.length<=45);assert.equal(j.images.length,18);assert.ok(m.stats.triangles<=35_000);
for(const a of j.accessors){const v=j.bufferViews[a.bufferView];assert.equal(v.byteOffset%4,0);assert.equal(v.byteLength,a.count*(a.type==='VEC3'?3:2)*4);assert.ok(v.byteOffset+v.byteLength<=bin.length);for(let i=v.byteOffset;i<v.byteOffset+v.byteLength;i+=4)assert.ok(Number.isFinite(bin.readFloatLE(i)))}
for(const mesh of j.meshes)for(const p of mesh.primitives){const a=p.attributes;assert.equal(j.accessors[a.POSITION].count,j.accessors[a.NORMAL].count);assert.equal(j.accessors[a.POSITION].count,j.accessors[a.TEXCOORD_0].count);assert.ok(j.materials[p.material].normalTexture)}
for(const i of j.images){const v=j.bufferViews[i.bufferView],png=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),64);const chunks=[];for(let p=8;p<png.length;){const len=png.readUInt32BE(p),type=png.toString('ascii',p+4,p+8);assert.ok(p+12+len<=png.length);if(type==='IDAT')chunks.push(png.subarray(p+8,p+8+len));p+=12+len}assert.equal(inflateSync(Buffer.concat(chunks)).length,64*(1+64*3))}
const valid=p=>{const r=.35,b=m.bounds;return p.x>=b.minX+r&&p.x<=b.maxX-r&&p.z>=b.minZ+r&&p.z<=b.maxZ-r&&!m.colliders.some(c=>c.kind==='circle'?Math.hypot(p.x-c.x,p.z-c.z)<c.r+r:Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r)};
assert.ok(valid(m.spawn));const queue=[m.spawn],seen=new Set([m.spawn.x+','+m.spawn.z]);for(let i=0;i<queue.length;i++)for(const [x,z] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const p={x:queue[i].x+x,z:queue[i].z+z},key=p.x+','+p.z;if(!seen.has(key)&&valid(p)){seen.add(key);queue.push(p)}}
for(const p of m.portals)assert.ok(queue.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.7),'Unreachable '+p.id);
assert.equal(m.districts.length,4);
assert.equal(new Set(m.districts.map(d=>d.id)).size,m.districts.length);
for(const district of m.districts){
 assert.ok(valid(district),'Blocked village marker '+district.id);
 assert.ok(queue.some(q=>Math.hypot(district.x-q.x,district.z-q.z)<1),'Unreachable village district '+district.id);
}
const kitRoot=new URL('../public/worlds/sanctuary-kit/',import.meta.url),kit=JSON.parse(readFileSync(new URL('manifest.json',kitRoot)));assert.equal(kit.assets.length,10);for(const a of kit.assets){const b=readFileSync(new URL(a.file,kitRoot));assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.length,a.bytes);assert.ok(a.vertices<=50_000)}
console.log('PASS GLB structure, embedded PNG decoding, accessors, budget, reachable portals and village districts, ten kit assets');

import {describe,it,expect} from 'vitest';
import {buildHumanPilot} from '../src/lib/playground/human-pilot.mjs';
import {inspectAvatarGlb} from '../src/lib/playground/avatar-glb';
function fixture(){
 const names=['Spine','Spine2','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','Bip01'];
 const nodes=Array.from({length:82},(_,i)=>({name:names[i]??'bone'+i,...(i===11?{translation:[0,1,0]}:i===81?{mesh:0}:{})}));
 const d={asset:{version:'2.0'},nodes,skins:[{joints:Array.from({length:80},(_,i)=>i)}],meshes:[{primitives:[{indices:0}],extras:{targetNames:['eyeBlinkLeft','eyeBlinkRight','mouthSmileLeft','mouthSmileRight','cheekSquintLeft','cheekSquintRight']}}],accessors:[{count:3}],bufferViews:[],buffers:[{byteLength:4}],images:[]};
 const s=new TextEncoder().encode(JSON.stringify(d)),n=(s.length+3)&~3,b=new Uint8Array(28+n+4),v=new DataView(b.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,b.length,true);v.setUint32(12,n,true);v.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+n);b.set(s,20);v.setUint32(20+n,4,true);v.setUint32(24+n,0x004e4942,true);return b;
}
describe('stock human motion compiler',()=>{
 it('emits deterministic self-contained GLB metadata with six clips',()=>{const a=buildHumanPilot(fixture()),b=buildHumanPilot(fixture());expect(a.bytes).toEqual(b.bytes);expect(a.report.clips).toEqual(['Idle','Walk','Sit','Wave','Dance','Smile']);expect(inspectAvatarGlb(a.bytes.slice().buffer as ArrayBuffer).animations).toHaveLength(6)});
 it('rejects a malformed asset',()=>expect(()=>buildHumanPilot(new Uint8Array(28))).toThrow());
 it('rejects altered rig',()=>{const b=fixture();b[0]=0;expect(()=>buildHumanPilot(b)).toThrow()});
});

import {describe,it,expect} from 'vitest';
import {readPilotGlb,buildHumanPilot,pilotClipNames} from '../src/lib/playground/avatar-pilot.mjs';
function fixture(){
 const names=['Hips','Spine1','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'];
 const nodes: {name:string;translation:number[];children?:number[];mesh?:number;skin?:number}[]=Array.from({length:82},(_,i)=>({name:names[i]??'Joint'+i,translation:[0,0,0]}));
 nodes[0].children=[1,7,8]; nodes[1].children=[2,3,4]; nodes[3].children=[5];nodes[4].children=[6];nodes[7].children=[9];nodes[8].children=[10];nodes[5].translation=[10,0,0];nodes[6].translation=[-10,0,0];
 Object.assign(nodes[80],{mesh:0,skin:0});
 const targetNames=['eyeBlinkLeft','eyeBlinkRight','mouthSmileLeft','mouthSmileRight',...Array.from({length:63},(_,i)=>'Target'+i)];
 const doc={asset:{version:'2.0'},nodes,skins:[{joints:Array.from({length:80},(_,i)=>i)}],meshes:[{extras:{targetNames}}],buffers:[{byteLength:4}],bufferViews:[],accessors:[]};
 const json=JSON.stringify(doc),len=(json.length+3)&~3,b=new Uint8Array(28+len+4),v=new DataView(b.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,b.length,true);v.setUint32(12,len,true);v.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+len);b.set(new TextEncoder().encode(json),20);v.setUint32(20+len,4,true);v.setUint32(24+len,0x004e4942,true);return b;
}
type Meta={asset:{copyright:string;extras:{rocketboxLicense:string}};animations:{name:string;samplers:{input:number;output:number}[];channels:{target:{path:string};sampler:number}[]}[];accessors:{bufferView:number;count:number;type:string}[];bufferViews:{byteOffset:number;byteLength:number}[];buffers:{byteLength:number}[]};
describe('stock rig animation GLB authoring',()=>{
 it('writes ten named clips, embedded license and bounded aligned buffer views',()=>{const out=buildHumanPilot(fixture());const {doc,bin}=readPilotGlb(out);const d=doc as Meta;expect(d.animations.map(a=>a.name)).toEqual([...pilotClipNames]);expect(d.animations).toHaveLength(10);expect(pilotClipNames).toContain('Speak');expect(d.asset.extras.rocketboxLicense).toContain('Copyright (c) 2020 Microsoft');expect(d.buffers[0].byteLength).toBe(bin.length);for(const b of d.bufferViews){expect(b.byteOffset%4).toBe(0);expect(b.byteOffset+b.byteLength).toBeLessThanOrEqual(bin.length)}for(const a of d.animations)for(const s of a.samplers){expect(d.accessors[s.input].count).toBeGreaterThan(1);expect(d.accessors[s.output].count).toBeGreaterThan(1)}});
 it('rejects malformed and already animated stock files',()=>{expect(()=>buildHumanPilot(new Uint8Array(8))).toThrow();expect(()=>buildHumanPilot(buildHumanPilot(fixture()))).toThrow()});
 it('keeps source bytes immutable and produces deterministic output',()=>{const b=fixture(),copy=b.slice();expect(buildHumanPilot(b)).toEqual(buildHumanPilot(b));expect(b).toEqual(copy)});
});

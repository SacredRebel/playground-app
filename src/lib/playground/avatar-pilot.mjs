// Stock-only GLB animation authoring. No network, images, or personal data.
const ID=[0,0,0,1];
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const norm=q=>{const l=Math.hypot(...q);return q.map(x=>x/l)};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const rot=(axis,a)=>[...axis.map(x=>x*Math.sin(a/2)),Math.cos(a/2)];
const vec=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3);
const align=n=>(n+3)&~3;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
function decodeAscii(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));if(/[^\x00-\x7f]/.test(s))throw Error('Expected ASCII stock metadata');return s}
export function readPilotGlb(bytes){
 const b=new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(b.length<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.length)throw Error('Invalid GLB');
 const j=v.getUint32(12,true),p=20+j;
 if(j%4||p+8>b.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(p+4,true)!==0x004e4942||p+8+v.getUint32(p,true)!==b.length)throw Error('Invalid GLB chunks');
 const doc=JSON.parse(decodeAscii(b.subarray(20,p)).trim());
 if(doc.buffers?.length!==1||doc.buffers[0].uri||doc.buffers[0].byteLength> b.length-p-8)throw Error('Expected embedded buffer');
 return {doc,bin:b.slice(p+8,p+8+doc.buffers[0].byteLength)};
}
export const pilotClipNames=['Idle','Walk','Sit','Dance','Wave','Smile','Blink','Run','Meditation','Speak'];
export function buildHumanPilot(bytes){
 const {doc:d,bin}=readPilotGlb(bytes);
 if(d.animations?.length||d.skins?.length!==1||d.skins[0].joints.length!==80||d.meshes?.length!==1||d.nodes?.length!==82)throw Error('Unsupported stock rig');
 const index=Object.fromEntries(d.nodes.map((n,i)=>[n.name,i])),meshNode=d.nodes.findIndex(n=>n.mesh===0&&n.skin===0),names=d.meshes[0].extras?.targetNames;
 if(meshNode<0||names?.length!==67||!['eyeBlinkLeft','eyeBlinkRight','mouthSmileLeft','mouthSmileRight'].every(n=>names.includes(n)))throw Error('Missing stock face targets');
 const needed=['Hips','Spine1','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'];
 if(needed.some(n=>index[n]===undefined||!d.skins[0].joints.includes(index[n])))throw Error('Missing stock joints');
 const parents=new Map();d.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parents.set(c,i)));
 const world=i=>i===undefined?ID:norm(mul(world(parents.get(i)),d.nodes[i].rotation??ID));
 const local=(n,axis,a)=>{const i=index[n],p=world(parents.get(i));return norm(mul(rot(vec(inv(p),axis),a),d.nodes[i].rotation??ID))};
 const side=n=>n.startsWith('Left')?1:-1;
 // Determine arm-side sign from actual rest direction, not names alone.
 const armDown=n=>{const i=index[n],child=index[n.replace('Arm','ForeArm')];const x=vec(world(i),d.nodes[child].translation)[0];if(Math.abs(x)<1)throw Error('Unexpected stock arm axis');return -Math.sign(x)*.95};
 const chunks=[bin];let offset=align(bin.length);if(offset>bin.length)chunks.push(new Uint8Array(offset-bin.length));
 function accessor(values,type,count,min,max){const b=new Uint8Array(values.length*4),v=new DataView(b.buffer);values.forEach((x,i)=>{if(!Number.isFinite(x))throw Error('Non-finite animation');v.setFloat32(i*4,x,true)});const bv=d.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length})-1;chunks.push(b);offset+=b.length;return d.accessors.push({bufferView:bv,componentType:5126,count,type,...(min?{min,max}:{})})-1}
 const clips=[];
 function clip(name,times,pose,face,hip){
  const input=accessor(times,'SCALAR',times.length,[times[0]],[times[times.length-1]]),samplers=[],channels=[];
  function channel(node,path,vals,type,count){const output=accessor(vals,type,count);const sampler=samplers.push({input,output,interpolation:'LINEAR'})-1;channels.push({sampler,target:{node,path}})}
  for(const n of needed.filter(n=>n!=='Hips')){
   const vals=times.flatMap((t,i)=>pose(n,t,i,times.length));channel(index[n],'rotation',vals,'VEC4',times.length);
  }
  if(hip){const rest=d.nodes[index.Hips].translation??[0,0,0];channel(index.Hips,'translation',times.flatMap((t,i)=>[rest[0],rest[1]+hip(t,i),rest[2]]),'VEC3',times.length)}
  if(face)channel(meshNode,'weights',times.flatMap((t,i)=>names.map(n=>face(n,t,i))), 'SCALAR',times.length*names.length);
  clips.push({name,samplers,channels});
 }
 function base(n){return /^(Left|Right)Arm$/.test(n)?local(n,Z,armDown(n)):d.nodes[index[n]].rotation??ID}
 const delta=(n,axis,a)=>{const p=world(parents.get(index[n]));return norm(mul(rot(vec(inv(p),axis),a),base(n)))};
 const blink=(n,i)=>n.startsWith('eyeBlink')&&i===2?.85:0;
 clip('Idle',[0,1.6,1.72,1.86,3.2],(n,t)=>n==='Spine1'?delta(n,X,.025*Math.sin(t*Math.PI/1.6)):base(n),(n,t,i)=>blink(n,i));
 clip('Walk',[0,.25,.5,.75,1],(n,t)=>{const s=Math.sin(t*2*Math.PI)*side(n);if(n.endsWith('UpLeg'))return delta(n,X,.34*s);if(/^(Left|Right)Leg$/.test(n))return delta(n,X,.45*Math.max(0,-s));if(/^(Left|Right)Arm$/.test(n))return delta(n,X,-.2*s);return base(n)},null,t=>1.1*Math.sin(t*4*Math.PI)**2);
 clip('Sit',[0,.5,1,2],(n,t)=>{const f=Math.min(t,1);if(n.endsWith('UpLeg'))return delta(n,X,-1.15*f);if(/^(Left|Right)Leg$/.test(n))return delta(n,X,1.35*f);if(n==='Spine1')return delta(n,X,.12*f);return base(n)},null,t=>-30*Math.min(t,1));
 clip('Dance',[0,.5,1,1.5,2],(n,t)=>{const w=Math.sin(t*Math.PI*2);const u=Math.cos(t*Math.PI*2);if(/^(Left|Right)Arm$/.test(n))return delta(n,Z,side(n)*(.35+.24*u));if(n==='Spine1')return delta(n,Z,.12*u);if(n.endsWith('UpLeg'))return delta(n,X,.1*w*side(n));return base(n)},null,t=>2*Math.sin(t*Math.PI)**2);
 clip('Wave',[0,.35,.7,1.05,1.4,1.75,2.1],(n,t,i)=>{if(n==='RightArm')return delta(n,Z,-armDown(n)*.95*(i===0||i===6?0:1));if(n==='RightForeArm')return delta(n,X,(i===0||i===6?0:.65+.18*Math.sin(i*Math.PI/2)));return base(n)});
 clip('Smile',[0,.4,1.4,2],n=>base(n),(n,t,i)=>n.startsWith('mouthSmile')&&(i===1||i===2)?.55:0);
 clip('Blink',[0,.12,.26],n=>base(n),(n,t,i)=>n.startsWith('eyeBlink')&&i===1?.9:0);
 // In-place prototypes, not motion capture, lip sync or collision-aware seating.
 clip('Run',[0,.15,.3,.45,.6],(n,t)=>{const s=Math.sin(t*2*Math.PI/.6)*side(n);if(n.endsWith('UpLeg'))return delta(n,X,.52*s);if(/^(Left|Right)Leg$/.test(n))return delta(n,X,.8*Math.max(0,-s));if(/^(Left|Right)Arm$/.test(n))return delta(n,X,-.35*s);if(n.endsWith('ForeArm'))return delta(n,X,.7);if(n==='Spine1')return delta(n,X,.09);return base(n)},null,t=>2.5*Math.sin(t*4*Math.PI/.6)**2);
 clip('Meditation',[0,1.5,3,4.5,6],(n,t)=>{if(n.endsWith('UpLeg'))return delta(n,X,-1.15);if(/^(Left|Right)Leg$/.test(n))return delta(n,X,1.35);if(n==='Spine1')return delta(n,X,.025*Math.sin(t*Math.PI/3));if(n.endsWith('ForeArm'))return delta(n,X,.38);return base(n)},n=>n.startsWith('eyeBlink')?.9:0,()=>-30);
 clip('Speak',[0,.15,.3,.45,.6,.75,.9],(n,t)=>n==='Head'?delta(n,Y,.035*Math.sin(t*Math.PI*2/.9)):base(n),(n,t,i)=>n==='jawOpen'?[0,.25,.08,.38,.12,.22,0][i]:n==='viseme_O'?[0,0,.2,0,.3,0,0][i]:0);
 d.animations=clips;for(const m of d.materials??[]){if(m.pbrMetallicRoughness)m.pbrMetallicRoughness.metallicFactor=0}d.buffers[0].byteLength=offset;d.asset.copyright='Copyright (c) 2020 Microsoft; MIT';d.asset.extras={...d.asset.extras,rocketboxLicense:"MIT License\n\nCopyright (c) 2020 Microsoft\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n",lemuriaPilot:'Stock human; original experimental in-place motion; no likeness or motion capture claim'};
 if(d.accessors.length>512)throw Error('Avatar accessor budget exceeded');
 const json=JSON.stringify(d);if(/[^\x00-\x7f]/.test(json))throw Error('Non-ASCII metadata');
 const jl=align(json.length),total=28+jl+offset,out=new Uint8Array(total),v=new DataView(out.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,total,true);v.setUint32(12,jl,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);v.setUint32(20+jl,offset,true);v.setUint32(24+jl,0x004e4942,true);let at=28+jl;for(const b of chunks){out.set(b,at);at+=b.length}return out;
}

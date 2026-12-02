// Original experimental motion on pinned Rocketbox stock, not personal likeness.
export function buildHumanPilot(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),l=v.getUint32(12,true),start=28+l,n=v.getUint32(20+l,true);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(24+l,true)!==0x004e4942||start+n!==bytes.length)throw Error("Invalid source GLB");
 let s="";for(let i=20;i<20+l;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,Math.min(i+8192,20+l)));
 const d=JSON.parse(s);if(d.skins?.[0]?.joints.length!==80||d.nodes.length!==82||d.animations?.length)throw Error("Unsupported source rig");
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const unit=q=>{let m=Math.hypot(...q);return q.map(x=>x/m)},inv=q=>[-q[0],-q[1],-q[2],q[3]],rotate=(q,a)=>mul(mul(q,[...a,0]),inv(q)).slice(0,3);
 const parents=new Map();d.nodes.forEach((o,i)=>(o.children||[]).forEach(c=>parents.set(c,i)));
 const rest=i=>unit(d.nodes[i].rotation||[0,0,0,1]),world=i=>parents.has(i)?unit(mul(world(parents.get(i)),rest(i))):rest(i);
 const index=name=>{let i=d.nodes.findIndex(o=>o.name===name);if(i<0)throw Error("Missing bone "+name);return i};
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],parts=[bytes.slice(start,start+n)];let offset=n;
 function acc(values,type,count,min,max){let b=new Uint8Array(values.length*4),w=new DataView(b.buffer);values.forEach((x,i)=>{if(!Number.isFinite(x))throw Error("Invalid key");w.setFloat32(i*4,x,true)});let k=d.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length})-1;parts.push(b);offset+=b.length;return d.accessors.push({bufferView:k,componentType:5126,count,type,...(min?{min,max}:{})})-1}
 const bones=["Spine","Spine2","Head","LeftArm","RightArm","LeftForeArm","RightForeArm","LeftUpLeg","RightUpLeg","LeftLeg","RightLeg"],names=d.meshes[0].extras.targetNames,mesh=d.nodes.findIndex(o=>o.mesh===0),root=index("Bip01");
 d.animations=[];
 function clip(name,times,frame){let a={name,channels:[],samplers:[]},input=acc(times,"SCALAR",times.length,[times[0]],[times.at(-1)]),f=times.map((t,k)=>frame(k,t));
 function channel(node,path,values,type,count){let output=acc(values,type,count);a.channels.push({sampler:a.samplers.push({input,output,interpolation:"LINEAR"})-1,target:{node,path}})}
 for(const b of bones){let i=index(b);channel(i,"rotation",f.flatMap(o=>{if(!o[b])return rest(i);let [axis,ang]=o[b],local=rotate(inv(world(i)),axis);return unit(mul(rest(i),[...local.map(x=>x*Math.sin(ang/2)),Math.cos(ang/2)]))}),"VEC4",times.length)}
 channel(root,"translation",f.flatMap(o=>{let p=d.nodes[root].translation;return [p[0],p[1]+(o.height||0),p[2]]}),"VEC3",times.length);
 channel(mesh,"weights",f.flatMap(o=>names.map(k=>o.face?.[k]||0)),"SCALAR",times.length*names.length);d.animations.push(a)}
 clip("Idle",[0,1,1.1,1.2,2.4,3.2],k=>({Spine2:[X,[0,.02,.02,.02,-.02,0][k]],face:k===2?{eyeBlinkLeft:1,eyeBlinkRight:1}:{}}));
 clip("Walk",[0,.2,.4,.6,.8,1],k=>{let p=k*Math.PI*2/5,t=Math.sin(p);return {LeftUpLeg:[X,.35*t],RightUpLeg:[X,-.35*t],LeftLeg:[X,.48*Math.max(0,t)],RightLeg:[X,.48*Math.max(0,-t)],LeftArm:[X,-.22*t],RightArm:[X,.22*t],Spine2:[Y,.04*t],height:.018*(1-Math.cos(2*p))}});
 clip("Sit",[0,.5,1,1.5,2],k=>{let t=[0,.5,1,1,1][k];return {LeftUpLeg:[X,-1.28*t],RightUpLeg:[X,-1.28*t],LeftLeg:[X,1.45*t],RightLeg:[X,1.45*t],Spine:[X,.1*t],height:-.34*t}});
 clip("Wave",[0,.5,1,1.3,1.6,2.1,2.6],k=>{let t=[0,.8,1,1,1,.6,0][k];return {RightArm:[Z,-1.9*t],RightForeArm:[X,[0,-.7,-.45,-.9,-.45,-.7,0][k]],Head:[Y,-.12*t],face:{mouthSmileLeft:.4*t,mouthSmileRight:.4*t}}});
 clip("Dance",[0,.3,.6,.9,1.2,1.5,1.8,2.1,2.4],k=>{let t=Math.sin(k*Math.PI/4),c=Math.sin(k*Math.PI/2);return {Spine:[Z,.12*t],Spine2:[Y,.18*c],LeftArm:[Z,.35*c],RightArm:[Z,-.35*c],LeftUpLeg:[X,.12*t],RightUpLeg:[X,-.12*t],height:.025*Math.abs(c)}});
 clip("Smile",[0,.35,1.1,1.5],k=>{let t=[0,.65,.65,0][k];return {face:{mouthSmileLeft:t,mouthSmileRight:t,cheekSquintLeft:t*.35,cheekSquintRight:t*.35}}});
 d.buffers[0].byteLength=offset;d.asset.generator="Lemuria Higher Self motion pilot";
 let json=JSON.stringify(d).replace(/[^\x00-\x7F]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0")),jl=(json.length+3)&~3,out=new Uint8Array(28+jl+offset),w=new DataView(out.buffer);w.setUint32(0,0x46546c67,true);w.setUint32(4,2,true);w.setUint32(8,out.length,true);w.setUint32(12,jl,true);w.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);w.setUint32(20+jl,offset,true);w.setUint32(24+jl,0x004e4942,true);let at=28+jl;for(const p of parts){out.set(p,at);at+=p.length}
 if(d.accessors.length>512||out.length>8*1024*1024||jl>2*1024*1024)throw Error("Pilot budget exceeded");
 for(const a of d.animations)for(const c of a.channels){let p=a.samplers[c.sampler];if(d.accessors[p.output].count!==d.accessors[p.input].count*(c.target.path==="weights"?names.length:1))throw Error("Key count mismatch")}
 return {bytes:out,report:{bytes:out.length,joints:80,triangles:d.meshes[0].primitives.reduce((a,p)=>a+d.accessors[p.indices].count/3,0),morphTargets:names.length,clips:d.animations.map(a=>a.name),accessors:d.accessors.length,images:d.images.length}};
}

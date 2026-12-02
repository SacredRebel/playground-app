import {useEffect,useRef,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Group,Matrix4,Quaternion,Vector3,DoubleSide} from 'three';
import type {WorldXRMode} from './WorldXR';
import type {Point,SanctuaryManifest} from '../../lib/playground/sanctuary';
import {horizontalSurface,TABLETOP_SCALE,teleportDestination,teleportOffset} from '../../lib/playground/sanctuary-xr';

export function SanctuaryXRStage({mode,manifest,onTeleport,children}:{mode:WorldXRMode;manifest:SanctuaryManifest;onTeleport:(p:Point)=>void;children:ReactNode}){
 const {gl}=useThree(),root=useRef<Group>(null),marker=useRef<Group>(null),source=useRef<XRHitTestSource|null>(null);
 const hit=useRef<Matrix4|null>(null),fresh=useRef(0),head=useRef<Point|null>(null),offset=useRef<Point>({x:-manifest.spawn.x,z:-manifest.spawn.z});
 const ar=mode==='immersive-ar';
 function target(frame:XRFrame,input:XRInputSource,space:XRReferenceSpace){
  const pose=frame.getPose(input.targetRaySpace,space);
  if(!pose)return null;
  const p=pose.transform.position,q=pose.transform.orientation;
  const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
  return teleportDestination(manifest,p,dir,offset.current);
 }
 useEffect(()=>{
  const session=gl.xr.getSession();if(!session)return;
  let disposed=false;
  if(ar){
   void (async()=>{try{const viewer=await session.requestReferenceSpace('viewer');if(disposed)return;const next=await session.requestHitTestSource?.({space:viewer});if(next){if(disposed)next.cancel();else source.current=next}}catch{ /* No placement without a valid hit source. */ }})();
  }
  const select=(event:XRInputSourceEvent)=>{
   const space=gl.xr.getReferenceSpace();if(!space||!root.current)return;
   if(ar){
    if(!hit.current||performance.now()-fresh.current>250)return;
    root.current.matrix.copy(hit.current);root.current.matrixWorldNeedsUpdate=true;root.current.visible=true;
   }else if(head.current&&performance.now()-fresh.current<250){
    const p=target(event.frame,event.inputSource,space);if(!p)return;
    offset.current=teleportOffset(p,head.current);root.current.position.set(offset.current.x,0,offset.current.z);onTeleport(p);
   }
  };
  session.addEventListener('select',select);
  return()=>{disposed=true;session.removeEventListener('select',select);source.current?.cancel();source.current=null;hit.current=null;head.current=null;fresh.current=0};
 // Mode, manifest and renderer are immutable for this session; target uses only mutable refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl,mode,manifest,onTeleport]);
 useFrame((_,__,frame)=>{
  if(!marker.current)return;marker.current.visible=false;hit.current=null;head.current=null;
  const space=gl.xr.getReferenceSpace();if(!frame||!space)return;
  if(ar){
   if(!source.current)return;
   const pose=frame.getHitTestResults(source.current)[0]?.getPose(space);
   if(!pose||!horizontalSurface(pose.transform.matrix))return;
   const mat=new Matrix4().fromArray(pose.transform.matrix);hit.current=mat;fresh.current=performance.now();
   marker.current.matrix.copy(mat);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;
  }else{
   const view=frame.getViewerPose(space);if(!view)return;head.current={x:view.transform.position.x,z:view.transform.position.z};fresh.current=performance.now();
   const input=Array.from(frame.session.inputSources).find(i=>i.targetRayMode==='tracked-pointer'||i.targetRayMode==='gaze');if(!input)return;
   const p=target(frame,input,space);if(!p)return;
   marker.current.matrix.makeTranslation(p.x+offset.current.x,.03,p.z+offset.current.z);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;
  }
 });
 return <>
  <group ref={root} visible={!ar} matrixAutoUpdate={!ar} position={ar?[0,0,0]:[-manifest.spawn.x,0,-manifest.spawn.z]}>
   <group scale={ar?TABLETOP_SCALE:1}>{children}{!ar&&manifest.portals.map(p=><mesh key={p.id} position={[p.x,.05,p.z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" side={DoubleSide}/></mesh>)}</group>
  </group>
  <group ref={marker} matrixAutoUpdate={false} visible={false}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={ar?[.08,.105,32]:[.24,.35,32]}/><meshBasicMaterial color="#b6f4d1" side={DoubleSide}/></mesh></group>
 </>;
}

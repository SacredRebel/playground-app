import {useEffect,useRef,type MutableRefObject,type ReactNode} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Group,Matrix4,Mesh,MeshBasicMaterial,Quaternion,Vector3,DoubleSide} from 'three';
import type {WorldXRMode} from './WorldXR';
import {canWalk,walk,type Point,type SanctuaryManifest} from '../../lib/playground/sanctuary';
import {freshHit,stickVector,raySelection,type SpatialTarget} from '../../lib/playground/spatial-controls';
import {horizontalSurface,TABLETOP_SCALE,teleportDestination,teleportOffset,trackedWalk} from '../../lib/playground/sanctuary-xr';
import {DEFAULT_COMFORT,IDENTITY_YAW,composeYaw,controllerIntent,easeVignette,fromYawRigid,seatedOffset,smoothTurn,snapTurn,toYawRigid,turnAroundHead,vignetteTarget,type ComfortSettings,type PadInput,type YawRigid} from '../../lib/playground/xr-comfort';
import {initialTracking,meaningfulMove,trackingPlaced,trackingReset,trackingStep,withTranslation,type TrackingState} from '../../lib/playground/ar-placement';

/** Shared with the DOM overlay: while two fingers pinch/twist, taps must not place or drag the model. */
export type GestureLock={active:boolean;endedAt:number};
const GESTURE_GRACE_MS=350;
type Hit={matrix:Matrix4;result:XRHitTestResult|null;at:number};
type AnchorCapable=XRHitTestResult&{createAnchor?:()=>Promise<XRAnchor>|undefined};
type TransientSession=XRSession&{requestHitTestSourceForTransientInput?:(o:{profile:string})=>Promise<XRTransientInputHitTestSource>|undefined};
type TransientFrame=XRFrame&{getHitTestResultsForTransientInput?:(s:XRTransientInputHitTestSource)=>XRTransientInputHitTestResult[]};
type RefSpaceSetter={setReferenceSpace?:(s:XRReferenceSpace)=>void};

export function SanctuaryXRStage({mode,manifest,onTeleport,children,arScale=TABLETOP_SCALE,yaw=0,smooth=false,targets=[],onInteract,ruler=false,initialPosition,resetPlacement=0,onTrackingStatus,comfort=DEFAULT_COMFORT,gesture}:{mode:WorldXRMode;manifest:SanctuaryManifest;onTeleport:(p:Point)=>void;children:ReactNode;arScale?:number;yaw?:number;smooth?:boolean;targets?:SpatialTarget[];onInteract?:(id:string)=>void;ruler?:boolean;initialPosition?:Point;resetPlacement?:number;onTrackingStatus?:(status:string)=>void;comfort?:ComfortSettings;gesture?:MutableRefObject<GestureLock>}){
 const {gl}=useThree(),root=useRef<Group>(null),marker=useRef<Group>(null),vignette=useRef<Group>(null),vignetteMat=useRef<MeshBasicMaterial>(null),source=useRef<XRHitTestSource|null>(null),transient=useRef<XRTransientInputHitTestSource|null>(null);
 const hit=useRef<Hit|null>(null),touch=useRef<Hit|null>(null),fresh=useRef(0),head=useRef<Point|null>(null),offset=useRef<Point>({x:-manifest.spawn.x,z:-manifest.spawn.z});
 const ar=mode==='immersive-ar';const start=initialPosition&&canWalk(manifest,initialPosition)?initialPosition:manifest.spawn;const lastSafe=useRef<Point>(start),needsRebase=useRef(true),lastStatus=useRef('');
 const moveSmooth=smooth||comfort.smoothMove;
 const settings=useRef({smooth:moveSmooth,targets,onInteract,onTeleport,onTrackingStatus,comfort,gesture});settings.current={smooth:moveSmooth,targets,onInteract,onTeleport,onTrackingStatus,comfort,gesture};const lastMotion=useRef(0);
 // AR placement state: tracking machine, last good matrix, optional anchor, drag-to-reposition.
 const tracking=useRef<TrackingState>(initialTracking()),placedMatrix=useRef<Matrix4|null>(null),anchor=useRef<XRAnchor|null>(null),anchorFix=useRef<Matrix4>(new Matrix4()),anchorToken=useRef(0),dragging=useRef(false),dragMoved=useRef(false);
 // VR comfort state: one flat yaw offset on top of the (optionally seated) base space.
 const baseSpace=useRef<XRReferenceSpace|null>(null),turnBase=useRef<XRReferenceSpace|null>(null),yawOffset=useRef<YawRigid>(IDENTITY_YAW),snap=useRef({armed:true}),pad=useRef({recenter:false}),vig=useRef(0);
 function status(value:string){if(lastStatus.current!==value){lastStatus.current=value;settings.current.onTrackingStatus?.(value)}}
 const gestureBusy=()=>{const g=settings.current.gesture?.current;return Boolean(g&&(g.active||performance.now()-g.endedAt<GESTURE_GRACE_MS))};
 function dropAnchor(){anchorToken.current++;try{anchor.current?.delete()}catch{/* already gone */}anchor.current=null}
 function unplace(message:string){dropAnchor();placedMatrix.current=null;dragging.current=false;tracking.current=initialTracking(performance.now());if(root.current)root.current.visible=false;status(message)}
 // The anchor is created at the surface hit H, but the model may keep a user-chosen orientation P.
 // Store C = H⁻¹·P so each frame the model is A·C (anchor pose A), preserving rotation after drags.
 function anchorAt(at:Hit|null){
  const token=++anchorToken.current;const result=at?.result??null;const create=(result as AnchorCapable|null)?.createAnchor;if(!create||!at||!placedMatrix.current)return;
  const fix=at.matrix.clone().invert().multiply(placedMatrix.current);
  try{void Promise.resolve(create.call(result)).then(a=>{if(!a)return;if(token!==anchorToken.current){try{a.delete()}catch{/* noop */}return}try{anchor.current?.delete()}catch{/* noop */}anchor.current=a;anchorFix.current=fix;tracking.current={...tracking.current,anchored:true}}).catch(()=>{/* anchors optional */})}catch{/* anchors unsupported */}
 }
 function finishDrag(){const moved=dragMoved.current;dragging.current=false;dragMoved.current=false;if(!moved||!placedMatrix.current)return false;dropAnchor();tracking.current=trackingPlaced(performance.now(),false);anchorAt(touch.current&&touch.current.result?touch.current:null);status('Model moved. Drag to move, pinch to scale, twist to rotate.');return true}
 function place(at:Hit,keepOrientation:boolean){const matrix=at.matrix;
  if(!root.current)return;const next=keepOrientation&&placedMatrix.current?withTranslation(placedMatrix.current.elements,matrix.elements):Array.from(matrix.elements);if(!next)return;
  const m=new Matrix4().fromArray(next);placedMatrix.current=m;root.current.matrix.copy(m);root.current.matrixWorldNeedsUpdate=true;root.current.visible=true;
  dropAnchor();tracking.current=trackingPlaced(performance.now(),false);anchorAt(at);status('Model placed. Drag to move, pinch to scale, twist to rotate.');
 }
 useEffect(()=>{if(ar)unplace('Scan a level surface to place the model.')
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[ar,resetPlacement]);
 function target(frame:XRFrame,input:XRInputSource,space:XRReferenceSpace){
  const pose=frame.getPose(input.targetRaySpace,space);
  if(!pose)return null;
  const p=pose.transform.position,q=pose.transform.orientation;
  const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));
  return teleportDestination(manifest,p,dir,offset.current);
 }
 function applyComfortSpace(){
  const base=baseSpace.current,xr=gl.xr as unknown as RefSpaceSetter;if(!base||typeof xr.setReferenceSpace!=='function'||typeof XRRigidTransform==='undefined')return false;
  if(!turnBase.current){const lift=seatedOffset(settings.current.comfort.seated);turnBase.current=lift?base.getOffsetReferenceSpace(new XRRigidTransform(lift.position,lift.orientation)):base}
  const o=fromYawRigid(yawOffset.current);xr.setReferenceSpace(turnBase.current.getOffsetReferenceSpace(new XRRigidTransform(o.position,o.orientation)));return true;
 }
 function turn(degrees:number){
  if(!head.current||!degrees)return;const o=turnAroundHead(head.current,degrees);if(!o)return;
  const previous=yawOffset.current;yawOffset.current=composeYaw(previous,toYawRigid(o));if(!applyComfortSpace())yawOffset.current=previous;
 }
 useEffect(()=>{
  const session=gl.xr.getSession();if(!session)return;
  let disposed=false;const space=gl.xr.getReferenceSpace();baseSpace.current=space;turnBase.current=null;yawOffset.current=IDENTITY_YAW;
  if(!ar&&settings.current.comfort.seated&&!applyComfortSpace())status('Seated height unavailable in this browser.');
  const reset=()=>{hit.current=null;touch.current=null;fresh.current=0;head.current=null;needsRebase.current=true;
   if(ar){const r=trackingReset(tracking.current,performance.now());tracking.current=r.state;if(r.state.phase==='scanning'){dropAnchor();placedMatrix.current=null;if(root.current)root.current.visible=false}status(r.message)}else status('Tracking origin changed; re-centring on your last safe position.')};
  space?.addEventListener('reset',reset);
  if(ar){
   void (async()=>{try{const viewer=await session.requestReferenceSpace('viewer');if(disposed)return;const next=await session.requestHitTestSource?.({space:viewer});if(next){if(disposed)next.cancel();else source.current=next}else if(!disposed)status('Surface detection unavailable. Use Apple Quick Look or Android Scene Viewer instead.')}catch{if(!disposed)status('Surface detection unavailable. Use Apple Quick Look or Android Scene Viewer instead.')}})();
   void (async()=>{try{const next=await (session as TransientSession).requestHitTestSourceForTransientInput?.({profile:'generic-touchscreen'});if(next){if(disposed)next.cancel();else transient.current=next}}catch{/* drag falls back to tap-to-reposition */}})();
  }
  const selectstart=(event:XRInputSourceEvent)=>{if(ar&&placedMatrix.current&&event.inputSource.targetRayMode==='screen'&&!gestureBusy()){dragging.current=true;dragMoved.current=false}};
  const select=(event:XRInputSourceEvent)=>{
   const space=gl.xr.getReferenceSpace();if(!space||!root.current||session.visibilityState!=='visible')return;
   if(ar){
    if(gestureBusy()){finishDrag();return}
    if(dragging.current&&finishDrag())return;dragging.current=false;
    const now=performance.now();const at=touch.current&&freshHit(now,touch.current.at)?touch.current:hit.current&&freshHit(now,hit.current.at)?hit.current:null;
    if(at)place(at,Boolean(placedMatrix.current));
   }else if(head.current&&freshHit(performance.now(),fresh.current)){
    const pose=event.frame.getPose(event.inputSource.targetRaySpace,space);if(!pose)return;const q=pose.transform.orientation;const dir=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w));const selected=raySelection(pose.transform.position,dir,settings.current.targets,offset.current,head.current);if(selected){settings.current.onInteract?.(selected);return}const p=target(event.frame,event.inputSource,space);if(!p)return;
    offset.current=teleportOffset(p,head.current);root.current.position.set(offset.current.x,0,offset.current.z);lastSafe.current=p;settings.current.onTeleport(p);
   }
  };
  const selectend=()=>{if(ar&&dragging.current)finishDrag()};
  session.addEventListener('selectstart',selectstart);session.addEventListener('select',select);session.addEventListener('selectend',selectend);
  return()=>{disposed=true;session.removeEventListener('selectstart',selectstart);session.removeEventListener('select',select);session.removeEventListener('selectend',selectend);space?.removeEventListener('reset',reset);source.current?.cancel();source.current=null;transient.current?.cancel();transient.current=null;dropAnchor();hit.current=null;touch.current=null;head.current=null;fresh.current=0;if(turnBase.current)(gl.xr as unknown as {setReferenceSpace?:(s:XRReferenceSpace|null)=>void}).setReferenceSpace?.(null);baseSpace.current=null;turnBase.current=null};
 // Mode, manifest and renderer are immutable for this session; handlers read only mutable refs.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[gl,mode,manifest]);
 useFrame((_,dt,frame)=>{
  if(!marker.current)return;marker.current.visible=false;hit.current=null;head.current=null;if(vignette.current)vignette.current.visible=false;
  const space=gl.xr.getReferenceSpace();if(!frame||!space)return;const xf=frame as XRFrame;const session=xf.session;const now=performance.now();
  if(ar){
   const visible=session.visibilityState==='visible';const view=visible?xf.getViewerPose(space):undefined;
   const anchorPose=anchor.current?xf.getPose(anchor.current.anchorSpace,space):undefined;
   if(tracking.current.phase!=='scanning'){
    const r=trackingStep(tracking.current,{now,viewer:Boolean(view),anchorPose:Boolean(anchorPose),visible});tracking.current=r.state;
    if(root.current){if(r.useAnchor&&anchorPose&&!dragging.current){const m=new Matrix4().fromArray(anchorPose.transform.matrix).multiply(anchorFix.current);placedMatrix.current=m;root.current.matrix.copy(m);root.current.matrixWorldNeedsUpdate=true}root.current.visible=r.show}
    status(r.message);
   }else if(!visible){status('Immersive view paused.')}else if(!view){status('Tracking lost. Hold still and slowly scan your surroundings.')}
   if(!visible||!view)return;
   // Finger hit (transient input) drives drag-to-reposition and tap-to-place at the touched point.
   if(transient.current){const results=(xf as TransientFrame).getHitTestResultsForTransientInput?.(transient.current)??[];const first=results.find(r=>r.results.length)?.results[0];const pose=first?.getPose(space);
    if(pose&&horizontalSurface(pose.transform.matrix)){touch.current={matrix:new Matrix4().fromArray(pose.transform.matrix),result:first??null,at:now};
     if(dragging.current&&!gestureBusy()&&placedMatrix.current&&root.current&&tracking.current.phase==='placed'){const next=withTranslation(placedMatrix.current.elements,pose.transform.matrix);if(next&&meaningfulMove(placedMatrix.current.elements,next)){dragMoved.current=true;placedMatrix.current.fromArray(next);root.current.matrix.copy(placedMatrix.current);root.current.matrixWorldNeedsUpdate=true}}}}
   if(gestureBusy())dragging.current=false;
   if(!source.current)return;
   const result=xf.getHitTestResults(source.current)[0];const pose=result?.getPose(space);
   if(!pose||!horizontalSurface(pose.transform.matrix)){if(tracking.current.phase==='scanning')status('Scan a level surface to place the model.');return;}
   const mat=new Matrix4().fromArray(pose.transform.matrix);hit.current={matrix:mat,result,at:now};
   if(tracking.current.phase==='scanning'||!placedMatrix.current){marker.current.matrix.copy(mat);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;status('Level surface found; tap to place.')}
  }else{
   if(session.visibilityState!=='visible'){fresh.current=0;needsRebase.current=true;status('Immersive view paused.');return;}
   const view=xf.getViewerPose(space);if(!view){needsRebase.current=true;status('Headset tracking lost; stay within your physical boundary.');return;}head.current={x:view.transform.position.x,z:view.transform.position.z};if(!Number.isFinite(head.current.x)||!Number.isFinite(head.current.z)){head.current=null;needsRebase.current=true;return;}fresh.current=now;
   const c=settings.current.comfort;const inputs:XRInputSource[]=Array.from(session.inputSources);
   const pads:PadInput[]=inputs.filter(i=>i.gamepad).map(i=>({handedness:i.handedness,axes:i.gamepad!.axes,buttons:i.gamepad!.buttons}));
   const intent=controllerIntent(pads,settings.current.smooth,pad.current);pad.current=intent.state;
   if(intent.recenter){needsRebase.current=true;status('Re-centred on your last safe position.')}
   let turnRate=0;
   if(c.turn==='snap'){const s=snapTurn(intent.turnX,snap.current,c.snapDegrees);snap.current=s.state;if(s.turn)turn(s.turn)}
   else if(c.turn==='smooth'){const d=smoothTurn(intent.turnX,dt);if(d){turn(d);turnRate=d/Math.max(dt,1e-3)}}
   if(root.current){if(needsRebase.current){offset.current=teleportOffset(lastSafe.current,head.current);root.current.position.set(offset.current.x,0,offset.current.z);needsRebase.current=false;}const result=trackedWalk(manifest,lastSafe.current,head.current,offset.current);lastSafe.current=result.position;offset.current=result.offset;root.current.position.set(offset.current.x,0,offset.current.z);status(result.corrected?'Virtual boundary reached; stay inside your physical play area.':c.turn==='off'?'VR tracking active. Teleport to move.':'VR tracking active. Teleport to move; right stick turns.');if(now-lastMotion.current>100){lastMotion.current=now;settings.current.onTeleport(result.position)}}
   let moveSpeed=0;
   if(settings.current.smooth&&root.current){const o=view.transform.orientation;const forward=new Vector3(0,0,-1).applyQuaternion(new Quaternion(o.x,o.y,o.z,o.w));const step=stickVector([0,0,intent.move[0],intent.move[1]],dt,forward);const p={x:head.current.x-offset.current.x,z:head.current.z-offset.current.z};if((step.x||step.z)&&canWalk(manifest,p)){const next=walk(manifest,p,step.x,step.z);moveSpeed=Math.hypot(next.x-p.x,next.z-p.z)/Math.max(dt,1e-3);lastSafe.current=next;offset.current=teleportOffset(next,head.current);root.current.position.set(offset.current.x,0,offset.current.z);if(now-lastMotion.current>100){lastMotion.current=now;settings.current.onTeleport(next)}}}
   // Comfort vignette: head-locked ring whose opening narrows with artificial motion only.
   vig.current=easeVignette(vig.current,vignetteTarget(c.vignette,moveSpeed,turnRate),dt);
   if(vignette.current&&vignetteMat.current&&vig.current>.02){const t=view.transform;vignette.current.position.set(t.position.x,t.position.y,t.position.z);vignette.current.quaternion.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);const opening=.34-.2*vig.current;(vignette.current.children[0] as Mesh).scale.setScalar(opening);vignetteMat.current.opacity=Math.min(1,vig.current*1.15);vignette.current.visible=true}
   const input=inputs.find(i=>i.targetRayMode==='tracked-pointer'||i.targetRayMode==='gaze');if(!input)return;
   const p=target(xf,input,space);if(!p)return;
   marker.current.matrix.makeTranslation(p.x+offset.current.x,.03,p.z+offset.current.z);marker.current.matrixWorldNeedsUpdate=true;marker.current.visible=true;
  }
 });
 return <>
  <group ref={root} visible={!ar} matrixAutoUpdate={!ar} position={ar?[0,0,0]:[-manifest.spawn.x,0,-manifest.spawn.z]}>
   <group scale={ar?arScale:1} rotation={[0,ar?yaw*Math.PI/180:0,0]}>{children}{!ar&&manifest.portals.map(p=><mesh key={p.id} position={[p.x,.05,p.z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" side={DoubleSide}/></mesh>)}</group>{ar&&ruler&&<group position={[0,.025,0]}><mesh><boxGeometry args={[1,.018,.018]}/><meshBasicMaterial color="#fff3a0"/></mesh>{[-.5,.5].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[.018,.018,.1]}/><meshBasicMaterial color="#fff3a0"/></mesh>)}</group>}
  </group>
  <group ref={marker} matrixAutoUpdate={false} visible={false}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={ar?[.08,.105,32]:[.24,.35,32]}/><meshBasicMaterial color="#b6f4d1" side={DoubleSide}/></mesh></group>
  {!ar&&<group ref={vignette} visible={false}><mesh position={[0,0,-.25]} renderOrder={999} frustumCulled={false}><ringGeometry args={[1,6,48]}/><meshBasicMaterial ref={vignetteMat} color="#000000" transparent opacity={0} depthTest={false} depthWrite={false} side={DoubleSide}/></mesh></group>}
 </>;
}

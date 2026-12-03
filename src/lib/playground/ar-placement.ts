// Architectural AR placement: touch gestures, repositioning and tracking recovery.
// Pure logic; SanctuaryXRStage and the DOM overlay apply it to WebXR poses.
import {clamp} from './spatial-controls';

export const MIN_AR_SCALE=.25;
export const MAX_AR_SCALE=4;
/** Consecutive tracked frames required before a lost model is shown again (about 130 ms at 60 Hz). */
export const RECOVERY_FRAMES=8;
/** Without an anchor, how long tracking may be lost before we ask the user to confirm placement. */
export const DRIFT_WARNING_MS=4000;
/** With an anchor, how long to wait for the anchor to re-localise before falling back to the last pose. */
export const ANCHOR_WAIT_MS=3000;

export function wrapDegrees(d:number){if(!Number.isFinite(d))return 0;const r=((d+180)%360+360)%360-180;return r===-180?180:r}
export function clampScale(s:number){return Number.isFinite(s)?clamp(s,MIN_AR_SCALE,MAX_AR_SCALE):1}

export type TouchPoint={x:number;y:number};
export type PinchStart={distance:number;angle:number;scale:number;yaw:number};
export function pinchStart(a:TouchPoint,b:TouchPoint,scale:number,yaw:number):PinchStart|null{
 if(![a.x,a.y,b.x,b.y,scale,yaw].every(Number.isFinite))return null;const distance=Math.hypot(b.x-a.x,b.y-a.y);
 return distance<24?null:{distance,angle:Math.atan2(b.y-a.y,b.x-a.x),scale,yaw};
}
/**
 * Two-finger pinch scales, twist rotates. Screen y points down, so a clockwise twist on screen
 * increases atan2; seen from above that is a clockwise (negative three.js yaw) rotation of the model.
 * Rotation snaps to 5° steps so architecture lines up with the room more easily.
 */
export function pinchUpdate(start:PinchStart,a:TouchPoint,b:TouchPoint):{scale:number;yaw:number}|null{
 if(![a.x,a.y,b.x,b.y].every(Number.isFinite))return null;const distance=Math.hypot(b.x-a.x,b.y-a.y);if(distance<1)return null;
 const turn=(Math.atan2(b.y-a.y,b.x-a.x)-start.angle)*180/Math.PI;
 return{scale:clampScale(start.scale*distance/start.distance),yaw:wrapDegrees(Math.round((start.yaw-turn)/5)*5)};
}

/** Moves a placed column-major 4×4 transform to a new surface hit while keeping its orientation. */
export function withTranslation(placed:ArrayLike<number>,hit:ArrayLike<number>):number[]|null{
 if(placed.length!==16||hit.length!==16)return null;const out=Array.from(placed);out[12]=hit[12];out[13]=hit[13];out[14]=hit[14];
 return out.every(Number.isFinite)?out:null;
}
/** Small movements of the finger should not jitter the model: ignore hits closer than 5 mm. */
export function meaningfulMove(a:ArrayLike<number>,b:ArrayLike<number>){return Math.hypot(a[12]-b[12],a[13]-b[13],a[14]-b[14])>.005}

export type TrackingPhase='scanning'|'placed'|'lost'|'recovering';
export type TrackingState={phase:TrackingPhase;since:number;stable:number;anchored:boolean;lostAt:number};
export type TrackingFrame={now:number;viewer:boolean;anchorPose:boolean;visible:boolean};
export type TrackingResult={state:TrackingState;show:boolean;useAnchor:boolean;message:string};
export const initialTracking=(now=0):TrackingState=>({phase:'scanning',since:now,stable:0,anchored:false,lostAt:0});
export function trackingPlaced(now:number,anchored:boolean):TrackingState{return{phase:'placed',since:now,stable:0,anchored,lostAt:0}}

/**
 * Per-frame tracking state machine for a placed AR model.
 * - Loss hides the model instead of letting it swim with the camera.
 * - Recovery waits for RECOVERY_FRAMES stable frames, then restores from the anchor when one exists,
 *   or from the last pose (with a reposition hint if tracking was lost long enough to drift).
 */
export function trackingStep(s:TrackingState,f:TrackingFrame):TrackingResult{
 const now=Number.isFinite(f.now)?f.now:s.since;
 if(!f.visible)return{state:s.phase==='scanning'?s:{...s,phase:'lost',stable:0,lostAt:s.phase==='lost'||s.phase==='recovering'?s.lostAt:now},show:false,useAnchor:false,message:'Immersive view paused.'};
 switch(s.phase){
  case 'scanning':return{state:s,show:false,useAnchor:false,message:'Scan a level surface to place the model.'};
  case 'placed':
   if(!f.viewer)return{state:{...s,phase:'lost',stable:0,lostAt:now},show:false,useAnchor:false,message:'Tracking lost. Hold still and slowly scan your surroundings.'};
   return{state:s,show:true,useAnchor:s.anchored&&f.anchorPose,message:s.anchored?'Model anchored. Drag to move, pinch to scale, twist to rotate.':'Model placed. Drag to move, pinch to scale, twist to rotate.'};
  case 'lost':
   if(!f.viewer)return{state:s,show:false,useAnchor:false,message:'Tracking lost. Hold still and slowly scan your surroundings.'};
   return{state:{...s,phase:'recovering',since:now,stable:1},show:false,useAnchor:false,message:'Tracking returning…'};
  case 'recovering':{
   if(!f.viewer)return{state:{...s,phase:'lost',stable:0},show:false,useAnchor:false,message:'Tracking lost. Hold still and slowly scan your surroundings.'};
   const stable=s.stable+1;
   if(stable<RECOVERY_FRAMES)return{state:{...s,stable},show:false,useAnchor:false,message:'Tracking returning…'};
   if(s.anchored&&!f.anchorPose&&now-s.since<ANCHOR_WAIT_MS)return{state:{...s,stable},show:false,useAnchor:false,message:'Relocating your placement. Look back toward where you placed the model.'};
   const drift=!s.anchored&&now-s.lostAt>=DRIFT_WARNING_MS;const fellBack=s.anchored&&!f.anchorPose;
   return{state:{...s,phase:'placed',since:now,stable:0},show:true,useAnchor:s.anchored&&f.anchorPose,message:fellBack?'Anchor not found; showing the last position. Tap a surface to reposition if needed.':drift?'Tracking restored. If the model drifted, tap a surface to reposition.':'Tracking restored.'};
  }
 }
}
/**
 * Reference-space reset (the device re-centred its origin). Anchored placements survive because the
 * anchor is re-expressed in the new space; unanchored ones must be placed again.
 */
export function trackingReset(s:TrackingState,now:number):TrackingResult{
 if(s.anchored&&s.phase!=='scanning')return{state:{...s,phase:'recovering',since:now,stable:0,lostAt:now},show:false,useAnchor:false,message:'Tracking origin changed; relocating your anchored model.'};
 return{state:initialTracking(now),show:false,useAnchor:false,message:'Tracking origin changed; scan a level surface to place the model again.'};
}

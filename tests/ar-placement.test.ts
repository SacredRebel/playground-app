import {describe,it,expect} from 'vitest';
import {ANCHOR_WAIT_MS,DRIFT_WARNING_MS,MAX_AR_SCALE,MIN_AR_SCALE,RECOVERY_FRAMES,clampScale,initialTracking,meaningfulMove,pinchStart,pinchUpdate,trackingPlaced,trackingReset,trackingStep,withTranslation,wrapDegrees,type TrackingState} from '../src/lib/playground/ar-placement';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function run(s:TrackingState,frames:{now:number;viewer:boolean;anchorPose?:boolean}[]){let last;for(const f of frames){last=trackingStep(s,{visible:true,anchorPose:false,...f});s=last.state}return last!}

describe('AR placement gestures',()=>{
 it('wraps rotation and bounds scale',()=>{expect(wrapDegrees(190)).toBe(-170);expect(wrapDegrees(-180)).toBe(180);expect(wrapDegrees(540)).toBe(180);expect(clampScale(10)).toBe(MAX_AR_SCALE);expect(clampScale(0)).toBe(MIN_AR_SCALE);expect(clampScale(NaN)).toBe(1)});
 it('pinch scales relative to the starting spread',()=>{const s=pinchStart({x:100,y:100},{x:200,y:100},1,0)!;expect(pinchUpdate(s,{x:50,y:100},{x:250,y:100})!.scale).toBeCloseTo(2);expect(pinchUpdate(s,{x:140,y:100},{x:160,y:100})!.scale).toBe(MIN_AR_SCALE)});
 it('a clockwise twist on screen turns the model clockwise from above and snaps to 5°',()=>{const s=pinchStart({x:0,y:0},{x:100,y:0},1,10)!;const r=pinchUpdate(s,{x:0,y:0},{x:0,y:100})!;expect(r.yaw).toBe(-80);expect(pinchUpdate(s,{x:0,y:0},{x:100,y:4})!.yaw%5).toBe(0)});
 it('ignores fingers that start too close together or invalid points',()=>{expect(pinchStart({x:0,y:0},{x:10,y:0},1,0)).toBeNull();expect(pinchStart({x:NaN,y:0},{x:100,y:0},1,0)).toBeNull()});
 it('drag keeps orientation and only moves translation',()=>{const placed=[0,0,-1,0,0,1,0,0,1,0,0,0,1,0,-1,1];const hit=[...I];hit[12]=2;hit[13]=.7;hit[14]=-3;expect(withTranslation(placed,hit)).toEqual([0,0,-1,0,0,1,0,0,1,0,0,0,2,.7,-3,1]);expect(withTranslation(placed,[1,2])).toBeNull();expect(meaningfulMove(placed,placed)).toBe(false);expect(meaningfulMove(placed,hit)).toBe(true)});
});

describe('AR tracking recovery',()=>{
 it('hides on loss and needs stable frames before showing again',()=>{
  let s=trackingPlaced(0,false);let r=trackingStep(s,{now:10,viewer:false,anchorPose:false,visible:true});expect(r.show).toBe(false);expect(r.state.phase).toBe('lost');s=r.state;
  r=run(s,Array.from({length:RECOVERY_FRAMES-1},(_,i)=>({now:100+i,viewer:true})));expect(r.show).toBe(false);
  r=trackingStep(r.state,{now:200,viewer:true,anchorPose:false,visible:true});expect(r.show).toBe(true);expect(r.state.phase).toBe('placed');expect(r.message).toBe('Tracking restored.');
 });
 it('a flicker during recovery restarts the count',()=>{let r=run(trackingPlaced(0,false),[{now:1,viewer:false},{now:2,viewer:true},{now:3,viewer:true},{now:4,viewer:false}]);expect(r.state.phase).toBe('lost');expect(r.show).toBe(false)});
 it('warns about drift after a long unanchored loss',()=>{const r=run(trackingPlaced(0,false),[{now:1,viewer:false},...Array.from({length:RECOVERY_FRAMES},(_,i)=>({now:DRIFT_WARNING_MS+10+i,viewer:true}))]);expect(r.show).toBe(true);expect(r.message).toMatch(/drifted/)});
 it('anchored placement waits for the anchor, then falls back to the last pose',()=>{
  const lost=run(trackingPlaced(0,true),[{now:1,viewer:false}]).state;
  let r=run(lost,Array.from({length:RECOVERY_FRAMES},(_,i)=>({now:100+i,viewer:true,anchorPose:false})));expect(r.show).toBe(false);expect(r.message).toMatch(/Relocating/);
  r=trackingStep(r.state,{now:100+ANCHOR_WAIT_MS+1,viewer:true,anchorPose:false,visible:true});expect(r.show).toBe(true);expect(r.useAnchor).toBe(false);expect(r.message).toMatch(/Anchor not found/);
  r=run(lost,Array.from({length:RECOVERY_FRAMES},(_,i)=>({now:100+i,viewer:true,anchorPose:true})));expect(r.show).toBe(true);expect(r.useAnchor).toBe(true);
 });
 it('reference resets keep anchored models and clear unanchored ones',()=>{expect(trackingReset(trackingPlaced(0,true),5).state.phase).toBe('recovering');expect(trackingReset(trackingPlaced(0,false),5).state.phase).toBe('scanning');expect(trackingReset(initialTracking(),5).state.phase).toBe('scanning')});
 it('pausing the session hides without losing placement history',()=>{const r=trackingStep(trackingPlaced(0,true),{now:5,viewer:true,anchorPose:true,visible:false});expect(r.show).toBe(false);expect(r.state.phase).toBe('lost');expect(r.state.anchored).toBe(true);expect(trackingStep(initialTracking(),{now:5,viewer:true,anchorPose:false,visible:false}).state.phase).toBe('scanning')});
});

import {useRef,type MutableRefObject} from 'react';
import {pinchStart,pinchUpdate,type PinchStart} from '../../lib/playground/ar-placement';
import type {GestureLock} from './SanctuaryXRStage';

/**
 * Transparent full-screen layer inside the WebXR DOM overlay. One finger passes through to WebXR
 * (tap to place, drag to move). Two fingers pinch to scale and twist to rotate; while they are down
 * the shared lock stops the stage from treating the touches as taps.
 */
export function ARGestureLayer({scale,yaw,onChange,lock}:{scale:number;yaw:number;onChange:(v:{scale:number;yaw:number})=>void;lock:MutableRefObject<GestureLock>}){
 const points=useRef(new Map<number,{x:number;y:number}>()),start=useRef<PinchStart|null>(null),live=useRef({scale,yaw});live.current={scale,yaw};
 function begin(){const [a,b]=[...points.current.values()];start.current=a&&b?pinchStart(a,b,live.current.scale,live.current.yaw):null;lock.current={active:Boolean(start.current),endedAt:lock.current.endedAt}}
 function end(id:number){points.current.delete(id);if(points.current.size<2){if(lock.current.active)lock.current={active:false,endedAt:performance.now()};start.current=null}else begin()}
 return <div className="xr-gesture-layer" aria-hidden="true"
  onPointerDown={e=>{if(e.pointerType!=='touch')return;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.current.size===2)begin()}}
  onPointerMove={e=>{if(!points.current.has(e.pointerId))return;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!start.current||points.current.size!==2)return;const [a,b]=[...points.current.values()];const next=pinchUpdate(start.current,a,b);if(next)onChange(next)}}
  onPointerUp={e=>end(e.pointerId)} onPointerCancel={e=>end(e.pointerId)}/>;
}

// Walking controller, from lemuria-worlds SanctuaryJourney: held WASD / arrows move the person in
// even steps, diagonals are no faster, and typing in a field never moves anyone.
import {useCallback,useEffect,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Vector3} from 'three';
import type {Position} from './types';

export const walkKeys:Record<string,[number,number]>={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
export const circleBounds=(radius:number)=>(next:Position):Position=>{const d=Math.hypot(next.x,next.z);return d<=radius?next:{x:next.x*radius/d,z:next.z*radius/d}};
export function stepToward(p:Position,keys:Iterable<string>,length:number,bounds:(p:Position)=>Position):Position{
 let dx=0,dz=0;
 for(const k of keys){const d=walkKeys[k];if(d){dx+=d[0];dz+=d[1]}}
 const l=Math.hypot(dx,dz);
 return l?bounds({x:p.x+dx/l*length,z:p.z+dz/l*length}):p;
}

// `bounds` keeps the person on walkable ground (a world passes its navigation map).
export function useWalk({bounds,spawn={x:0,z:0},enabled=true}:{bounds:(p:Position)=>Position;spawn?:Position;enabled?:boolean}){
 const [position,setPosition]=useState<Position>(spawn);
 const limit=useRef(bounds);limit.current=bounds;
 const step=useCallback((dx:number,dz:number,length=.5)=>setPosition(p=>limit.current({x:p.x+dx*length,z:p.z+dz*length})),[]);
 const reset=useCallback(()=>setPosition(spawn),[spawn.x,spawn.z]);
 useEffect(()=>{
  if(!enabled)return;
  const held=new Set<string>();let last=0,frame=0;
  const name=(e:KeyboardEvent)=>e.key.length===1?e.key.toLowerCase():e.key;
  const down=(e:KeyboardEvent)=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;const k=name(e);if(walkKeys[k]){e.preventDefault();held.add(k)}};
  const up=(e:KeyboardEvent)=>{held.delete(name(e))};
  const clear=()=>held.clear();
  const loop=(t:number)=>{if(t-last>=50){last=t;if(held.size)setPosition(p=>stepToward(p,held,.12,limit.current))}frame=requestAnimationFrame(loop)};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);frame=requestAnimationFrame(loop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)};
 },[enabled]);
 return {position,setPosition,step,reset};
}

// A third-person camera that eases after the walker. Put it inside the Canvas.
export function FollowCamera({target,offset=[0,1.6,4.2],height=.95}:{target:Position;offset?:[number,number,number];height?:number}){
 const desired=useRef(new Vector3());
 useFrame(({camera},dt)=>{desired.current.set(target.x+offset[0],offset[1],target.z+offset[2]);camera.position.lerp(desired.current,Math.min(1,dt*5));camera.lookAt(target.x,height,target.z)});
 return null;
}

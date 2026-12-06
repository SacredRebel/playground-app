// A thumb stick for phones (keys do the same on a keyboard). While held, it steps the walker evenly.
import {useEffect,useRef,useState,type PointerEvent} from 'react';

// Offset from the centre -> walking direction, never longer than 1.
export function stickVector(dx:number,dy:number,radius:number):[number,number]{
 const length=Math.hypot(dx,dy);if(length<radius*.15)return [0,0];
 const scale=1/Math.max(length,radius);return [dx*scale,dy*scale];
}

export function Joystick({onStep}:{onStep:(x:number,z:number,length:number)=>void}){
 const [knob,setKnob]=useState<[number,number]>([0,0]);
 const held=useRef<[number,number]>([0,0]),timer=useRef(0),step=useRef(onStep);step.current=onStep;
 const stop=()=>{window.clearInterval(timer.current);timer.current=0;held.current=[0,0];setKnob([0,0])};
 useEffect(()=>stop,[]);
 function move(e:PointerEvent<HTMLDivElement>){
  const r=e.currentTarget.getBoundingClientRect();held.current=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width/2);setKnob(held.current);
 }
 function down(e:PointerEvent<HTMLDivElement>){
  e.currentTarget.setPointerCapture(e.pointerId);move(e);
  if(!timer.current)timer.current=window.setInterval(()=>{const [x,z]=held.current;if(x||z)step.current(x,z,.12)},50);
 }
 return <div role="img" aria-label="Walking joystick: drag to walk, or use arrow keys or WASD" onPointerDown={down} onPointerMove={e=>{if(timer.current)move(e)}} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
  className="relative h-28 w-28 shrink-0 touch-none select-none rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--pg-card)_70%,transparent)] shadow-[0_0_24px_-8px_var(--pg-accent)]">
  <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-[var(--pg-accent)] opacity-90" style={{transform:`translate(calc(-50% + ${knob[0]*32}px), calc(-50% + ${knob[1]*32}px))`}}/>
 </div>;
}

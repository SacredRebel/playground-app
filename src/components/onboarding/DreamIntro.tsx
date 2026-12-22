import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

// The first open: soft clouds, a rise into light, a fall through the clouds onto the globe (~7 s).
// Shown once per device; Skip is there from the first second; reduced motion gets a calm fade.
// Layered radial gradients moved by transform and opacity only: no blur, no canvas, so a phone without a GPU keeps up.
export const INTRO_KEY='pg.intro';
export const NAME_KEY='pg.guestName';
export const introSeen=()=>{try{return localStorage.getItem(INTRO_KEY)==='done'}catch{return true}};

const CLOUDS=[
 {l:-20,t:8,w:90,h:46,d:0,c:'255,255,255'},{l:40,t:-6,w:80,h:42,d:.4,c:'238,228,255'},
 {l:-10,t:52,w:85,h:44,d:.2,c:'255,246,232'},{l:45,t:58,w:80,h:42,d:.6,c:'255,255,255'},
 {l:10,t:28,w:90,h:40,d:.3,c:'232,240,255'},{l:-30,t:78,w:95,h:40,d:.5,c:'250,244,255'},
];

export function DreamIntro({onDone}:{onDone:()=>void}){
 const [stage,setStage]=useState<'fly'|'ask'|'leave'>('fly');
 const [name,setName]=useState('');
 const calm=useRef(typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
 useEffect(()=>{const t=setTimeout(()=>setStage(s=>s==='fly'?'ask':s),calm?900:6600);return()=>clearTimeout(t)},[calm]);
 const finish=(keep?:string)=>{
  try{localStorage.setItem(INTRO_KEY,'done');if(keep?.trim())localStorage.setItem(NAME_KEY,keep.trim().slice(0,40))}catch{/* private mode: shows again next time */}
  setStage('leave');setTimeout(onDone,calm?200:700);
 };
 // A portal: the frame's scroll box has `contain: layout`, which would trap a fixed layer inside it (under the bars).
 return createPortal(<div role="dialog" aria-modal="true" aria-label="Welcome to Playground" data-stage={stage} className={'pg-dream fixed inset-0 z-[70] overflow-hidden'+(calm?' pg-dream-calm':'')}>
  <div className="pg-dream-sky absolute inset-0" aria-hidden/>
  <div className="pg-dream-light absolute inset-0" aria-hidden/>
  <div className="pg-dream-clouds absolute inset-0" aria-hidden>
   {CLOUDS.map((c,i)=><span key={i} className="pg-dream-cloud absolute rounded-[50%]" style={{left:c.l+'%',top:c.t+'%',width:c.w+'vmax',height:c.h+'vmax',animationDelay:c.d+'s',background:`radial-gradient(closest-side,rgba(${c.c},.95),rgba(${c.c},.55) 45%,rgba(${c.c},0))`}}/>)}
  </div>
  <p className="pg-dream-line absolute inset-x-0 top-[38%] px-6 text-center text-2xl font-semibold text-[#2a2140] sm:text-3xl" style={{fontFamily:'var(--pg-heading-font)'}} aria-live="polite">{stage==='fly'?'Breathe in…':''}</p>
  {stage!=='fly'&&<div className="pg-dream-scrim absolute inset-0 bg-[#02030a]/55" aria-hidden/>}
  {stage!=='fly'&&<form onSubmit={e=>{e.preventDefault();finish(name)}} className="pg-dream-ask absolute inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto max-w-sm space-y-3 rounded-3xl border border-[#d8b46a]/60 bg-[#0b1020] p-5 text-[#f4efe4] shadow-[0_20px_60px_rgba(0,0,0,.6)]">
   <h2 className="text-xl font-semibold text-white" style={{fontFamily:'var(--pg-heading-font)'}}>Welcome to Playground</h2>
   <label className="block text-base text-[#f4efe4]" htmlFor="pg-dream-name">What should we call you?</label>
   <input id="pg-dream-name" value={name} onChange={e=>setName(e.target.value)} autoComplete="nickname" maxLength={40} placeholder="Your name" className="min-h-11 w-full rounded-full border border-[#d8b46a]/50 bg-[#141a30] px-4 text-base text-white placeholder:text-[#b9b2a3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d8b46a]"/>
   <div className="flex flex-wrap gap-2">
    <button type="submit" className="min-h-11 flex-1 rounded-full bg-[#d8b46a] px-4 font-semibold text-[#1a1408] hover:bg-[#e6c47c]">Land on the globe</button>
    <button type="button" onClick={()=>finish()} className="min-h-11 flex-1 rounded-full border border-[#f4efe4]/60 px-4 text-[#f4efe4] hover:bg-white/10">Continue as guest</button>
   </div>
   <p className="text-sm text-[#cfc8b8]">No sign-up needed. Your name stays on this device.</p>
  </form>}
  {stage==='fly'&&<button type="button" onClick={()=>finish()} className="pg-dream-skip absolute left-1/2 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 -translate-x-1/2 min-h-11 rounded-full bg-[#0b1020]/85 px-5 text-sm font-semibold text-white ring-1 ring-white/40">Skip</button>}
 </div>,document.body);
}

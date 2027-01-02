import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '../ui/button';

// The first open: soft clouds, a rise into light, a fall through the clouds onto the globe (~7 s), then the welcome:
// words and a field in the opening scene itself, beside the globe, with the page's bars in reach. Never a box on top.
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

// light: the clouds cover the page. reveal: they part. ask: the welcome. leave: Skip fades the light away.
export type IntroStage='light'|'reveal'|'ask'|'leave'|'done';

export function DreamIntro({stage,setStage}:{stage:IntroStage;setStage:(s:IntroStage)=>void}){
 const [name,setName]=useState('');
 const calm=useRef(typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
 const title=useRef<HTMLHeadingElement>(null);
 const flying=stage==='light'||stage==='reveal';
 const finish=(keep?:string)=>{
  try{localStorage.setItem(INTRO_KEY,'done');if(keep?.trim())localStorage.setItem(NAME_KEY,keep.trim().slice(0,40))}catch{/* private mode: shows again next time */}
  setStage(flying?'leave':'done');
 };
 useEffect(()=>{
  const next={light:['reveal',calm?900:4000],reveal:['ask',calm?0:2600],leave:['done',calm?200:700]} as const;
  if(stage==='ask')title.current?.focus({preventScroll:true}); // the next Tab is the name field; no phone keyboard pops up
  if(!(stage in next))return;
  const [to,ms]=next[stage as keyof typeof next],t=setTimeout(()=>setStage(to),ms);
  return()=>clearTimeout(t);
 },[stage,calm,setStage]);
 // Nothing under the light can be reached by keyboard: Tab finds Skip, Escape skips.
 useEffect(()=>{
  if(!flying)return;
  const root=document.getElementById('root'),esc=(e:KeyboardEvent)=>{if(e.key==='Escape')finish()};
  root?.setAttribute('inert','');window.addEventListener('keydown',esc);
  return()=>{root?.removeAttribute('inert');window.removeEventListener('keydown',esc)};
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[flying]);
 return <>
  {/* A portal: the frame's scroll box has `contain: layout`, which would trap a fixed layer inside it (under the bars). */}
  {(flying||stage==='leave'||(calm&&stage==='ask'))&&createPortal(<section aria-label={flying?'Welcome to Playground':undefined} aria-hidden={flying?undefined:true} data-stage={stage} className={'pg-dream fixed inset-0 z-[70] overflow-hidden'+(calm?' pg-dream-calm':'')}>
   <div className="pg-dream-sky absolute inset-0" aria-hidden/>
   <div className="pg-dream-light absolute inset-0" aria-hidden/>
   <div className="pg-dream-clouds absolute inset-0" aria-hidden>
    {CLOUDS.map((c,i)=><span key={i} className="pg-dream-cloud absolute rounded-[50%]" style={{left:c.l+'%',top:c.t+'%',width:c.w+'vmax',height:c.h+'vmax',animationDelay:c.d+'s',background:`radial-gradient(closest-side,rgba(${c.c},.95),rgba(${c.c},.55) 45%,rgba(${c.c},0))`}}/>)}
   </div>
   <p className="pg-dream-line absolute inset-x-0 top-[38%] px-6 text-center text-2xl font-semibold text-[#2a2140] sm:text-3xl" style={{fontFamily:'var(--pg-heading-font)'}}>Breathe in…</p>
   {flying&&<button type="button" onClick={()=>finish()} className="pg-dream-skip absolute left-1/2 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 -translate-x-1/2 min-h-11 rounded-full bg-[#0b1020]/85 px-5 text-sm font-semibold text-white ring-1 ring-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b1020]">Skip</button>}
  </section>,document.body)}
  {stage==='ask'&&<section aria-label="Welcome to Playground" className="pg-dream-ask fixed inset-x-4 bottom-20 z-20 mx-auto max-w-sm text-white [text-shadow:0_1px_8px_#02030a] sm:bottom-24 landscape:bottom-auto landscape:left-8 landscape:right-auto landscape:top-1/2 landscape:mx-0 landscape:w-80">
   <form onSubmit={e=>{e.preventDefault();finish(name)}} className="space-y-3">
    <h1 ref={title} tabIndex={-1} className="text-2xl font-semibold !outline-none portrait:sm:text-3xl" style={{fontFamily:'var(--pg-heading-font)'}}>Welcome to Playground</h1>
    <label className="block text-base" htmlFor="pg-dream-name">What should we call you?</label>
    <input id="pg-dream-name" value={name} onChange={e=>setName(e.target.value)} autoComplete="nickname" enterKeyHint="go" maxLength={40} placeholder="Your name" className="min-h-11 w-full rounded-full border border-white/40 bg-[#0b1020]/70 px-4 text-base text-white placeholder:text-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]"/>
    <div className="grid grid-cols-2 gap-2">
     <Button type="submit" className="rounded-full [text-shadow:none] px-2 font-semibold">Land on the globe</Button>
     <Button type="button" variant="outline" onClick={()=>finish()} className="rounded-full border-white/50 bg-[#0b1020]/40 px-2 text-white hover:bg-white/10 hover:text-white">Continue as guest</Button>
    </div>
    <p className="text-sm text-white/80">No sign-up needed. Your name stays on this device.</p>
   </form>
  </section>}
 </>;
}

import {useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion';
import {Check,Globe2,Target,UserRound,Sparkles} from 'lucide-react';
import {PageHeader} from '../components/PageHeader';
import {useNodeCatalog} from '../hooks/useNodes';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useHumanAvatar} from '../contexts/HumanAvatarContext';
import {categories} from '../lib/playground/adapter';
import {portalCommunities,portalTargets} from '../components/portal/portalTargets';

function Gateway({open}:{open:boolean}){return <svg viewBox="0 0 200 200" className="h-36 w-36 shrink-0 text-[#D8B36A] sm:h-44 sm:w-44" aria-hidden fill="none" stroke="currentColor">
 <circle cx="100" cy="100" r="92" strokeWidth="1.2" opacity=".45"/><circle cx="100" cy="100" r="84" strokeWidth=".6" opacity=".35" strokeDasharray="2 5"/>
 <path d="M58 176V98a42 42 0 0184 0v78" fill={open?'url(#portal-glow)':'none'} strokeWidth="6" style={{transition:'fill .6s'}}/><path d="M68 176V99a32 32 0 0164 0v77" strokeWidth="1.3" opacity=".7"/>
 {[0,1,2,3,4,5].map(i=><circle key={i} cx={100+13*Math.cos(i*Math.PI/3)} cy={112+13*Math.sin(i*Math.PI/3)} r="13" strokeWidth="1" opacity=".9"/>)}<circle cx="100" cy="112" r="13" strokeWidth="1"/>
 <circle cx="100" cy="44" r="4" fill="currentColor"/><path d="M28 176H172" strokeWidth="2"/>
 <defs><radialGradient id="portal-glow" cx=".5" cy=".7" r=".6"><stop stopColor="#FFE3A3" stopOpacity=".55"/><stop offset="1" stopColor="#D8B36A" stopOpacity="0"/></radialGradient></defs></svg>}

const CARD='rounded-2xl border border-[#EACC88]/25 bg-[linear-gradient(160deg,#1b2440,#10172b)] p-4 text-[#F7E7C1] sm:p-5';
const PILL='rounded-full border px-3 py-1.5 text-sm capitalize transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EACC88] ';
const ON='border-[#EACC88] bg-[#D8B36A] text-[#1a1406] shadow-[0_0_16px_rgba(216,179,106,.45)]';
const OFF='border-[#EACC88]/35 bg-white/5 hover:bg-white/10';
const CTA='inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EACC88] ';

function Step({n,title,icon,done,children,still}:{n:number;title:string;icon:ReactNode;done:boolean;children:ReactNode;still:boolean}){
 return <motion.section initial={still?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:still?0:n*.08,duration:.45}} className={CARD} aria-labelledby={'step-'+n}>
  <h2 id={'step-'+n} className="mb-3 flex items-center gap-3 font-semibold"><span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full border '+(done?'border-[#EACC88] bg-[#D8B36A] text-[#1a1406]':'border-[#EACC88]/40 text-[#EACC88]')}>{done?<Check className="h-4 w-4" aria-hidden/>:n}</span>{icon}{title}</h2>
  {children}</motion.section>
}

export default function CommunityPortal(){
 const {nodes,status}=useNodeCatalog();const {value}=useHigherSelf();const {model}=useHumanAvatar();const still=Boolean(useReducedMotion());
 const communities=portalCommunities(nodes);const [picked,setPicked]=useState('');const [category,setCategory]=useState('');
 const node=communities.find(n=>n.id===picked)??communities[0];const go=node&&portalTargets(node,category);
 const done=[Boolean(value.name||model),Boolean(picked),Boolean(category)];const ready=done.filter(Boolean).length;
 const labels=['Character','Community','Purpose','Step through'];
 return <main className="min-h-screen bg-[radial-gradient(ellipse_at_50%_0%,#1f2a48,#0e1426_55%,#0a0f1d)]"><PageHeader/><section className="mx-auto max-w-4xl space-y-4 px-4 pt-24 pb-28">
  <header className="flex flex-col items-center gap-5 rounded-3xl border border-[#EACC88]/30 bg-[radial-gradient(ellipse_at_25%_20%,#2a3658,#121a30_65%)] p-6 text-center text-[#F7E7C1] sm:flex-row sm:text-left"><Gateway open={ready===3}/><div><p className="text-[11px] uppercase tracking-[.25em] text-[#EACC88]">Playground · community entry</p><h1 className="mt-1 text-3xl font-bold sm:text-4xl">Community portal</h1><p className="mt-2 text-sm text-[#F7E7C1]/85">Bring your character, choose a community and a way to help, then step through. Nothing here joins you to anything: joining happens on a verified community's card, after you sign in.</p></div></header>
  <ol aria-label="Journey progress" className="grid grid-cols-4 gap-2 text-[11px] uppercase tracking-wider text-[#F7E7C1]/70">{labels.map((l,i)=>{const on=i<3?done[i]:ready===3;return <li key={l} className="space-y-1"><span className="block h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[#D8B36A] transition-[width] duration-500" style={{width:on?'100%':'0%'}}/></span><span className={on?'text-[#EACC88]':''}>{l}<span className="sr-only">{on?' · done':' · to do'}</span></span></li>})}</ol>
  <Step n={1} title="Your character" icon={<UserRound className="h-5 w-5 text-[#EACC88]" aria-hidden/>} done={done[0]} still={still}>
   <p className="text-sm">{value.name||model?<><span className="font-medium">{value.name||'Unnamed traveller'}</span> · {model?model.name.replace(/-pilot\.glb$/i,''):'built-in character'}</>:'No character yet. Make one, or step through as a guest.'}</p>
   <div className="mt-3 flex flex-wrap gap-2"><Link className={PILL+OFF} to="/avatar">Avatar System</Link><Link className={PILL+OFF} to="/higher-self">Higher Self</Link></div></Step>
  <Step n={2} title="Choose a community" icon={<Globe2 className="h-5 w-5 text-[#EACC88]" aria-hidden/>} done={done[1]} still={still}>
   {status==='loading'?<p role="status">Loading communities…</p>:!communities.length?<p>No communities are published yet.</p>:<div role="radiogroup" aria-label="Communities" className="grid gap-2 sm:grid-cols-2">{communities.map(n=><button key={n.id} type="button" role="radio" aria-checked={node?.id===n.id} onClick={()=>setPicked(n.id)} className={'rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EACC88] '+(node?.id===n.id?'border-[#EACC88] bg-[#D8B36A]/10 shadow-[0_0_20px_rgba(216,179,106,.18)]':'border-[#EACC88]/20 bg-white/[.03] hover:bg-white/[.07]')}><span className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{n.name}</span><span className="rounded-full border border-[#EACC88]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#EACC88]">{n.status}</span></span>{n.description&&<span className="mt-1 block text-xs text-[#F7E7C1]/70">{n.description}</span>}</button>)}</div>}
   {status==='preview'&&<p className="mt-2 text-xs text-[#F7E7C1]/60">Preview directory: concept and demo cards, not verified operating communities.</p>}</Step>
  <Step n={3} title="Choose how you help" icon={<Target className="h-5 w-5 text-[#EACC88]" aria-hidden/>} done={done[2]} still={still}>
   <div role="radiogroup" aria-label="Mission themes" className="flex flex-wrap gap-2">{categories.map(c=><button key={c} type="button" role="radio" aria-checked={category===c} className={PILL+(category===c?ON:OFF)} onClick={()=>setCategory(category===c?'':c)}>{c}</button>)}</div></Step>
  <AnimatePresence mode="wait">{node&&go&&<motion.section key={node.id} initial={still?false:{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} exit={still?undefined:{opacity:0}} transition={{duration:.35}} className={CARD+' border-[#EACC88]/60 shadow-[0_0_40px_-10px_rgba(216,179,106,.45)]'} aria-labelledby="step-4">
   <h2 id="step-4" className="mb-3 flex items-center gap-3 font-semibold"><span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full border '+(ready===3?'border-[#EACC88] bg-[#D8B36A] text-[#1a1406]':'border-[#EACC88]/40 text-[#EACC88]')}>4</span><Sparkles className="h-5 w-5 text-[#EACC88]" aria-hidden/>Step through · {node.name}</h2>
   <div className="flex flex-wrap gap-2">
    {go.world&&<a className={CTA+'bg-[#D8B36A] text-[#1a1406] shadow-[0_0_24px_rgba(216,179,106,.5)] hover:bg-[#EACC88]'} href={go.world} target="_blank" rel="noreferrer">{`Enter ${node.name} Worlds`}</a>}
    <Link className={CTA+(go.world?'border border-[#EACC88]/50 hover:bg-white/10':'bg-[#D8B36A] text-[#1a1406] hover:bg-[#EACC88]')} to={go.missions}>{category?`Discover ${category} missions`:'Discover missions'}</Link>
    <Link className={CTA+'border border-[#EACC88]/50 hover:bg-white/10'} to={go.card}>Open community card</Link>
   </div>
   <p className="mt-3 text-sm text-[#F7E7C1]/75">{go.joinOpen&&status==='published'?'This community is verified: join it from its card once you are signed in.':`Joining is not open: ${node.name} is a ${node.status}${status==='published'?'':' card in the preview directory'}. You can still explore and take public missions.`}</p></motion.section>}</AnimatePresence>
 </section></main>
}

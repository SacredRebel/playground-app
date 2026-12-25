import {useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {AnimatePresence,motion} from 'framer-motion';
import {useInterfaceTheme} from '../components/theme/InterfaceTheme';
import {Check,Globe2,Target,UserRound,Sparkles} from 'lucide-react';
import {useNodeCatalog} from '../hooks/useNodes';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useHumanAvatar} from '../contexts/HumanAvatarContext';
import {categories} from '../lib/playground/adapter';
import {portalCommunities,portalTargets,portalProgress} from '../components/portal/portalTargets';
import {LemuriaJoin} from '../components/community/LemuriaJoin';
import {LEMURIA_ID} from '../lib/playground/lemuria-membership';
import {LoadingCards} from '../components/kit/Status';

function Gateway({open}:{open:boolean}){return <svg viewBox="0 0 200 200" className="h-24 w-24 shrink-0 text-[var(--pg-accent)] sm:h-44 sm:w-44" aria-hidden fill="none" stroke="currentColor">
 <circle cx="100" cy="100" r="92" strokeWidth="1.2" opacity=".45"/><circle cx="100" cy="100" r="84" strokeWidth=".6" opacity=".35" strokeDasharray="2 5"/>
 <path d="M58 176V98a42 42 0 0184 0v78" fill={open?'url(#portal-glow)':'none'} strokeWidth="6" style={{transition:'fill .6s'}}/><path d="M68 176V99a32 32 0 0164 0v77" strokeWidth="1.3" opacity=".7"/>
 {[0,1,2,3,4,5].map(i=><circle key={i} cx={100+13*Math.cos(i*Math.PI/3)} cy={112+13*Math.sin(i*Math.PI/3)} r="13" strokeWidth="1" opacity=".9"/>)}<circle cx="100" cy="112" r="13" strokeWidth="1"/>
 <circle cx="100" cy="44" r="4" fill="currentColor"/><path d="M28 176H172" strokeWidth="2"/>
 <defs><radialGradient id="portal-glow" cx=".5" cy=".7" r=".6"><stop style={{stopColor:'var(--pg-accent)',stopOpacity:.55}}/><stop offset="1" style={{stopColor:'var(--pg-accent)',stopOpacity:0}}/></radialGradient></defs></svg>}

const CARD='rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] bg-[linear-gradient(160deg,var(--pg-glow),var(--pg-card))] p-4 text-[var(--pg-text)] sm:p-5';
const PILL='inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-sm capitalize transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] ';
const ON='border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] font-semibold';
const OFF='border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]';
const CTA='inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] ';

function Step({n,title,icon,done,children,still}:{n:number;title:string;icon:ReactNode;done:boolean;children:ReactNode;still:boolean}){
 return <motion.section initial={still?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:still?0:n*.08,duration:.45}} className={CARD} aria-labelledby={'step-'+n}>
  <h2 id={'step-'+n} className="mb-3 flex items-center gap-3 font-semibold"><span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full border '+(done?'border-[var(--pg-accent)] bg-[var(--pg-fill)] text-[var(--pg-on-accent)]':'border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] text-[var(--pg-accent)]')}>{done?<Check className="h-4 w-4" aria-hidden/>:n}</span>{icon}{title}</h2>
  {children}</motion.section>
}

// The community portal: bring your character, pick a community and a purpose, step through.
// Lives inside Explore (its Portal view; /portal opens it there).
export function PortalJourney(){
 const {nodes,status}=useNodeCatalog();const {value}=useHigherSelf();const {model}=useHumanAvatar();const {still}=useInterfaceTheme();
 const communities=portalCommunities(nodes);const [picked,setPicked]=useState('');const [category,setCategory]=useState('');
 const node=communities.find(n=>n.id===picked)??communities[0];const go=node&&portalTargets(node,category);
 const done=portalProgress(Boolean(value.name||model),Boolean(node),Boolean(category));const ready=done.slice(0,3).filter(Boolean).length;
 const labels=['Character','Community','Purpose','Step through'];
 return <section aria-labelledby="portal-title" className="space-y-4">
  <header className="flex flex-col items-center gap-2 rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_25%_20%,var(--pg-glow),var(--pg-card)_65%)] p-4 text-center text-[var(--pg-text)] sm:gap-5 sm:p-6 sm:flex-row sm:text-left"><Gateway open={ready===3}/><div><p className="text-[11px] uppercase tracking-[.25em] text-[var(--pg-accent)]">Playground · community entry</p><h2 id="portal-title" className="mt-1 text-2xl font-semibold sm:text-3xl">Community portal</h2><p className="mt-2 text-sm text-[color-mix(in_srgb,var(--pg-text)_85%,transparent)]">Bring your character, choose a community and a way to help, then step through. Nothing here joins you without asking: Lemuria opens an online membership in step 4; other communities are joined on a verified community's card, after you sign in.</p></div></header>
  <ol aria-label="Journey progress" className="grid grid-cols-4 gap-2 text-[11px] uppercase tracking-wider text-[color-mix(in_srgb,var(--pg-text)_70%,transparent)]">{labels.map((l,i)=>{const on=done[i];return <li key={l} className="space-y-1"><span className="block h-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]"><span className="block h-full rounded-full bg-[var(--pg-fill)] transition-[width] duration-500" style={{width:on?'100%':'0%'}}/></span><span className={on?'text-[var(--pg-accent)]':''}>{l}<span className="sr-only">{i===3?' · not entered':on?' · done':' · to do'}</span></span></li>})}</ol>
  <Step n={1} title="Your character" icon={<UserRound className="h-5 w-5 text-[var(--pg-accent)]" aria-hidden/>} done={done[0]} still={still}>
   <p className="text-sm">{value.name||model?<><span className="font-medium">{value.name||'Unnamed traveller'}</span> · {model?model.name.replace(/-pilot\.glb$/i,''):'built-in character'}</>:'No character yet. Make one, or step through as a guest.'}</p>
   <div className="mt-3 flex flex-wrap gap-2"><Link className={PILL+OFF} to="/avatar">Character</Link><Link className={PILL+OFF} to="/higher-self">Higher Self</Link></div></Step>
  <Step n={2} title="Choose a community" icon={<Globe2 className="h-5 w-5 text-[var(--pg-accent)]" aria-hidden/>} done={done[1]} still={still}>
   {status==='loading'?<LoadingCards count={2} label="Loading communities…"/>:!communities.length?<div className="space-y-2"><p>No communities are published yet.</p><Link className={PILL+OFF} to="/community-applications">Propose a community</Link></div>:<div role="radiogroup" aria-label="Communities" className="grid gap-2 sm:grid-cols-2">{communities.map(n=><button key={n.id} type="button" role="radio" aria-checked={node?.id===n.id} onClick={()=>setPicked(n.id)} className={'rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] '+(node?.id===n.id?'border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_10%,transparent)] shadow-[0_0_20px_color-mix(in_srgb,var(--pg-accent)_18%,transparent)]':'border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_3%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_7%,transparent)]')}><span className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{n.name}</span><span className="rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--pg-accent)]">{n.status}</span></span>{n.description&&<span className="mt-1 block text-xs text-[color-mix(in_srgb,var(--pg-text)_70%,transparent)]">{n.description}</span>}</button>)}</div>}
   {status==='preview'&&<p className="mt-2 text-xs text-[color-mix(in_srgb,var(--pg-text)_60%,transparent)]">Preview directory: concept and demo cards, not verified operating communities.</p>}</Step>
  <Step n={3} title="Choose how you help" icon={<Target className="h-5 w-5 text-[var(--pg-accent)]" aria-hidden/>} done={done[2]} still={still}>
   <div role="radiogroup" aria-label="Mission themes" className="flex flex-wrap gap-2">{categories.map(c=><button key={c} type="button" role="radio" aria-checked={category===c} className={PILL+(category===c?ON:OFF)} onClick={()=>setCategory(category===c?'':c)}>{c}</button>)}</div></Step>
  <AnimatePresence mode="wait">{node&&go&&<motion.section key={node.id} initial={still?false:{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} exit={still?undefined:{opacity:0}} transition={{duration:.35}} className={CARD+' border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)] shadow-[0_0_40px_-10px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]'} aria-labelledby="step-4">
   <h2 id="step-4" className="mb-3 flex items-center gap-3 font-semibold"><span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full border '+(ready===3?'border-[var(--pg-accent)] bg-[var(--pg-fill)] text-[var(--pg-on-accent)]':'border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] text-[var(--pg-accent)]')}>4</span><Sparkles className="h-5 w-5 text-[var(--pg-accent)]" aria-hidden/>Step through · {node.name}</h2>
   <div className="flex flex-wrap gap-2">
    {go.frame?<Link className={CTA+'bg-[var(--pg-fill)] text-[var(--pg-on-accent)]'} to={go.frame}>Enter Lemuria Worlds</Link>:go.world?<a className={CTA+'bg-[var(--pg-fill)] text-[var(--pg-on-accent)]'} href={go.world} target="_blank" rel="noreferrer">Open {node.name} Worlds in a new tab</a>:null}
    <Link className={CTA+(go.world?'border border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]':'bg-[var(--pg-fill)] text-[var(--pg-on-accent)] hover:bg-[var(--pg-fill)]')} to={go.missions}>{category?`Discover ${category} missions`:'Discover missions'}</Link>
    <Link className={CTA+'border border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)] hover:bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]'} to={go.card}>Open community card</Link>
   </div>
   {node.id===LEMURIA_ID?<div className="mt-3"><LemuriaJoin/></div>:<p className="mt-3 text-sm text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{go.joinOpen&&status==='published'?'This community is verified: join it from its card once you are signed in.':`Joining is not open: ${node.name} is a ${node.status}${status==='published'?'':' card in the preview directory'}. You can still explore and discover available missions.`}</p>}</motion.section>}</AnimatePresence>
 </section>
}

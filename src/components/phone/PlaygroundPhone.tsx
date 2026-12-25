// The phone in your pocket: one holographic panel, in the page at Home and over a community's world.
// It only shows what existing hooks already know; where there is nothing, it says so.
import {useEffect,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
import {EmptyState} from '../kit/Page';
import {InPlace} from '../kit/InPlace';
import {useBackClose} from '../../hooks/useBackClose';
import {Glyph} from '../theme/Glyph';
import {useActiveMissions} from '../../hooks/useActiveMissions';
import {useMyCommunities} from '../../hooks/useCommunityParticipation';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {useIdentity} from '../../contexts/IdentityContext';
import {FINANCE_PAGES} from '../../lib/flags';
import {chooseNextAction} from '../../lib/playground/next-action';
import {PersonalGuide} from '../guide/PersonalGuide';
import {paths as higherSelfPaths} from '../../lib/playground/higher-self';

export const phoneApps=[
 {id:'today',label:'Home',emoji:'🏠'},{id:'globe',label:'Globe',emoji:'🌍'},{id:'communities',label:'Communities',emoji:'🏡'},{id:'missions',label:'Missions',emoji:'🌱'},
 {id:'projects',label:'Projects',emoji:'📋'},{id:'evolve',label:'Higher Self',emoji:'✨'},{id:'guide',label:'Guide',emoji:'🧭'},{id:'character',label:'Character',emoji:'👤'},
 {id:'messages',label:'Messages',emoji:'🔗'},{id:'wallet',label:'Wallet',emoji:'👛'},{id:'settings',label:'Settings',emoji:'⚙️'},
] as const;
export type PhoneApp=typeof phoneApps[number]['id'];

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';
const card='rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] p-4 space-y-1';
const SURFACE='flex flex-col overflow-hidden border-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)] bg-[radial-gradient(120%_50%_at_50%_0%,var(--pg-glow),var(--pg-card)_70%)] text-foreground outline-none';

// Over a world, pages open in a new tab so the world keeps running.
function Go({to,inWorld,children}:{to:string;inWorld:boolean;children:ReactNode}){
 return <Link to={to} target={inWorld?'_blank':undefined} rel={inWorld?'noopener noreferrer':undefined} className={'flex min-h-11 items-center justify-center rounded-full bg-[var(--pg-fill)] px-4 text-sm font-medium text-[var(--pg-on-accent)] '+ring}>{children}{inWorld?' ↗':''}</Link>;
}

function Today({inWorld}:{inWorld:boolean}){
 const {value,loading,error}=useHigherSelf();const {data:progress,signedIn,connected}=useVerifiedProgress();const memberships=useMyCommunities();const {active,unavailable,retry}=useActiveMissions();
 const next=chooseNextAction({signedIn,connected,characterLoading:loading,characterError:Boolean(error),characterNamed:Boolean(value.name),activeMissionCount:active?.length??null,missionsUnavailable:unavailable,membershipsLoading:memberships.loading,membershipsUnavailable:Boolean(memberships.error),membershipCount:memberships.data.length});
 if(!signedIn)return <><EmptyState emoji="☀️" title="Explore at your own pace">Visit worlds without an account. Sign in only when you want to save or participate.</EmptyState><Go to={next.to} inWorld={inWorld}>{next.label}</Go><Go to="/account" inWorld={inWorld}>Sign in</Go></>;
 return <>
  <div className={card}><h3 className="font-semibold">{value.name||'Your Higher Self'}</h3><p className="text-sm text-muted-foreground">{progress?`${progress.rank} · ${progress.verifiedXp} verified XP · contribution streak ${progress.streak} days`:'Progress is not available right now.'}</p></div>
  <div className={card}><h3 className="font-semibold"><Glyph e="🌱"/> Open missions</h3><p className="text-sm text-muted-foreground">{unavailable?'Mission service unavailable.':active===null?'Loading…':active.length||'None right now.'}</p>{unavailable&&<button type="button" className="min-h-11 underline" onClick={retry}>Retry active missions</button>}</div>
  <div className={card}><h3 className="font-semibold"><Glyph e="🏡"/> Communities</h3><p className="text-sm text-muted-foreground">{memberships.loading?'Loading…':memberships.error?'Membership status unavailable.':memberships.data.map(m=>m.name).join(', ')||'None joined yet.'}</p></div>
  <div className={card}><p className="text-sm text-muted-foreground">{next.reason}</p><Go to={next.to} inWorld={inWorld}>{next.label}</Go></div>
  <Go to="/higher-self/practice" inWorld={inWorld}>Today's practice and goals</Go>
  <Go to="/progress" inWorld={inWorld}>Evolve — my journey</Go>
  <Go to="/dashboard" inWorld={inWorld}>Open the dashboard</Go>
 </>;
}

function Missions({inWorld}:{inWorld:boolean}){
 const {active,unavailable,retry}=useActiveMissions();const {session}=useIdentity();
 return <>
  {!session?<EmptyState emoji="🌱" title="No missions to show">Sign in to see the missions you accepted.</EmptyState>
   :unavailable?<div className={card}><p role="status">Your missions are unavailable right now.</p><button type="button" className="min-h-11 underline" onClick={retry}>Retry active missions</button></div>:active===null?<p role="status" className="text-sm">Loading…</p>
   :!active.length?<EmptyState emoji="🌱" title="No open missions">Choose one when you are ready.</EmptyState>
   :<ul className="space-y-2">{active.map(i=><li key={i.instanceId} className={card}><Link className={'underline '+ring} target={inWorld?'_blank':undefined} to={'/missions/'+i.mission.id}>{i.mission.id}</Link><p className="text-sm text-muted-foreground">{i.state.replace(/_/g,' ')}</p></li>)}</ul>}
  <Go to="/missions" inWorld={inWorld}>Find a mission</Go>
 </>;
}

function Projects({inWorld}:{inWorld:boolean}){
 return <><EmptyState emoji="📋" title="Projects">Open the project workspace. Legacy project boards are not shown as private account data here.</EmptyState><Go to="/projects" inWorld={inWorld}>Open Projects</Go><Go to="/world-builder#world-library" inWorld={inWorld}>Reopen my worlds</Go><Go to="/explore/black-mountain" inWorld={inWorld}>Start from a residence concept</Go></>;
}

function Communities({inWorld}:{inWorld:boolean}){
 const memberships=useMyCommunities();const {session}=useIdentity();
 return <>
  <div className={card}><h3 className="font-semibold"><Glyph e="🏡"/> Your communities</h3>{!session?<p className="text-sm text-muted-foreground">Sign in to see the communities you joined. You can explore every community as a guest.</p>
   :memberships.loading?<p role="status" className="text-sm">Loading…</p>:memberships.error?<p role="status" className="text-sm">Membership status unavailable.</p>
   :memberships.data.length?<ul className="space-y-1">{memberships.data.map(m=><li key={m.id}><Link className={'inline-flex min-h-11 items-center underline '+ring} target={inWorld?'_blank':undefined} rel={inWorld?'noopener noreferrer':undefined} to={'/node/'+m.id}>{m.name}</Link></li>)}</ul>:<p className="text-sm text-muted-foreground">None joined yet.</p>}</div>
  <div className={card}><h3 className="font-semibold"><Glyph e="⛰️"/> Black Mountain · concept</h3><p className="text-sm text-muted-foreground">Ten conceptual residences for the proposed Lemuria headquarters.</p></div>
  <Go to="/explore/black-mountain" inWorld={inWorld}>Inspect the residences</Go>
  <Go to="/explore" inWorld={inWorld}>Explore all communities</Go>
 </>;
}

function Character({inWorld}:{inWorld:boolean}){
 const {value,loading,error,signedIn}=useHigherSelf();
 const swatch=(c:string,label:string)=><span className="inline-flex items-center gap-1 text-xs"><span aria-hidden className="inline-block h-4 w-4 rounded-full border" style={{background:c}}/>{label}</span>;
 return <>
  <div className={card}><h3 className="font-semibold">{loading?'Loading your character…':value.name||'Your character'}</h3>
   {error?<p role="status" className="text-sm">Your character could not be loaded.</p>:<div className="flex flex-wrap gap-3 pt-1">{swatch(value.skin,'Skin')}{swatch(value.outfit,'Outfit')}{swatch(value.hair,'Hair')}</div>}
   <p className="text-sm text-muted-foreground">Path: {higherSelfPaths.find(x=>x.id===value.path)?.label??'not chosen'} · {signedIn?'saved with your account where you consented':'saved on this device'}</p></div>
  <p className="text-xs text-muted-foreground">Worlds receive only your body and colours, never your name or account.</p>
  <Go to="/avatar" inWorld={inWorld}>Change appearance in the studio</Go>
 </>;
}

function Evolve({inWorld}:{inWorld:boolean}){
 const {data,signedIn,error}=useVerifiedProgress();const {value}=useHigherSelf();
 return <><div className={card}><h3 className="font-semibold"><Glyph e="✨"/> {value.name||'Your Higher Self'}</h3><p className="text-sm">Who you are becoming: your goals, practice and learning pathways.</p><Go to="/pathways" inWorld={inWorld}>Learning pathways</Go></div><div className={card}><h3 className="font-semibold">Virtual gameplay</h3><p className="text-sm">Where supported, world achievements are saved on this device. They never award verified XP.</p><Go to="/worlds" inWorld={inWorld}>Explore worlds</Go></div><div className={card}><h3 className="font-semibold">Private personal development</h3><p className="text-sm">Your own goals and practice. No XP or public ranking.</p><Go to="/higher-self/practice" inWorld={inWorld}>Goals and practice</Go></div><div className={card}><h3 className="font-semibold">Independently verified contributions</h3><p role="status" className="text-sm">{data?data.verifiedXp.toLocaleString()+' verified XP · '+data.completedCount+' verified '+(data.completedCount===1?'mission':'missions'):error?'Verified progress unavailable.':signedIn?'Loading verified progress…':'Sign in to see verified progress.'}</p><Go to="/progress" inWorld={inWorld}>Explore all six paths</Go></div></>;
}

function Screen({app,inWorld}:{app:PhoneApp;inWorld:boolean}){
 if(app==='today')return <Today inWorld={inWorld}/>;
 if(app==='communities')return <Communities inWorld={inWorld}/>;
 if(app==='character')return <Character inWorld={inWorld}/>;
 if(app==='guide')return <PersonalGuide compact inWorld={inWorld}/>;
 if(app==='evolve')return <Evolve inWorld={inWorld}/>;
 if(app==='missions')return <Missions inWorld={inWorld}/>;
 if(app==='projects')return <Projects inWorld={inWorld}/>;
 if(app==='globe')return <><div className={card+' text-center'}><p aria-hidden className="text-6xl"><Glyph e="🌍"/></p><p className="text-sm text-muted-foreground">Every community on Earth, and the ones that live online.</p></div><Go to="/explore" inWorld={inWorld}>Explore communities and worlds</Go><Go to="/" inWorld={inWorld}>Open the globe</Go></>;
 if(app==='messages')return <><EmptyState emoji="🔗" title="Messages live in Connect">They are not shown on the phone yet.</EmptyState><Go to="/connect" inWorld={inWorld}>Open Connect</Go></>;
 if(app==='wallet')return FINANCE_PAGES?<><EmptyState emoji="👛" title="Wallet preview · test network only">Nothing here is real money. No purchases, swaps or transfers.</EmptyState><Go to="/wallet" inWorld={inWorld}>Open the wallet</Go></>:<EmptyState emoji="👛" title="The wallet is not switched on">No balances or tokens are shown until it is.</EmptyState>;
 return <><Go to="/settings" inWorld={inWorld}>Settings</Go><Go to="/avatar" inWorld={inWorld}>My character</Go><Go to="/account" inWorld={inWorld}>Profile and account</Go></>;
}

// `app` is the open screen, or null when the phone is in your pocket. P takes it out and puts it back.
export function PlaygroundPhone({app,onApp,inWorld=false,worldInputNotice}:{app:PhoneApp|null;onApp:(app:PhoneApp|null)=>void;inWorld?:boolean;worldInputNotice?:string}){
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key.toLowerCase()!=='p'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;
   e.preventDefault();onApp(app?null:'today');
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[app,onApp]);
 useBackClose(inWorld&&app!==null,()=>onApp(null)); // at home InPlace does this
 const title=<span className="pg-heading text-lg">Playground phone</span>;
 const inside=<>
  {inWorld&&worldInputNotice&&<p role="status" className="px-5 pt-2 text-xs text-muted-foreground">{worldInputNotice}</p>}
  <nav aria-label="Phone apps" className="grid grid-cols-4 gap-1.5 px-3 py-3">{phoneApps.filter(a=>a.id!=='wallet'||FINANCE_PAGES).map(a=><button type="button" key={a.id} aria-pressed={app===a.id} onClick={()=>onApp(a.id)} className={'flex min-h-16 flex-col items-center justify-center gap-1 rounded-3xl border text-[11px] transition-colors '+ring+(app===a.id?' border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)]':' border-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)]')}><span aria-hidden className="text-2xl text-[var(--pg-accent)]"><Glyph e={a.emoji}/></span>{a.label}</button>)}</nav>
  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-6">{app&&<Screen app={app} inWorld={inWorld}/>}</div>
 </>;
 // At home the phone opens in the page, beside the room. Over a community's world it stays the in-game phone, over the world.
 if(!inWorld)return app&&<InPlace label="Playground phone" closeLabel="Close the phone" onClose={()=>onApp(null)} className={SURFACE+' pg-in-side absolute inset-0 z-30 sm:left-auto sm:w-[min(390px,60%)] sm:border-l'}><div className="flex min-h-14 items-center px-5 pr-16 pt-1"><h2>{title}</h2></div>{inside}</InPlace>;
 return <Dialog.Root open={app!==null} onOpenChange={open=>{if(!open)onApp(null)}}>
  <Dialog.Portal>
   <Dialog.Overlay className="fixed inset-0 z-[115] bg-[color-mix(in_srgb,var(--pg-bg)_35%,transparent)]"/>
   <Dialog.Content aria-describedby={undefined} className={SURFACE+' pg-themed fixed inset-0 z-[120] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 sm:inset-auto sm:bottom-4 sm:right-4 sm:top-4 sm:w-[390px] sm:rounded-[2.4rem] sm:border'}>
    <div className="flex items-center justify-between px-5 pt-3"><Dialog.Title>{title}</Dialog.Title><Dialog.Close aria-label="Close the phone" className={'grid h-11 w-11 place-items-center rounded-full '+ring}><X className="h-5 w-5" aria-hidden/></Dialog.Close></div>
    {inside}
   </Dialog.Content>
  </Dialog.Portal>
 </Dialog.Root>;
}

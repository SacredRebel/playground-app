import {Page} from '../components/kit/Page';
import {Card,Fold} from '../components/kit/Section';
import {Note} from '../components/kit/Chip';
import {InPlace} from '../components/kit/InPlace';
import {LoadingCards} from '../components/kit/Status';
import {ContributionPreferences} from '../components/ContributionPreferences';
import {Link} from 'react-router-dom';
import {useMemo,useState,type ReactNode} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {EvolutionPanel} from '../components/spatial/EvolutionPanel';
import {MyCommunities} from '../components/community/CommunityParticipation';
import {Figure} from '../components/profile/ProfileSummary';
import {useVerifiedProgress} from '../hooks/useVerifiedProgress';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useMyCommunities} from '../hooks/useCommunityParticipation';
import {useActiveMissions} from '../hooks/useActiveMissions';
import {paths} from '../lib/playground/higher-self';
import {menu} from '../lib/playground/navigation';
import {quickLinks,reviewSections} from '../lib/playground/member-dashboard';
import {parseDevicePractice,practiceKey} from '../lib/playground/practice';
import {nextUnlock,practiceWeek} from '../lib/playground/today';
import {FINANCE_PAGES} from '../lib/flags';
import {ArrowRight,LayoutGrid,Search} from 'lucide-react';
import {Glyph} from '../components/theme/Glyph';
import {chooseNextAction} from '../lib/playground/next-action';
import {NAME_KEY} from '../components/onboarding/DreamIntro';
const guestNameNow=()=>{try{return localStorage.getItem(NAME_KEY)}catch{return null}};
const devicePractice=(scope:string)=>{try{return parseDevicePractice(localStorage.getItem(practiceKey(scope)))}catch{return parseDevicePractice(null)}};
const TAP='inline-flex min-h-11 items-center underline';
const QUIET='inline-flex min-h-11 min-w-11 items-center text-muted-foreground underline decoration-[color-mix(in_srgb,var(--pg-text)_25%,transparent)] transition-colors duration-150 hover:text-[var(--pg-text)]';
const ALONE='flex min-h-11 w-fit items-center underline';
const SOFT_BOX='space-y-1 rounded-3xl bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)] p-4';

// Today, the home screen (P2): your character and one next step on top, then live tiles, the week's ring and the next unlock.
// Everything else that was here before is one tap away: the folds below and "All of Playground", a searchable sheet of icons.
export default function MemberDashboard(){
 const {session,loading}=useIdentity();const guest=Boolean(backend&&!session);
 const label=session?'Private member workspace':guest?'Demo preview':'Local preview — accounts are not connected';
 return <Page eyebrow="Playground · Today · Your Playground dashboard" title="Overview" purpose="Your Higher Self, today's practice, your missions and how you are evolving."
  note={session?undefined:<Note kind="preview" label={label}>{guest?<>Demo · sign in to make it yours. A preview of your private workspace. Free participation; no wallet or purchase required. <Link className="underline" to="/account?next=dashboard">Sign in to Playground</Link></>:'Accounts are not connected in this preview, so nothing here is saved to an account.'}</Note>}>
  {backend&&loading?<LoadingCards label="Checking your account…"/>:<Workspace key={session?.user.id??'preview'} guest={guest}/>}
 </Page>
}

// A progress ring: the filled share of the week, the number in the middle.
function Ring({done,of,label}:{done:number;of:number;label:string}){
 const r=24,c=2*Math.PI*r;
 return <svg viewBox="0 0 60 60" className="h-14 w-14 shrink-0 lg:h-24 lg:w-24" role="img" aria-label={label}>
  <circle cx="30" cy="30" r={r} fill="none" strokeWidth="6" className="stroke-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]"/>
  <circle cx="30" cy="30" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke="var(--pg-accent)" strokeDasharray={c} strokeDashoffset={c*(1-done/of)} transform="rotate(-90 30 30)" className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300"/>
  <text x="30" y="35" textAnchor="middle" className="fill-[var(--pg-text)] text-[15px] font-semibold">{done}</text>
 </svg>;
}

// One live tile: an icon, what it is, and its real state in a few words.
function Tile({to,emoji,title,value}:{to:string;emoji:string;title:string;value:ReactNode}){
 return <Link to={to} className="group flex min-h-[72px] flex-col justify-between gap-1.5 rounded-3xl border bg-card p-3 sm:min-h-[88px] sm:gap-2 sm:p-4 outline-none transition-[border-color,transform] duration-150 hover:border-[color-mix(in_srgb,var(--pg-accent)_55%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] active:scale-[.98] motion-reduce:active:scale-100">
  <span className="flex items-center justify-between gap-2"><span aria-hidden className="text-2xl text-[var(--pg-accent)]"><Glyph e={emoji}/></span><ArrowRight aria-hidden className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"/></span>
  <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="block truncate text-sm text-muted-foreground">{value}</span></span>
 </Link>;
}

// Every page of Playground as icons, with a search: the "All of Playground" sheet, opened in place.
function AllOfPlayground({role,onClose}:{role:string|null;onClose():void}){
 const [q,setQ]=useState('');
 const t=q.trim().toLowerCase();
 const groups=useMemo(()=>menu(role,FINANCE_PAGES).map(g=>({...g,items:g.items.filter(i=>!t||(i.label+' '+i.detail+' '+g.label).toLowerCase().includes(t))})).filter(g=>g.items.length),[t,role]);
 const quick=quickLinks(FINANCE_PAGES).filter(i=>!t||(i.label+' '+i.detail).toLowerCase().includes(t));
 const icon='flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl p-2 text-center outline-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--pg-text)_6%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]';
 return <InPlace label="All of Playground" onClose={onClose} closeLabel="Close All of Playground" className="pg-in-place relative space-y-4 rounded-3xl border bg-card p-4 sm:p-5">
  <h2 className="pr-12 text-lg font-semibold">All of Playground</h2>
  <label className="relative block max-w-md"><span className="sr-only">Search every page</span><Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input type="search" enterKeyHint="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search every page" className="h-11 pl-9"/></label>
  {quick.length>0&&<nav aria-label="Quick links"><h3 className="mb-1 text-sm font-semibold text-muted-foreground">Quick links</h3><div className="flex flex-wrap gap-2">{quick.map(i=><Button key={i.path} asChild variant="outline" size="sm" className="min-h-11"><Link to={i.path}><span aria-hidden><Glyph e={i.emoji}/></span>{i.label}</Link></Button>)}</div></nav>}
  {groups.map(g=><nav key={g.id} aria-label={g.label+' pages'}><h3 className="mb-1 text-sm font-semibold text-muted-foreground">{g.label}</h3>
   <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4 lg:grid-cols-6">{g.items.map(i=><li key={i.path}><Link to={i.path} title={i.detail} className={icon}><span aria-hidden className="text-2xl text-[var(--pg-accent)]"><Glyph e={i.emoji}/></span><span className="text-xs font-medium leading-tight">{i.label}</span><span className="sr-only">{i.detail}</span></Link></li>)}</ul>
  </nav>)}
  {!groups.length&&!quick.length&&<p className="text-sm text-muted-foreground">No page matches. Try another word.</p>}
 </InPlace>;
}

function Workspace({guest}:{guest:boolean}){
 const {session,profile,role}=useIdentity();const {data:progress}=useVerifiedProgress();const {value,loading,error}=useHigherSelf();const memberships=useMyCommunities();
 const {active,unavailable,retry}=useActiveMissions();
 const [all,setAll]=useState(false);
 const guestName=guestNameNow();
 const path=paths.find(p=>p.id===value.path);const review=reviewSections(role);
 const week=practiceWeek(devicePractice(session?.user.id??'guest'));
 const unlock=nextUnlock(progress?progress.verifiedXp:null);
 const next=chooseNextAction({signedIn:Boolean(session),connected:Boolean(backend),characterLoading:loading,characterError:Boolean(error),characterNamed:Boolean(value.name),activeMissionCount:active?.length??null,missionsUnavailable:unavailable,membershipsLoading:memberships.loading,membershipsUnavailable:Boolean(memberships.error),membershipCount:memberships.data.length});
 const mission=!session?'Sign in to see yours':unavailable?'Unavailable right now':active===null?'Loading…':active.length?active.length+' active':'None active';
 const first=memberships.data[0];
 const community=memberships.loading?'Loading…':memberships.error?'Unavailable right now':first?first.name+(memberships.data.length>1?' +'+(memberships.data.length-1):''):'Find yours';
 const earned=progress?progress.verifiedXp.toLocaleString()+' XP · '+progress.rank:session?'No verified XP yet':'Sign in to earn';
 return <>
  {/* You first, one thing at a time: a clear first line, the one next step with the only gold button, then three quiet links. */}
  <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
  <Card className="flex flex-col justify-between gap-4" aria-labelledby="hs-card">
   <div className="flex items-center gap-4">
    <Link to="/avatar" aria-label="My character" className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]"><Figure skin={value.skin} hair={value.hair} outfit={value.outfit}/></Link>
    <div className="min-w-0 space-y-1.5"><h2 id="hs-card" className="text-2xl font-semibold leading-tight sm:text-3xl">{session?(profile?.display_name?'Welcome, '+profile.display_name:'Welcome to Playground'):guestName?'Welcome, '+guestName:'Explore your future workspace'}</h2>
     <p className="text-sm leading-snug text-muted-foreground"><span className="text-primary"><Glyph e="☀️"/> One next step</span> · {next.reason}</p></div>
   </div>
   <div className="flex flex-wrap gap-2"><Button asChild size="lg" className="max-sm:w-full"><Link to={next.to}>{next.label}<ArrowRight className="h-4 w-4" aria-hidden/></Link></Button>{guest&&next.to!=='/enter/lemuria'&&<Button asChild variant="outline"><Link to="/enter/lemuria">Explore a world as a guest</Link></Button>}</div>
   <div className="border-t border-[color-mix(in_srgb,var(--pg-text)_10%,transparent)] pt-2 text-sm text-muted-foreground">
    <p>{loading?'Loading Higher Self…':error?'Higher Self unavailable':value.name?'Higher Self: '+value.name:'Create your Higher Self to begin.'}{value.name&&!loading&&!error&&<> · Contribution path: {path?.label}</>}</p>
    <p className="flex flex-wrap gap-x-5"><Link className={QUIET} to="/avatar">My character</Link><Link className={QUIET} to="/account">Set up my profile</Link><Link className={QUIET} to="/progress">Evolve</Link></p>
    {session&&<p className="text-xs">Account permissions: {role??'Unavailable'}. Your chosen contribution path does not grant administrative access.</p>}
   </div>
  </Card>
  {/* The week, and what unlocks next. */}
  <Card className="flex items-center gap-4 lg:flex-col lg:justify-center lg:text-center" role="group" aria-label="This week">
   <Ring done={week.count} of={7} label={week.count+' of the last 7 days with practice done'}/>
   <div className="min-w-0 text-sm">
    <p className="font-semibold">{week.count} of 7 practice days{week.today?' · done today':''}</p>
    <p className="text-muted-foreground">{unlock?(unlock.known?unlock.xpToGo.toLocaleString()+' verified XP until '+unlock.look:'Next unlock: '+unlock.look+' at '+unlock.atXp+' verified XP'):'All contribution rank milestones reached.'}</p>
   </div>
  </Card>
  </div>
  <nav aria-label="Your places" className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
   <Tile to={active?.length?'/my-missions':'/missions'} emoji="🌱" title="Mission" value={mission}/>
   <Tile to="/higher-self/practice" emoji="🌅" title="Practice" value={week.today?'Done today':'Not yet today'}/>
   <Tile to="/home" emoji="🏠" title="World" value="My room"/>
   <Tile to={FINANCE_PAGES?'/wallet':'/my-assets'} emoji="👛" title="Wallet" value={FINANCE_PAGES?'Test network only':'Assets'}/>
   <Tile to={first?'/node/'+first.id:'/portal'} emoji="🏡" title="Community" value={community}/>
   <Tile to="/progress" emoji="🏅" title="Earned" value={earned}/>
  </nav>
  {all?<AllOfPlayground role={role} onClose={()=>setAll(false)}/>:<Button type="button" variant="outline" className="min-h-14 w-full justify-start gap-3 rounded-3xl text-base" aria-expanded={false} onClick={()=>setAll(true)}><LayoutGrid className="h-5 w-5 text-[var(--pg-accent)]" aria-hidden/>All of Playground<span className="ml-auto hidden text-sm font-normal text-muted-foreground min-[400px]:inline">Every place, with search</span></Button>}
  <Fold emoji="🌱" title="Missions and communities" summary="Active missions, challenges, your communities and how you like to help.">
   <div className="grid gap-3 md:grid-cols-3">
    <section className={SOFT_BOX} aria-labelledby="active-missions"><h3 id="active-missions" className="text-sm font-medium text-primary"><Glyph e="🌱"/> Playground library</h3>{!session?<p className="text-sm text-muted-foreground">Sign in to see the missions you accepted.</p>:unavailable?<div className="space-y-2"><p role="status" className="text-sm">Your missions are unavailable right now. No mission status has been confirmed.</p><Button type="button" size="sm" variant="outline" onClick={retry}>Retry active missions</Button></div>:active===null?<p role="status" className="text-sm">Loading…</p>:active.length?<ul className="space-y-1 text-sm">{active.slice(0,4).map(i=><li key={i.instanceId}><Link className={TAP} to={'/missions/'+i.mission.id}>{i.mission.id}</Link> <span className="text-muted-foreground">· {i.state.replace(/_/g,' ')}</span></li>)}</ul>:<p className="text-sm">None active. <Link className={TAP} to="/missions">Choose one</Link></p>}<Link className={TAP+' text-sm'} to="/my-missions">My missions</Link></section>
    <section className={SOFT_BOX}><h3 className="text-sm font-medium text-primary"><Glyph e="🏡"/> Community</h3>{session&&memberships.loading?<p role="status" className="text-sm">Loading your communities…</p>:session&&memberships.error?<div className="space-y-2"><p role="status" className="text-sm">Your communities are unavailable right now. Membership has not been confirmed.</p><Button type="button" size="sm" variant="outline" onClick={memberships.retry}>Retry communities</Button></div>:session&&memberships.data.length?<ul className="space-y-1 text-sm">{memberships.data.map(m=><li key={m.id}><Link className={TAP} to={'/node/'+m.id}>{m.name}</Link></li>)}</ul>:<p className="text-sm text-muted-foreground">Join a verified community to see its missions. <Link className={ALONE} to="/portal">Community portal</Link></p>}</section>
    <section className={SOFT_BOX}><h3 className="text-sm font-medium text-primary"><Glyph e="🏆"/> Playground challenges</h3><p className="text-sm text-muted-foreground">Team campaigns across regions.</p><Link className={TAP+' text-sm'} to="/challenges">See challenges</Link></section>
   </div>
   <div className="grid gap-4">{session?<MyCommunities/>:<section className="rounded-2xl border border-dashed p-4"><h2 className="font-semibold">My communities</h2><p className="text-sm text-muted-foreground">{guest?'Demo: sign in to join a verified community.':'Accounts are not connected in this preview.'}</p></section>}</div>
   <ContributionPreferences uid={session?.user.id}/>
  </Fold>
  <Fold emoji="🌅" title="Practice and progress" summary="Goals and daily practice, and your independently verified contributions.">
   <div className="grid gap-4 md:grid-cols-2">
    <Card className="flex flex-col items-start gap-2" aria-labelledby="practice"><p className="text-sm text-primary">Today's practice · Personal</p><h2 id="practice" className="flex items-center gap-2 text-lg font-semibold"><span aria-hidden><Glyph e="🌅"/></span>Goals and daily practice</h2><p className="text-sm text-muted-foreground">Private goals and daily practice: your Higher Self goals and a daily check-in. Never XP, never rewards.</p><Button asChild variant="outline"><Link to="/higher-self/practice">Open goals and practice<ArrowRight className="h-4 w-4" aria-hidden/></Link></Button></Card>
    <EvolutionPanel data={progress}/>
   </div>
  </Fold>
  {session&&review.length>0&&<Card className="space-y-2"><h2 className="font-semibold">Authorized review tools</h2>{review.map(r=><Link key={r.path} className="flex min-h-11 items-center underline" to={r.path}>{r.title}</Link>)}</Card>}
  <Note kind="preview" label="Where these numbers come from">Private Connect requires approved backend access. Verified progression comes from the existing mission service, never from invented demo data. Practice days are read from this device.</Note>
 </>
}

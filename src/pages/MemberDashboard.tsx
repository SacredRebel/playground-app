import {PageIntro} from '../components/kit/Page';
import {Card,Fold} from '../components/kit/Section';
import {ContributionPreferences} from '../components/ContributionPreferences';
import {Link} from 'react-router-dom';
import type {ReactNode} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {Button} from '../components/ui/button';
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
import {FINANCE_PAGES} from '../lib/flags';
import {ArrowRight} from 'lucide-react';
import {Glyph} from '../components/theme/Glyph';
import {chooseNextAction} from '../lib/playground/next-action';
import {NAME_KEY} from '../components/onboarding/DreamIntro';
const guestNameNow=()=>{try{return localStorage.getItem(NAME_KEY)}catch{return null}};
const SOFT='text-sm text-primary';
const TAP='inline-flex min-h-11 items-center underline';
const ALONE='flex min-h-11 w-fit items-center underline';

export default function MemberDashboard(){
 const {session,loading}=useIdentity();const guest=Boolean(backend&&!session);
 return <main className="min-h-screen bg-background"><div className="px-4 py-5 sm:px-6 lg:px-8 space-y-5">
  <PageIntro eyebrow="Playground · Today · Your Playground dashboard" title="Overview" purpose="Your Higher Self, today's practice, your missions and how you are evolving."/>
  {backend&&loading?<p role="status">Checking your account…</p>:<Workspace key={session?.user.id??'preview'} guest={guest}/>}
 </div></main>
}

function Tile({title,children,placeholder}:{title:ReactNode;children:ReactNode;placeholder?:boolean}){return <div className={'rounded-3xl p-4 space-y-1 '+(placeholder?'border border-dashed':'bg-[color-mix(in_srgb,var(--pg-text)_5%,transparent)]')}><h3 className="text-sm font-medium text-primary">{title}</h3>{children}</div>}

function Workspace({guest}:{guest:boolean}){
 const {session,profile,role}=useIdentity();const {data:progress}=useVerifiedProgress();const {value,loading,error}=useHigherSelf();const memberships=useMyCommunities();
 const {active,unavailable,retry}=useActiveMissions();
 const guestName=guestNameNow();
 const path=paths.find(p=>p.id===value.path);const review=reviewSections(role);
 const next=chooseNextAction({signedIn:Boolean(session),connected:Boolean(backend),characterLoading:loading,characterError:Boolean(error),characterNamed:Boolean(value.name),activeMissionCount:active?.length??null,missionsUnavailable:unavailable,membershipsLoading:memberships.loading,membershipsUnavailable:Boolean(memberships.error),membershipCount:memberships.data.length});
 return <>
  {/* You first: who you are, then the one next step (the only gold button). */}
  <Card className="space-y-4" aria-labelledby="hs-card">
   <p className="text-sm text-muted-foreground">{session?'Private member workspace':guest?'Demo preview':'Local preview — accounts are not connected'}</p>
   <div className="flex items-center gap-4"><Figure skin={value.skin} hair={value.hair} outfit={value.outfit}/><div className="min-w-0">
    <h2 id="hs-card" className="text-xl font-semibold">{session?(profile?.display_name?'Welcome, '+profile.display_name:'Welcome to Playground'):guestName?'Welcome, '+guestName:'Explore your future workspace'}</h2>
    <p>{loading?'Loading Higher Self…':error?'Higher Self unavailable':value.name?'Higher Self: '+value.name:'Create your Higher Self to begin.'}</p>
    {value.name&&!loading&&!error&&<p className="text-sm text-muted-foreground">Contribution path: {path?.label}</p>}
   </div></div>
   {session&&<p className="text-sm text-muted-foreground">Account permissions: {role??'Unavailable'}. Your chosen contribution path does not grant administrative access.</p>}
   <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/home"><span aria-hidden><Glyph e="🏠"/></span> My room</Link></Button><Button asChild variant="outline"><Link to="/avatar">My character</Link></Button><Button asChild variant="outline"><Link to="/progress">Evolve</Link></Button><Button asChild variant="outline"><Link to="/account">Set up my profile</Link></Button></div>
   <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between" role="group" aria-labelledby="next-step"><div className="min-w-0 max-w-3xl"><p className={SOFT}><Glyph e="☀️"/> One next step</p><h2 id="next-step" className="mt-1 text-2xl font-semibold">{next.label}</h2><p className="mt-1 text-sm text-muted-foreground">{next.reason}</p></div><Button asChild size="lg" className="shrink-0"><Link to={next.to}>{next.label}<ArrowRight className="h-4 w-4" aria-hidden/></Link></Button></div>
   {guest&&<div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className="max-w-3xl text-sm"><span className="mr-2 inline-block rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">Demo · sign in to make it yours</span>A preview of your private workspace. Free participation; no wallet or purchase required.</p><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/account?next=dashboard">Sign in to Playground</Link></Button>{next.to!=='/enter/lemuria'&&<Button asChild variant="outline"><Link to="/enter/lemuria">Explore a world as a guest</Link></Button>}</div></div>}
  </Card>
  <Card className="space-y-3" aria-labelledby="active-missions"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="active-missions" className="text-lg font-semibold">Active missions</h2><Link className="inline-flex min-h-11 items-center text-sm underline" to="/my-missions">My missions</Link></div>
   <div className="grid gap-3 md:grid-cols-3">
    <Tile title={<><Glyph e="🌱"/> Playground library</>}>{!session?<p className="text-sm text-muted-foreground">Sign in to see the missions you accepted.</p>:unavailable?<div className="space-y-2"><p role="status" className="text-sm">Your missions are unavailable right now. No mission status has been confirmed.</p><Button type="button" size="sm" variant="outline" onClick={retry}>Retry active missions</Button></div>:active===null?<p role="status" className="text-sm">Loading…</p>:active.length?<ul className="space-y-1 text-sm">{active.slice(0,4).map(i=><li key={i.instanceId}><Link className={TAP} to={'/missions/'+i.mission.id}>{i.mission.id}</Link> <span className="text-muted-foreground">· {i.state.replace(/_/g,' ')}</span></li>)}</ul>:<p className="text-sm">None active. <Link className={TAP} to="/missions">Choose one</Link></p>}</Tile>
    <Tile title={<><Glyph e="🏡"/> Community</>}>{session&&memberships.loading?<p role="status" className="text-sm">Loading your communities…</p>:session&&memberships.error?<div className="space-y-2"><p role="status" className="text-sm">Your communities are unavailable right now. Membership has not been confirmed.</p><Button type="button" size="sm" variant="outline" onClick={memberships.retry}>Retry communities</Button></div>:session&&memberships.data.length?<ul className="space-y-1 text-sm">{memberships.data.map(m=><li key={m.id}><Link className={TAP} to={'/node/'+m.id}>{m.name}</Link></li>)}</ul>:<p className="text-sm text-muted-foreground">Join a verified community to see its missions. <Link className={ALONE} to="/portal">Community portal</Link></p>}</Tile>
    <Tile title={<><Glyph e="🏆"/> Playground challenges</>}><p className="text-sm text-muted-foreground">Team campaigns across regions.</p><Link className={TAP+' text-sm'} to="/challenges">See challenges</Link></Tile>
   </div>
  </Card>
  <div className="grid gap-4 md:grid-cols-2">
   <Card className="flex flex-col items-start gap-2" aria-labelledby="practice"><p className={SOFT}>Today's practice · Personal</p><h2 id="practice" className="flex items-center gap-2 text-lg font-semibold"><span aria-hidden><Glyph e="🌅"/></span>Goals and daily practice</h2><p className="text-sm text-muted-foreground">Private goals and daily practice: your Higher Self goals and a daily check-in. Never XP, never rewards.</p><Button asChild variant="outline"><Link to="/higher-self/practice">Open goals and practice<ArrowRight className="h-4 w-4" aria-hidden/></Link></Button></Card>
   <EvolutionPanel data={progress}/>
  </div>
  <nav aria-label="Quick links" className="space-y-2"><h2 className="text-sm font-semibold text-muted-foreground">Quick links</h2><div className="flex flex-wrap gap-2">{quickLinks(FINANCE_PAGES).map(q=><Button key={q.path} asChild variant="outline" size="sm" className="min-h-11"><Link to={q.path}><span aria-hidden><Glyph e={q.emoji}/></span>{q.label}</Link></Button>)}</div></nav>
  <Fold emoji="🏡" title="Your communities and how you like to help" summary="The communities you belong to, and your contribution preferences.">
  <div className="grid gap-4">{session?<MyCommunities/>:<section className="rounded-2xl border border-dashed p-4"><h2 className="font-semibold">My communities</h2><p className="text-sm text-muted-foreground">{guest?'Demo: sign in to join a verified community.':'Accounts are not connected in this preview.'}</p></section>}</div>
  <ContributionPreferences uid={session?.user.id}/>
  </Fold>
  <Fold emoji="🧭" title="All of Playground" summary="Every place in one list."><div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{menu(role,FINANCE_PAGES).map(g=><nav key={g.id} aria-label={g.label+' pages'}><h3 className="font-semibold">{g.label}</h3><ul>{g.items.map(i=><li key={i.path}><Link to={i.path} className="flex min-h-11 items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-accent"><span aria-hidden className="text-xl text-primary"><Glyph e={i.emoji}/></span><span className="min-w-0"><span className="block text-sm font-medium">{i.label}</span><span className="block text-xs text-muted-foreground">{i.detail}</span></span></Link></li>)}</ul></nav>)}</div></Fold>
  {session&&review.length>0&&<Card className="space-y-2"><h2 className="font-semibold">Authorized review tools</h2>{review.map(r=><Link key={r.path} className="flex min-h-11 items-center underline" to={r.path}>{r.title}</Link>)}</Card>}
  <p className="max-w-3xl text-sm text-muted-foreground">Private Connect requires approved backend access. Verified progression comes from the existing mission service, never from invented demo data.</p>
 </>
}

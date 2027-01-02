import {useState,useEffect,useRef} from 'react';
import {Link} from 'react-router-dom';
import {MePage} from '../components/me/MePage';
import {Button} from '../components/ui/button';
import {Card,Fold,Section} from '../components/kit/Section';
import {Glyph} from '../components/theme/Glyph';
import {PhoneFold} from '../components/kit/PhoneFold';
import {EvolutionPaths} from '../components/spatial/EvolutionPanel';
import {useVerifiedProgress} from '../hooks/useVerifiedProgress';
import {thresholds,cosmetics,nextRank,rankFor,rankFraction} from '../lib/playground/ranks';
import {backend} from '../lib/playground/client';
import {useIdentity} from '../contexts/IdentityContext';

const regions=['global','africa','asia','europe','north-america','south-america','oceania'];
const kinds=[
 {id:'soil',emoji:'🪱',colour:'#b9875a'},{id:'water',emoji:'💧',colour:'#4fb3d9'},{id:'biodiversity',emoji:'🦋',colour:'#7ccf7a'},
 {id:'energy',emoji:'⚡',colour:'#f2b441'},{id:'community',emoji:'🤝',colour:'#ef8a8a'},{id:'education',emoji:'📚',colour:'#a993f0'},
 {id:'media',emoji:'🎬',colour:'#e88fd0'},{id:'technology',emoji:'🛠️',colour:'#7aa2ff'},{id:'land',emoji:'🌳',colour:'#9dbb55'},{id:'network',emoji:'🕸️',colour:'#4fd1b5'},
];
const rankEmoji=['🌰','🌱','🌿','🏗️','🛡️','👑'];
const select='mt-1 block min-h-11 rounded-2xl border bg-background px-3 text-sm';
type Board={entries:{alias:string;xp:number}[];suppressed:boolean};

// A badge as an object: a medallion that glows when earned; a locked one is an outline that says what it needs.
function Medal({emoji,title,need,earned}:{emoji:string;title:string;need?:string;earned:boolean}){
 return <div className="flex flex-col items-center gap-1.5 text-center">
  <span aria-hidden className={'grid h-16 w-16 place-items-center rounded-full text-2xl transition-[box-shadow,transform] duration-300 '+(earned?'bg-[radial-gradient(circle_at_35%_30%,color-mix(in_srgb,var(--pg-accent)_55%,white),color-mix(in_srgb,var(--pg-accent)_25%,transparent)_70%)] shadow-[0_0_22px_-6px_var(--pg-accent)] ring-1 ring-[var(--pg-accent)]':'border-2 border-dashed border-[color-mix(in_srgb,var(--pg-text)_25%,transparent)] opacity-60 grayscale')}><Glyph e={emoji}/></span>
  <span className={'text-xs leading-tight '+(earned?'font-semibold':'text-muted-foreground')}>{title}</span>
  {!earned&&need&&<span className="text-[11px] leading-tight text-muted-foreground">{need}</span>}
  <span className="sr-only">{earned?'Earned':'Locked'}</span>
 </div>;
}

// The rank milestones as a collection: reached ones earned, the rest locked with the verified XP they need. xp null: nothing loaded.
function Collection({xp}:{xp:number|null}){
 return <ol className="grid grid-cols-3 gap-3 sm:grid-cols-6">{thresholds.map((t,i)=>{const earned=xp!==null&&xp>=t.xp;return <li key={t.rank}><Medal emoji={rankEmoji[i]} title={cosmetics[i]} earned={earned} need={t.xp.toLocaleString()+' verified XP'}/></li>})}</ol>;
}

function Ring({xp,rank}:{xp:number;rank:string}){
 const level=thresholds.findIndex(t=>t.rank===rankFor(xp)),r=54,round=2*Math.PI*r;
 return <div className="relative mx-auto h-44 w-44">
  <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" role="img" aria-label="Progress to next rank">
   <circle cx="64" cy="64" r={r} fill="none" strokeWidth="9" stroke="color-mix(in srgb, var(--pg-text) 12%, transparent)"/>
   <circle cx="64" cy="64" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke="var(--pg-accent)" strokeDasharray={round} strokeDashoffset={round*(1-rankFraction(xp))} style={{filter:'drop-shadow(0 0 6px var(--pg-accent))'}}/>
  </svg>
  <div className="absolute inset-0 flex flex-col items-center justify-center"><span aria-hidden className="text-4xl text-[var(--pg-accent)]"><Glyph e={rankEmoji[level]}/></span><span className="text-sm font-semibold">{rank} · {xp.toLocaleString()} verified XP</span></div>
 </div>
}

export default function Progress(){
 const {session}=useIdentity();
 return <ProgressForAccount key={session?.user.id??'guest'}/>;
}

function ProgressForAccount(){
 const {data,error,connected,signedIn}=useVerifiedProgress();const {session,loading}=useIdentity();
 const [opt,setOpt]=useState(false),[region,setRegion]=useState('global'),[filter,setFilter]=useState('global'),[category,setCategory]=useState('all'),[board,setBoard]=useState<Board|null>(null),[notice,setNotice]=useState('');
 const [prefState,setPrefState]=useState<'loading'|'ready'|'error'>('loading'),[saving,setSaving]=useState(false),[reload,setReload]=useState(0);
 const activeSession=useRef(session);activeSession.current=session;
 const saveLock=useRef(false);
 useEffect(()=>{
  let active=true;setPrefState('loading');
  if(backend&&session)void backend.from('progression_preferences').select('leaderboard_opt_in,region').eq('user_id',session.user.id).maybeSingle().then(({data,error})=>{
   if(!active||activeSession.current!==session)return;
   if(error){setPrefState('error');return}
   setOpt(data?.leaderboard_opt_in??false);setRegion(data?.region??'global');setPrefState('ready');
  },()=>{if(active&&activeSession.current===session)setPrefState('error')});
  return()=>{active=false};
 },[session,reload]);
 useEffect(()=>{
  let active=true;setBoard(null);
  if(backend)void backend.rpc('leaderboard',{p_region:filter,p_category:category}).then(({data,error})=>{if(active&&!error)setBoard(data as Board)},()=>{});
  return()=>{active=false};
 },[filter,category,reload]);
 async function save(){
  if(!backend||!session||prefState!=='ready'||saveLock.current)return;
  const owner=session;saveLock.current=true;setSaving(true);setNotice('');
  try{
   const before=await backend.auth.getSession();
   if(activeSession.current!==owner||before.error||before.data.session?.access_token!==owner.access_token)return;
   const existing=await backend.from('progression_preferences').select('user_id').eq('user_id',owner.user.id).maybeSingle();
   if(activeSession.current!==owner)return;
   if(existing.error)throw Error('Preference not confirmed');
   const current=await backend.auth.getSession();
   if(activeSession.current!==owner||current.error||current.data.session?.access_token!==owner.access_token)return;
   // Existing grants do not allow updating user_id; keep explicit insert/update.
   const values={leaderboard_opt_in:opt,region};
   const result=existing.data?await backend.from('progression_preferences').update(values).eq('user_id',owner.user.id).select('leaderboard_opt_in,region').single():await backend.from('progression_preferences').insert({user_id:owner.user.id,...values}).select('leaderboard_opt_in,region').single();
   if(activeSession.current!==owner)return;
   if(result.error||result.data?.leaderboard_opt_in!==opt||result.data?.region!==region)throw Error('Preference not confirmed');
   setReload(n=>n+1);setNotice(opt?'Leaderboard preference saved.':'Leaderboard opt-out saved.');
  }catch{if(activeSession.current===owner)setNotice('Preference could not be confirmed. Please retry.')}
  finally{saveLock.current=false;setSaving(false)}
 }
 const shown=data,next=shown?nextRank(shown.verifiedXp):null;
 const most=Math.max(1,...Object.values(shown?.skills??{}));
 const signedOut=connected&&!loading&&!signedIn;
 return <MePage emoji="🌱" eyebrow="Evolution · Your Higher Self evolution" title="Earned" purpose="Choose your path through play, private practice and independently verified contribution. No purchase required.">
  <section className="space-y-3">
   <h2 className="text-xl font-semibold">Independently verified contributions</h2>
   <p className="max-w-3xl text-sm text-muted-foreground">XP is nontransferable, has no cash value and is not a measure of spiritual worth. Virtual activities and private practice do not count here.</p>
   {error&&<p role="alert">{error}</p>}
   {!shown&&<Card className="space-y-3">
    <p role="status">{!connected?'Verified progress is unavailable in this preview.':loading?'Checking your account…':!signedIn?'Sign in to see your own verified progress. You can still explore without an account.':error?'Your progress could not be loaded.':'Loading your verified progress…'}</p>
    {/* With no record of yours, the collection still shows what each milestone needs, all locked. */}
    <Collection xp={null}/>
   </Card>}
   {shown&&<>
    <Card className="space-y-3 text-center">
     <Ring xp={shown.verifiedXp} rank={shown.rank}/>
     <p className="text-sm">{next?`${(next.xp-shown.verifiedXp).toLocaleString()} XP until ${next.rank}`:'All rank milestones reached.'}</p>
     <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">{([['🔥',shown.streak,'day streak'],['✅',shown.completedCount,'verified missions'],['📅',shown.distinctDays,'active days'],['🏅',shown.badges.length,'badges']] as const).map(([icon,n,label])=><li key={label} className="rounded-2xl border p-3"><span aria-hidden className="text-2xl text-[var(--pg-accent)]"><Glyph e={icon}/></span><span className="block text-2xl font-semibold">{n}</span><span className="text-xs text-muted-foreground">{label}</span></li>)}</ul>
     <p className="text-xs text-muted-foreground">Streaks count consecutive UTC days ending today or yesterday. Breaks never remove XP.</p>
    </Card>
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
     <Section emoji="🎨" title="Skills — verified missions by category">
      <ul className="grid gap-3 sm:grid-cols-2">{kinds.map(k=>{const n=shown.skills[k.id]??0;return <li key={k.id}><div className="flex justify-between text-sm"><span className="capitalize"><span aria-hidden><Glyph e={k.emoji}/></span> {k.id}</span><span>{n} verified</span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{width:(n/most*100)+'%',background:k.colour,boxShadow:'0 0 10px '+k.colour}}/></div></li>})}</ul>
     </Section>
     <div className="space-y-4">
      <Section emoji="🏅" title="Achievements">
       {shown.badges.length?<ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">{shown.badges.map(b=><li key={b}><Medal emoji="✦" title={b} earned/></li>)}</ul>:<p className="text-sm">No verified achievements yet.</p>}
      </Section>
      <Section emoji="🗺️" title="Milestones">
       <Collection xp={shown.verifiedXp}/>
      </Section>
     </div>
    </div>
   </>}
   <div className="flex flex-wrap items-center gap-3">
    {signedOut&&<Button asChild><Link to="/account">Sign in</Link></Button>}
    <Button asChild variant={signedOut?'outline':'default'}><Link to="/missions">Discover missions</Link></Button>
    <Link className="inline-flex min-h-11 items-center underline" to="/challenges">Explore teams and challenges</Link>
   </div>
  </section>
  <PhoneFold emoji="✨" title="Choose your evolution path" summary="Learning, making, caring for land and more, at your own pace."><EvolutionPaths data={data}/></PhoneFold>
  <Fold emoji="🧭" title="Play, practice and verified work" summary="Only verified work counts above.">
   <div className="grid gap-3 md:grid-cols-2">
    <div className="rounded-2xl border p-3"><h3 className="font-medium">Virtual gameplay</h3><p className="text-sm text-muted-foreground">World-specific practice and exploration. Completion is recorded by each world, not in the verified ledger.</p><Link className="inline-flex min-h-11 items-center text-sm underline" to="/worlds">Open worlds</Link></div>
    <div className="rounded-2xl border p-3"><h3 className="font-medium">Private personal development</h3><p className="text-sm text-muted-foreground">Your goals and self-reported practice stay separate from verified contributions. Device storage is the default; account sync only where enabled and explicitly requested.</p><Link className="inline-flex min-h-11 items-center text-sm underline" to="/higher-self/practice">Open goals and practice</Link></div>
   </div>
  </Fold>
  <Fold emoji="🏆" title="Optional contribution leaderboard" summary="Opt-in only, under a random alias.">
   <p className="max-w-3xl text-sm">Only opted-in contributors, random public aliases, broad regions, and cohorts of at least 10. No private profile names, wallet balances or evidence.</p>
   {signedIn&&prefState==='loading'&&<p role="status">Loading your private leaderboard preference…</p>}
   {signedIn&&prefState==='error'&&<Button type="button" variant="outline" onClick={()=>setReload(n=>n+1)}>Retry loading preference</Button>}
   {signedIn&&prefState==='ready'&&<fieldset disabled={saving} className="space-y-2 min-w-0"><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={opt} onChange={e=>setOpt(e.target.checked)}/>Include my verified XP under a random alias</label><label className="block text-sm">Broad region<select className={select} value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><Button type="button" variant="outline" className="min-h-11" onClick={save}>{saving?'Saving…':'Save leaderboard preference'}</Button></fieldset>}
   <div className="flex flex-wrap gap-3"><label className="text-sm">Region<select className={select} value={filter} onChange={e=>setFilter(e.target.value)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><label className="text-sm">Category<select className={select} value={category} onChange={e=>setCategory(e.target.value)}>{['all',...kinds.map(k=>k.id)].map(c=><option key={c}>{c}</option>)}</select></label></div>
   {!connected?<p>Preview — no verified leaderboard data.</p>:!board?<p>Leaderboard unavailable or loading.</p>:board.suppressed?<p>Not enough opted-in contributors to display this cohort.</p>:board.entries.map((v,i)=><p key={v.alias}>{i+1}. {v.alias} · {v.xp} XP</p>)}
   <p role="status">{notice}</p>
  </Fold>
 </MePage>
}

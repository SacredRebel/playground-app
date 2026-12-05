import {useState,useEffect} from 'react';
import {Link} from 'react-router-dom';
import {MePage} from '../components/me/MePage';
import {Button} from '../components/ui/button';
import {useVerifiedProgress,type VerifiedProgress} from '../hooks/useVerifiedProgress';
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
// Shown to signed-out visitors only, always under a "Demo" label.
const demo={rank:'Sprout',verifiedXp:240,completedCount:4,badges:['First Step','Water Friend'],skills:{water:2,soil:1,community:1},streak:3,distinctDays:4} as unknown as VerifiedProgress;
const card='space-y-3 rounded-3xl border bg-card p-4';
const select='mt-1 block min-h-11 rounded-2xl border bg-background px-3 text-sm';
type Board={entries:{alias:string;xp:number}[];suppressed:boolean};

function Ring({xp,rank}:{xp:number;rank:string}){
 const level=thresholds.findIndex(t=>t.rank===rankFor(xp)),r=54,round=2*Math.PI*r;
 return <div className="relative mx-auto h-44 w-44">
  <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" role="img" aria-label="Progress to next rank">
   <circle cx="64" cy="64" r={r} fill="none" strokeWidth="9" stroke="color-mix(in srgb, var(--pg-text) 12%, transparent)"/>
   <circle cx="64" cy="64" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke="var(--pg-accent)" strokeDasharray={round} strokeDashoffset={round*(1-rankFraction(xp))} style={{filter:'drop-shadow(0 0 6px var(--pg-accent))'}}/>
  </svg>
  <div className="absolute inset-0 flex flex-col items-center justify-center"><span aria-hidden className="text-4xl">{rankEmoji[level]}</span><span className="text-sm font-semibold">{rank} · {xp.toLocaleString()} XP</span></div>
 </div>
}

export default function Progress(){
 const {data,error,connected,signedIn}=useVerifiedProgress();const {session}=useIdentity();
 const [opt,setOpt]=useState(false),[region,setRegion]=useState('global'),[filter,setFilter]=useState('global'),[category,setCategory]=useState('all'),[board,setBoard]=useState<Board|null>(null),[notice,setNotice]=useState('');
 useEffect(()=>{let active=true;setOpt(false);setRegion('global');if(backend&&session)backend.from('progression_preferences').select('leaderboard_opt_in,region').eq('user_id',session.user.id).maybeSingle().then(({data})=>{if(active&&data){setOpt(data.leaderboard_opt_in);setRegion(data.region)}});return()=>{active=false}},[session?.user.id]);
 useEffect(()=>{let active=true;setBoard(null);if(backend)backend.rpc('leaderboard',{p_region:filter,p_category:category}).then(({data,error})=>{if(active){if(error)setNotice(error.message);else setBoard(data as Board)}});return()=>{active=false}},[filter,category,opt]);
 async function save(){
  if(!backend||!session)return;
  const existing=await backend.from('progression_preferences').select('user_id').eq('user_id',session.user.id).maybeSingle();
  if(existing.error){setNotice(existing.error.message);return}
  const {error}=existing.data?await backend.from('progression_preferences').update({leaderboard_opt_in:opt,region}).eq('user_id',session.user.id):await backend.from('progression_preferences').insert({user_id:session.user.id,leaderboard_opt_in:opt,region});
  setNotice(error?error.message:'Preference saved. Refresh the board to see changes.');
  if(!error){const r=await backend.rpc('leaderboard',{p_region:filter,p_category:category});if(!r.error)setBoard(r.data as Board)}
 }
 const shown=data??(signedIn?null:demo),next=shown?nextRank(shown.verifiedXp):null;
 const most=Math.max(1,...Object.values(shown?.skills??{}));
 return <MePage>
  <header><h1 className="text-3xl font-bold">Your Higher Self evolution</h1><p className="text-muted-foreground">Grow through verified contribution. XP is nontransferable, has no cash value and is not a measure of spiritual worth.</p></header>
  {error&&<p role="alert">{error}</p>}
  {!shown&&<p role="status" className={card}>{error?'Your progress could not be loaded.':'Loading your verified progress…'}</p>}
  {shown&&<>
   {!data&&<p role="note" className="rounded-2xl border border-dashed border-[var(--pg-accent)] p-3 text-sm">✨ <strong>Demo — example only.</strong> These are not your numbers. {connected?<><Link className="underline" to="/account">Sign in</Link> to see your own verified progress.</>:'Accounts are not connected in this preview.'}</p>}
   <section className={card+' text-center'}>
    <Ring xp={shown.verifiedXp} rank={shown.rank}/>
    <p className="text-sm">{next?`${(next.xp-shown.verifiedXp).toLocaleString()} XP until ${next.rank}`:'All rank milestones reached.'}</p>
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">{([['🔥',shown.streak,'day streak'],['✅',shown.completedCount,'verified missions'],['📅',shown.distinctDays,'active days'],['🏅',shown.badges.length,'badges']] as const).map(([icon,n,label])=><li key={label} className="rounded-2xl border p-3"><span aria-hidden className="text-2xl">{icon}</span><span className="block text-2xl font-semibold">{n}</span><span className="text-xs text-muted-foreground">{label}</span></li>)}</ul>
    <p className="text-xs text-muted-foreground">Streaks count consecutive UTC days ending today or yesterday. Breaks never remove XP.</p>
   </section>
   <section className={card}><h2 className="text-xl font-semibold">🗺️ Milestones</h2>
    <ol className="space-y-2">{thresholds.map((t,i)=>{const reached=shown.verifiedXp>=t.xp;return <li key={t.rank} className={'flex items-center gap-3 rounded-2xl border p-3 '+(reached?'border-[var(--pg-accent)] shadow-[0_0_18px_-8px_var(--pg-accent)]':'opacity-60')}><span aria-hidden className="text-2xl">{rankEmoji[i]}</span><span className="flex-1 text-sm">{cosmetics[i]}</span><span className="text-xs">{reached?'✓ ':''}{t.xp.toLocaleString()} XP</span></li>})}</ol>
   </section>
   <section className={card}><h2 className="text-xl font-semibold">🎨 Skills — verified missions by category</h2>
    <ul className="grid gap-3 sm:grid-cols-2">{kinds.map(k=>{const n=shown.skills[k.id]??0;return <li key={k.id}><div className="flex justify-between text-sm"><span className="capitalize"><span aria-hidden>{k.emoji}</span> {k.id}</span><span>{n} verified</span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{width:(n/most*100)+'%',background:k.colour,boxShadow:'0 0 10px '+k.colour}}/></div></li>})}</ul>
   </section>
   <section className={card}><h2 className="text-xl font-semibold">🏅 Achievements</h2>
    {shown.badges.length?<ul className="flex flex-wrap gap-2">{shown.badges.map(b=><li key={b} className="rounded-full border border-[var(--pg-accent)] px-4 py-2 text-sm">✦ {b}</li>)}</ul>:<p className="text-sm">No verified achievements yet.</p>}
   </section>
  </>}
  <section className={card}><h2 className="text-xl font-semibold">Optional contribution leaderboard</h2>
   <p className="text-sm">Only opted-in contributors, random public aliases, broad regions, and cohorts of at least 10. No private profile names, wallet balances or evidence.</p>
   {signedIn&&<div className="space-y-2"><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={opt} onChange={e=>setOpt(e.target.checked)}/>Include my verified XP under a random alias</label><label className="block text-sm">Broad region<select className={select} value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><Button className="min-h-11" onClick={save}>Save leaderboard preference</Button></div>}
   <div className="flex flex-wrap gap-3"><label className="text-sm">Region<select className={select} value={filter} onChange={e=>setFilter(e.target.value)}>{regions.map(r=><option key={r}>{r}</option>)}</select></label><label className="text-sm">Category<select className={select} value={category} onChange={e=>setCategory(e.target.value)}>{['all',...kinds.map(k=>k.id)].map(c=><option key={c}>{c}</option>)}</select></label></div>
   {!connected?<p>Preview — no verified leaderboard data.</p>:!board?<p>Leaderboard unavailable or loading.</p>:board.suppressed?<p>Not enough opted-in contributors to display this cohort.</p>:board.entries.map((v,i)=><p key={v.alias}>{i+1}. {v.alias} · {v.xp} XP</p>)}
   <p role="status">{notice}</p>
  </section>
  <p className="flex flex-wrap gap-x-5 text-sm"><Link className="inline-flex min-h-11 items-center underline" to="/challenges">Explore teams and challenges</Link><Link className="inline-flex min-h-11 items-center underline" to="/missions">Discover missions</Link></p>
 </MePage>
}

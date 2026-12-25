import {Planned} from '../components/kit/Planned';
import {PageIntro,EmptyState} from '../components/kit/Page';
import {Fold} from '../components/kit/Section';
import {InPlace} from '../components/kit/InPlace';
import {CONTROL} from '../components/kit/Field';
import {FieldPipeline} from '../components/regenerate/FieldPipeline';
import {Fragment,lazy,useEffect,useState} from 'react';
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {useIdentity} from '../contexts/IdentityContext';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {adapter,PreviewAdapter,isPreview,categories,type MissionSummary,type MissionDetail} from '../lib/playground/adapter';
import {catalogMission} from '../lib/playground/mission-pipeline';
import {LoadingCards} from '../components/kit/Status';
import {Chip,Note} from '../components/kit/Chip';
import {Glyph} from '../components/theme/Glyph';
import {MovedHere} from '../components/kit/Moved';
const MyMissions=lazy(()=>import('./MyMissions'));
const Pathways=lazy(()=>import('./Pathways'));
import {categoryEmoji,difficultyDots} from '../lib/playground/mission-look';

export const CARD='block min-w-0 space-y-2 rounded-3xl border bg-card p-3 sm:p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]';
export const CHIP='rounded-full bg-muted px-2.5 py-0.5 text-xs';
const QUIET='inline-flex min-h-11 items-center text-sm underline underline-offset-4';
const PILL='inline-flex min-h-11 items-center rounded-full border px-4 text-sm ';
const ON='border-primary bg-[color-mix(in_srgb,var(--pg-accent)_18%,transparent)] font-semibold';

// Phones and tablets keep the filters in a closed fold; wide screens show them in one row.
function useWide(){
 const query='(min-width: 1024px)';
 const [wide,setWide]=useState(()=>typeof window!=='undefined'&&window.matchMedia(query).matches);
 useEffect(()=>{const m=window.matchMedia(query),f=()=>setWide(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);
 return wide;
}

// One mission's details: the mission page and the card opened in the library show the same thing.
function MissionPanel({id,version,draft,inPlace=false}:{id:string;version:number;draft:boolean;inPlace?:boolean}){
 const navigate=useNavigate();const {session}=useIdentity();const selected=draft?PreviewAdapter:adapter;
 const [accepting,setAccepting]=useState(false),[mission,setMission]=useState<MissionDetail|null>(null),[error,setError]=useState(''),[acceptError,setAcceptError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;setLoading(true);setError('');setMission(null);selected.getMission({id,version}).then(d=>{if(active)setMission(d)}).catch(e=>{if(active)setError(e.message||'Mission service unavailable')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[id,version,selected]);
 const browse=!inPlace&&<Link className={QUIET} to="/missions">Browse missions</Link>;
 if(loading)return <LoadingCards count={2} label="Loading missions…"/>;
 if(error)return <div><p role="alert">{error}</p>{browse}</div>;
 if(!mission)return <p role="status">Mission not found or unavailable. {browse}</p>;
 const prepared=catalogMission({id:mission.id,version:mission.version});
 const where=mission.regionScope?mission.regionScope.replace(/_/g,' ')+(mission.regionCode?' · '+mission.regionCode:''):'';
 return <article className={inPlace?'space-y-4':'space-y-4 rounded-3xl border bg-card p-4 sm:p-5'}>
  <header className={'flex items-start gap-3'+(inPlace?' pr-12':'')}><span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--pg-accent)_16%,transparent)] text-2xl sm:h-14 sm:w-14 sm:text-3xl"><Glyph e={categoryEmoji(mission.category)}/></span>
   <div className="min-w-0 space-y-1.5"><h2 className="text-xl font-semibold leading-snug sm:text-2xl">{mission.title}</h2>
   <p className="flex flex-wrap gap-1.5">{draft?<Chip kind="draft">Coming · in review</Chip>:<span className={CHIP+' capitalize'}>{mission.status}</span>}<span className={CHIP}>{mission.expectedMinutes} min</span>{where&&<span className={CHIP+' capitalize'}>{where}</span>}<span className={CHIP+' capitalize'}>{mission.difficulty}</span><span className={CHIP}>Earns {mission.xp} {draft?'proposed ':''}XP</span></p></div></header>
  <div className="grid gap-4 lg:grid-cols-2">
   <div className="max-w-prose space-y-2">
    <h3 className="font-semibold">Done when</h3><p>{mission.successCriteria}</p>
    <h3 className="pt-2 font-semibold">Steps</h3>
    {mission.steps.length?<ol className="space-y-2">{mission.steps.map((s,i)=><li key={s} className="flex gap-3"><span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-semibold text-[var(--pg-accent)]">{i+1}</span><span className="pt-0.5">{s}</span></li>)}</ol>:<p>Specific instructions awaiting editorial review; do not undertake as a Playground mission.</p>}
   </div>
   <div className="max-w-prose space-y-2 rounded-3xl border p-4">
    <h3 className="font-semibold">Proof needed (private)</h3>
    {mission.evidenceRequirements.length?<ul className="list-disc pl-5">{mission.evidenceRequirements.map(e=><li key={e}>{e}</li>)}</ul>:<p>Evidence requirements awaiting review.</p>}
    <h3 className="pt-2 font-semibold">Safety and permissions</h3>
    <p>{mission.safetyNotes}</p><p>{mission.requiredPermissions}</p><p>{mission.accessibilityNotes}</p>
   </div>
  </div>
  {!draft&&session?<div className="space-y-1">
    <Button disabled={accepting||mission.status!=='published'} onClick={async()=>{setAccepting(true);setAcceptError('');try{await adapter.acceptMission({id:mission.id,version:mission.version},crypto.randomUUID());navigate('/my-missions')}catch(e){setAcceptError(e.message||'Could not accept mission')}finally{setAccepting(false)}}}>Accept mission</Button>
    {mission.status!=='published'&&<p className="text-sm text-muted-foreground">You can accept this mission once it is published. It is {mission.status} now.</p>}
    {acceptError&&<p role="alert" className="text-sm text-destructive">{acceptError}</p>}
   </div>
   :draft?<div className="space-y-1"><Planned reason="A draft mission cannot be accepted">Draft — not open for acceptance</Planned><p className="text-sm text-muted-foreground">This is a draft mission. It is not open for acceptance yet.</p></div>
   :<Button asChild><Link to="/account">Sign in to accept this mission</Link></Button>}
  {prepared&&<Fold emoji="🛡️" title="Prepare for real-world work" summary="Steps, safety checks and a preparation packet." open={!inPlace}>
    <FieldPipeline missionRef={{id:mission.id,version:mission.version}} quiet={!draft&&!!session}/>
   </Fold>}
 </article>;
}

// A mission on the board, like a quest card: a drawn picture, name, time, difficulty and what it earns. It opens in place.
function MissionCard({m,draft,open,onOpen}:{m:MissionSummary;draft:boolean;open:boolean;onOpen():void}){
 const dots=difficultyDots(m.difficulty);
 return <Link to={'/missions/'+m.id+'?version='+m.version+(draft?'&draft=1':'')} aria-expanded={open} className={CARD+' flex flex-col !space-y-0 gap-2 sm:gap-3'+(open?' border-primary':'')}
  onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();e.currentTarget.focus();onOpen()}}>
  <div className="flex items-start gap-3"><span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--pg-accent)_16%,transparent)] text-xl sm:h-12 sm:w-12 sm:text-2xl"><Glyph e={categoryEmoji(m.category)}/></span>
   <div className="min-w-0"><h2 className="text-base font-semibold leading-snug">{m.title}</h2><span className="flex flex-wrap items-center gap-2"><span className="text-xs capitalize text-muted-foreground">{m.category}</span>{draft&&<span className="sm:hidden"><Chip kind="draft">In review</Chip></span>}</span></div></div>
  {/* On a phone the facts are one plain line; the wider card shows them as chips. */}
  <span className="text-xs sm:hidden"><span>{m.expectedMinutes} min · <span className="capitalize">{m.difficulty}</span> · {m.xp} {draft?'proposed ':''}XP</span></span>
  <span className="flex flex-wrap items-center gap-1.5 text-xs max-sm:hidden">
   <span className={CHIP}><span aria-hidden className="mr-1"><Glyph e="⏱"/></span>{m.expectedMinutes} min</span>
   <span className={CHIP+' capitalize'}><span aria-hidden className="mr-1 tracking-tighter text-[var(--pg-accent)]">{'●'.repeat(dots)}<span className="opacity-30">{'●'.repeat(3-dots)}</span></span>{m.difficulty}</span>
   <span className={CHIP}>Earns {m.xp} {draft?'proposed ':''}XP</span>
   {draft&&<Chip kind="draft">Coming · in review</Chip>}
  </span>
  <span className="text-xs text-muted-foreground max-sm:sr-only"><span className="capitalize">{m.status}</span> · {(m as {source?:string}).source??(draft?'Playground draft library':'Playground library')}</span>
 </Link>;
}

export default function Missions(){
 const {role}=useIdentity();const wide=useWide();const {id}=useParams();const [params]=useSearchParams();
 const [draft,setDraft]=useState(isPreview||params.get('draft')==='1');const [scope,setScope]=useState('');const [regionCode,setRegionCode]=useState(params.get('region')||'');
 const selected=draft?PreviewAdapter:adapter;const version=Number(params.get('version'))||1;
 const [q,setQ]=useState(''),[category,setCategory]=useState(params.get('category')||''),[difficulty,setDifficulty]=useState(''),[minutes,setMinutes]=useState(''),[cursor,setCursor]=useState<string|null>(null),[next,setNext]=useState<string|null>(null),[items,setItems]=useState<MissionSummary[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[open,setOpen]=useState<string|null>(null),[retry,setRetry]=useState(0);
 const [coming,setComing]=useState<MissionSummary[]>([]);
 // When the published library is empty, load the first drafts (same filters) to show as "Coming, in review".
 useEffect(()=>{if(id||draft||loading||error||items.length){setComing([]);return}let active=true;PreviewAdapter.listMissions({regionScope:scope,regionCode,search:q,category,difficulty,maxMinutes:Number(minutes)||undefined,limit:6}).then(d=>{if(active)setComing(d.items)}).catch(()=>{if(active)setComing([])});return()=>{active=false}},[id,draft,loading,error,items.length,q,category,difficulty,minutes,scope,regionCode]);
 useEffect(()=>{setCategory(params.get('category')||'');setRegionCode(params.get('region')||'');setDraft(isPreview||params.get('draft')==='1');setCursor(null)},[params]);
 useEffect(()=>{if(id)return;let active=true;setLoading(true);setError('');setItems([]);setOpen(null);selected.listMissions({regionScope:scope,regionCode,search:q,category,difficulty,maxMinutes:Number(minutes)||undefined,cursor:cursor??undefined,limit:12}).then(d=>{if(active){setItems(d.items);setNext(d.nextCursor)}}).catch(e=>{if(active)setError(e.message||'Mission service unavailable')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[id,q,category,difficulty,minutes,cursor,draft,scope,regionCode,selected,retry]);

 const choose=(label:string,value:string,set:(v:string)=>void,options:[string,string][])=>
  <select aria-label={label} className={CONTROL} value={value} onChange={e=>{set(e.target.value);setCursor(null)}}>{options.map(([v,text])=><option key={v} value={v}>{text}</option>)}</select>;
 const same=(list:string[]):[string,string][]=>list.map(v=>[v,v]);
 const on=[category,difficulty,minutes,scope,regionCode].filter(Boolean).length;
 const filters=<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
  {choose('Category',category,setCategory,[['','All categories'],...same(categories)])}
  {choose('Difficulty',difficulty,setDifficulty,[['','All levels'],...same(['beginner','intermediate','advanced'])])}
  {choose('Time',minutes,setMinutes,[['','Any duration'],['30','Up to 30 min'],['60','Up to 60 min'],['120','Up to 2 hours']])}
  {choose('Location scope',scope,setScope,[['','All locations'],['local','Local'],['remote','Remote'],['local_or_remote_as_applicable','Local or remote as applicable']])}
  {choose('Broad region',regionCode,setRegionCode,[['','All regions'],...same(['global','africa','asia','europe','north-america','south-america','oceania'])])}
 </div>;

 return <main className="min-h-screen bg-background"><section className="space-y-4 px-4 pb-5 pt-2 max-sm:flex max-sm:flex-col max-sm:gap-3 max-sm:space-y-0 sm:px-6 sm:pt-3 lg:px-8">
  <PageIntro emoji="🌱" eyebrow={'Contribute · Evolve · '+(id?'Mission details':'Regenerative missions')} title={id?'Mission':'Library'} purpose="Real-world tasks from your communities and Playground campaigns. A steward checks your evidence before any XP counts."
   note={<Note kind={draft?'draft':'preview'} label={draft?'Draft library · not open':'XP only · no tokens'}>{draft?'Draft mission library — not active offers; no XP or tokens can be claimed.':'Published mission library — XP is nontransferable and never converts automatically to tokens.'}</Note>}>
   <Link className={QUIET} to="/my-missions">My missions</Link>
  </PageIntro>
  {/* On a phone the missions come first; these two panels follow them (My missions is also the link at the top). */}
  {!id&&<div className="space-y-3 max-sm:order-last"><MovedHere id="mine" title="My missions" emoji="📋" detail="What you accepted and sent, and what the stewards decided"><MyMissions/></MovedHere><MovedHere id="pathways" title="Learning pathways" emoji="🚶" detail="From learning to real regeneration, in three stops"><Pathways/></MovedHere></div>}
  {!isPreview&&<div className="flex flex-wrap items-center gap-2">
   <button type="button" aria-pressed={!draft} className={PILL+(draft?'':ON)} onClick={()=>{setDraft(false);setCursor(null)}}>Published missions</button>
   <button type="button" aria-pressed={draft} className={PILL+(draft?ON:'')} onClick={()=>{setDraft(true);setCursor(null)}}>Draft library</button>
   {(role==='steward'||role==='admin')&&<Link className={QUIET} to="/mission-editor">Steward editor</Link>}
  </div>}
  {id?<>
    <Link className={QUIET} to="/missions">Back to missions</Link>
    <MissionPanel key={id+':'+version+':'+draft} id={id} version={version} draft={draft}/>
   </>:<>
    <Input type="search" className={CONTROL} aria-label="Search missions" placeholder="Search missions" value={q} onChange={e=>{setQ(e.target.value);setCursor(null)}}/>
    {wide?filters:<Fold emoji="🔎" title="Filters" summary={on?on+' on':'None on'}>{filters}</Fold>}
    {loading?<LoadingCards count={2} label="Loading missions…"/>:error?<div className="space-y-2"><p role="alert">{error}</p><Button onClick={()=>setRetry(retry+1)}>Try again</Button></div>:<>
     <div className="grid grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-2 sm:gap-3">{items.map(m=>{
      const key=m.id+':'+m.version,isOpen=open===key;
      return <Fragment key={key}>
       <MissionCard m={m} draft={draft} open={isOpen} onOpen={()=>setOpen(isOpen?null:key)}/>
       {isOpen&&<InPlace label={m.title} closeLabel="Close mission details" onClose={()=>setOpen(null)} className="relative col-span-full min-w-0 scroll-mt-24 rounded-3xl border border-primary bg-card p-4 sm:p-5">
         <MissionPanel id={m.id} version={m.version} draft={draft} inPlace/>
        </InPlace>}
      </Fragment>})}</div>
     {!items.length&&(draft||!coming.length)&&<EmptyState emoji="🌱" title={draft?'No draft missions match':'No published missions yet'}>No matching missions. Try changing the filters or explore the draft library.{!draft&&!isPreview&&<div className="mt-3"><Button onClick={()=>{setDraft(true);setCursor(null)}}>Browse the draft library</Button></div>}</EmptyState>}
     {/* Nothing published yet: the drafts show as "Coming, in review", clearly marked and not joinable, so the board is never empty. */}
     {!items.length&&!draft&&coming.length>0&&<section aria-labelledby="coming" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><h2 id="coming" className="text-lg font-semibold">Coming, in review</h2><Note kind="draft" label="Not open yet">No published missions yet. These drafts are being reviewed by stewards. You can read them, but not accept them, and they earn nothing yet.</Note></div>
      <div className="grid grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-2 sm:gap-3">{coming.map(m=>{const key='coming:'+m.id+':'+m.version,isOpen=open===key;return <Fragment key={key}>
       <MissionCard m={m} draft open={isOpen} onOpen={()=>setOpen(isOpen?null:key)}/>
       {isOpen&&<InPlace label={m.title} closeLabel="Close mission details" onClose={()=>setOpen(null)} className="relative col-span-full min-w-0 scroll-mt-24 rounded-3xl border border-primary bg-card p-4 sm:p-5"><MissionPanel id={m.id} version={m.version} draft inPlace/></InPlace>}
      </Fragment>})}</div>
      <Button variant="outline" onClick={()=>{setDraft(true);setCursor(null)}}>Browse the draft library</Button>
     </section>}
     {(cursor||next)&&<div className="flex gap-2">{cursor&&<Button variant="outline" onClick={()=>setCursor(null)}>First page</Button>}{next&&<Button variant={open?'outline':'default'} onClick={()=>setCursor(next)}>Next page</Button>}</div>}
    </>}
   </>}
 </section></main>;
}

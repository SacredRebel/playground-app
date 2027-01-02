// Explore › Black Mountain residences: inspect a conceptual residence, keep a private design idea,
// and carry it into the existing World Builder. Concept only throughout.
import {Fragment,useEffect,useRef,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {ConceptPlan,PlanPicture} from '../components/explore/ConceptPlan';
import {BasisBadge} from '../components/guide/PersonalGuide';
import {Page} from '../components/kit/Page';
import {CONTROL,Field} from '../components/kit/Field';
import {InPlace} from '../components/kit/InPlace';
import {Button} from '../components/ui/button';
import {Glyph} from '../components/theme/Glyph';
import {useIdentity} from '../contexts/IdentityContext';
import {BLACK_MOUNTAIN_MAP_URL} from '../data/communities';
import {privateProjectsForSession} from '../lib/playground/private-projects';
import {builderPath,CONCEPT_NOTICE,designIdeaProject,residenceById,residences,type Residence} from '../lib/playground/residences';

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]';
const panel='rounded-[2rem] border border-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)] bg-card p-4 sm:p-7';

type SaveState={kind:'idle'}|{kind:'saving'}|{kind:'saved';title:string}|{kind:'error';message:string};
const failure:Record<string,string>={
 'conflict':'This idea was already saved. Open Projects to see it.',
 'permission-denied':'Your session changed or expired. Sign in again; nothing was saved to another account.',
 'recovery':'The project service could not confirm the save. Check Projects before trying again.',
 'empty':'The project service returned nothing. Check Projects before trying again.',
};

function IdeaForm({residence,session}:{residence:Residence;session:{userId:string;token:string}}){
 // Only an opaque pending ID is kept in this tab, scoped to account and residence.
 // No note, title or access token is stored. Reloads can recover the same write.
 const pendingKey='pg-residence-pending-v1:'+session.userId+':'+residence.id;
 const busy=useRef(false);
 const [note,setNote]=useState(''),[state,setState]=useState<SaveState>({kind:'idle'});
 async function save(){
  if(busy.current||state.kind==='saved')return;busy.current=true;setState({kind:'saving'});
  try{
   const service=privateProjectsForSession(session);
   let id=sessionStorage.getItem(pendingKey);
   if(id){
    const existing=await service.getProject(id);
    if(existing.kind==='success'){sessionStorage.removeItem(pendingKey);setState({kind:'saved',title:existing.data.title});return;}
    if(existing.kind!=='empty'){setState({kind:'error',message:failure[existing.kind]??failure.recovery});return;}
   }else{
    id=crypto.randomUUID();sessionStorage.setItem(pendingKey,id);
   }
   const {title,description}=designIdeaProject(residence,note);
   const result=await service.saveProject({id,expected:-1,title,description});
   if(result.kind==='success'){sessionStorage.removeItem(pendingKey);setState({kind:'saved',title:result.data.title});}
   else setState({kind:'error',message:failure[result.kind]??'The idea could not be saved.'});
  }catch{setState({kind:'error',message:failure.recovery})}finally{busy.current=false}
 }
 if(state.kind==='saved')return <div role="status" className="space-y-3 rounded-3xl bg-[color-mix(in_srgb,var(--pg-accent)_12%,transparent)] p-4">
  <p className="font-medium">Saved privately to your Projects as “{state.title}”.</p>
  <p className="text-sm text-muted-foreground">Only your account can see it. Nothing was published.</p>
  <div className="flex flex-wrap gap-2"><Button asChild><Link to={builderPath(residence)}>Open it in World Builder</Link></Button><Button asChild variant="outline"><Link to="/projects">Open Projects</Link></Button></div>
 </div>;
 return <div className="space-y-3">
  <Field id={'idea-'+residence.id} label={<>Your design idea <span className="font-normal text-muted-foreground">(optional, private)</span></>}>
   <textarea id={'idea-'+residence.id} value={note} maxLength={1200} rows={3} onChange={e=>setNote(e.target.value)} placeholder="What would you keep, change or learn from this residence?" className={CONTROL}/>
  </Field>
  <div className="flex flex-wrap gap-2"><Button type="button" disabled={state.kind==='saving'} onClick={()=>void save()}>{state.kind==='saving'?'Saving privately…':'Save private design idea'}</Button><Button asChild variant="outline"><Link to={builderPath(residence)}>Open in World Builder</Link></Button></div>
  {state.kind==='error'&&<p role="alert" className="text-sm">{state.message} <Link className="underline" to="/projects">Open Projects</Link></p>}
 </div>;
}

function SaveIdea({residence}:{residence:Residence}){
 const {session,loading}=useIdentity();
 if(loading)return <p role="status" className="text-sm">Checking your account…</p>;
 if(!session)return <div className="space-y-3">
  <p className="text-sm">Sign in to keep this as a private design idea in your Projects. As a guest you can still open it in World Builder; anything you save there stays on this device only.</p>
  <div className="flex flex-wrap gap-2"><Button asChild><Link to={builderPath(residence)}>Open in World Builder</Link></Button><Button asChild variant="outline"><Link to="/account">Sign in</Link></Button></div>
 </div>;
 // A new session (or account) remounts the form, so a queued save can never run as someone else.
 return <IdeaForm key={session.user.id+':'+session.access_token+':'+residence.id} residence={residence} session={{userId:session.user.id,token:session.access_token}}/>;
}

// Wide screens: the chosen home stands beside the list. Narrower: it opens in place under its own card.
function useWide(){
 const q='(min-width: 1024px)';
 const [wide,setWide]=useState(()=>window.matchMedia(q).matches);
 useEffect(()=>{const m=window.matchMedia(q),f=()=>setWide(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);
 return wide;
}

function Home({residence:r}:{residence:Residence}){
 return <>
  <header className="space-y-1 max-lg:pr-10"><p className="text-xs uppercase tracking-[.2em] text-primary">Residence {r.number} · conceptual architecture</p><h2 id="residence-title" className="text-2xl font-semibold sm:text-3xl" style={{fontFamily:'var(--pg-heading-font)'}}>{r.name}</h2><p className="text-muted-foreground">{r.character}</p></header>
  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
   <ConceptPlan layout={r.layout} label={r.name+' concept plan'}/>
   <div className="space-y-4 text-sm">
    <div><h3 className="font-semibold">Architectural character</h3><ul className="mt-1 space-y-1">{r.traits.map(t=><li key={t} className="flex gap-2"><Glyph e="🏛️"/>{t}</li>)}</ul></div>
    <div><h3 className="font-semibold">Living systems</h3><ul className="mt-1 space-y-1">{r.systems.map(t=><li key={t} className="flex gap-2"><Glyph e="🌿"/>{t}</li>)}</ul></div>
    <p className="text-xs text-muted-foreground">The plan is an editable concept layout, not a site plan. Materials and systems are design intentions for learning.</p>
   </div>
  </div>
  <SaveIdea residence={r}/>
 </>;
}

export default function Residences(){
 const [params,setParams]=useSearchParams();
 const selected=residenceById(params.get('residence')??'')??residences[0];
 const inspector=useRef<HTMLElement>(null),chosen=useRef(false);
 const wide=useWide();
 // On a phone nothing is open until a home is chosen, or the address names one.
 const [open,setOpen]=useState(()=>Boolean(residenceById(params.get('residence')??'')));
 useEffect(()=>{if(chosen.current)inspector.current?.focus({preventScroll:false})},[selected.id]);
 const choose=(id:string)=>{
  if(!wide&&open&&id===selected.id){setOpen(false);return}
  chosen.current=true;setOpen(true);setParams(p=>{const n=new URLSearchParams(p);n.set('residence',id);return n},{replace:true});
 };
 return <Page eyebrow="Explore · Black Mountain" emoji="⛰️" title="The founding residences" purpose="Ten conceptual homes for the Black Mountain vision. Inspect one, keep a private idea, and shape it in World Builder.">
  <p role="note" className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-4 py-3 text-sm"><BasisBadge basis="concept"/>{CONCEPT_NOTICE}</p>
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
   <nav aria-label="Residence concepts" className="grid grid-flow-row-dense grid-cols-2 gap-2 sm:gap-3 lg:self-start">
    {residences.map(r=>{const on=r.id===selected.id&&(wide||open);return <Fragment key={r.id}>
     <button type="button" aria-pressed={on} onClick={()=>choose(r.id)} className={'group flex min-h-24 flex-col overflow-hidden rounded-3xl border text-left transition '+ring+(on?' border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_14%,var(--pg-card))]':' border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-card hover:border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]')}>
      <PlanPicture layout={r.layout} className="aspect-[3/2] w-full shrink-0 transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03]"/>
      <span className="relative block p-3 sm:p-4"><span className="text-xs tracking-[.2em] text-primary">{r.number}</span>
      <span className="block text-base font-semibold leading-snug sm:mt-1 sm:text-lg" style={{fontFamily:'var(--pg-heading-font)'}}>{r.name}</span>
      <span className="mt-1 text-sm leading-snug text-muted-foreground max-sm:line-clamp-3 sm:block sm:leading-5">{r.character}</span></span>
     </button>
     {on&&!wide&&<InPlace key={r.id} label={r.name} closeLabel="Close this residence" onClose={()=>setOpen(false)} back={chosen.current} className={panel+' relative col-span-full min-w-0 scroll-mt-4 space-y-4'}><Home residence={r}/></InPlace>}
    </Fragment>})}
   </nav>
   {wide&&<section ref={inspector} tabIndex={-1} aria-labelledby="residence-title" className={panel+' space-y-4 outline-none lg:sticky lg:top-24 lg:self-start'}><Home residence={selected}/></section>}
  </div>
  <section className={panel+' grid gap-4 sm:grid-cols-3'}>
   <div><h2 className="font-semibold">Walk the land</h2><p className="mt-1 text-sm text-muted-foreground">The public Black Mountain map shows real terrain with proposed territories.</p><Button asChild variant="outline" className="mt-3 h-auto whitespace-normal text-center"><a href={BLACK_MOUNTAIN_MAP_URL} target="_blank" rel="noopener noreferrer">Open the Black Mountain map ↗</a></Button></div>
   <div><h2 className="font-semibold">Learn the ideas</h2><p className="mt-1 text-sm text-muted-foreground">Regenerative architecture, soil and water, as learning pathways.</p><Button asChild variant="outline" className="mt-3"><Link to="/pathways#regenerative-architecture">Open the pathway</Link></Button></div>
   <div><h2 className="font-semibold">Reopen your designs</h2><p className="mt-1 text-sm text-muted-foreground">Ideas live in Projects; layouts live in My worlds.</p><div className="mt-3 flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/projects">Projects</Link></Button><Button asChild variant="outline"><Link to="/world-builder#world-library">My worlds</Link></Button></div></div>
  </section>
 </Page>;
}

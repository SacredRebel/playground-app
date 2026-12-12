// Explore › Black Mountain residences: inspect a conceptual residence, keep a private design idea,
// and carry it into the existing World Builder. Concept only throughout.
import {useEffect,useRef,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {ConceptPlan} from '../components/explore/ConceptPlan';
import {BasisBadge} from '../components/guide/PersonalGuide';
import {Page} from '../components/kit/Page';
import {Glyph} from '../components/theme/Glyph';
import {useIdentity} from '../contexts/IdentityContext';
import {BLACK_MOUNTAIN_MAP_URL} from '../data/communities';
import {privateProjectsForSession} from '../lib/playground/private-projects';
import {builderPath,CONCEPT_NOTICE,designIdeaProject,residenceById,residences,type Residence} from '../lib/playground/residences';

const ring='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]';
const primary='inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--pg-accent)] px-5 text-sm font-medium text-[var(--pg-on-accent)] disabled:opacity-50 '+ring;
const secondary='inline-flex min-h-11 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-5 text-sm hover:bg-[color-mix(in_srgb,var(--pg-accent)_12%,transparent)] '+ring;
const panel='rounded-[2rem] border border-[color-mix(in_srgb,var(--pg-accent)_22%,transparent)] bg-card p-5 sm:p-7';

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
  <div className="flex flex-wrap gap-2"><Link className={primary} to={builderPath(residence)}>Open it in World Builder</Link><Link className={secondary} to="/projects">Open Projects</Link></div>
 </div>;
 return <div className="space-y-3">
  <label className="block text-sm font-medium" htmlFor={'idea-'+residence.id}>Your design idea <span className="font-normal text-muted-foreground">(optional, private)</span></label>
  <textarea id={'idea-'+residence.id} value={note} maxLength={1200} rows={3} onChange={e=>setNote(e.target.value)} placeholder="What would you keep, change or learn from this residence?" className={'w-full rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-transparent p-3 text-sm '+ring}/>
  <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={state.kind==='saving'} onClick={()=>void save()}>{state.kind==='saving'?'Saving privately…':'Save private design idea'}</button><Link className={secondary} to={builderPath(residence)}>Open in World Builder</Link></div>
  {state.kind==='error'&&<p role="alert" className="text-sm">{state.message} <Link className="underline" to="/projects">Open Projects</Link></p>}
 </div>;
}

function SaveIdea({residence}:{residence:Residence}){
 const {session,loading}=useIdentity();
 if(loading)return <p role="status" className="text-sm">Checking your account…</p>;
 if(!session)return <div className="space-y-3">
  <p className="text-sm">Sign in to keep this as a private design idea in your Projects. As a guest you can still open it in World Builder; anything you save there stays on this device only.</p>
  <div className="flex flex-wrap gap-2"><Link className={primary} to={builderPath(residence)}>Open in World Builder</Link><Link className={secondary} to="/account">Sign in</Link></div>
 </div>;
 // A new session (or account) remounts the form, so a queued save can never run as someone else.
 return <IdeaForm key={session.user.id+':'+session.access_token+':'+residence.id} residence={residence} session={{userId:session.user.id,token:session.access_token}}/>;
}

export default function Residences(){
 const [params,setParams]=useSearchParams();
 const selected=residenceById(params.get('residence')??'')??residences[0];
 const inspector=useRef<HTMLElement>(null),chosen=useRef(false);
 useEffect(()=>{if(chosen.current)inspector.current?.focus({preventScroll:false})},[selected.id]);
 const choose=(id:string)=>{chosen.current=true;setParams(p=>{const n=new URLSearchParams(p);n.set('residence',id);return n},{replace:true})};
 return <Page width="full" eyebrow="Explore · Black Mountain" emoji="⛰️" title="The founding residences" purpose="Ten conceptual homes for the Black Mountain vision. Inspect one, keep a private idea, and shape it in World Builder.">
  <p role="note" className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] px-4 py-3 text-sm"><BasisBadge basis="concept"/>{CONCEPT_NOTICE}</p>
  <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
   <nav aria-label="Residence concepts" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:self-start">
    {residences.map(r=><button key={r.id} type="button" aria-pressed={r.id===selected.id} onClick={()=>choose(r.id)} className={'group min-h-24 rounded-3xl border p-4 text-left transition '+ring+(r.id===selected.id?' border-[var(--pg-accent)] bg-[color-mix(in_srgb,var(--pg-accent)_14%,var(--pg-card))]':' border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-card hover:border-[color-mix(in_srgb,var(--pg-accent)_50%,transparent)]')}>
     <span className="text-xs tracking-[.2em] text-primary/80">{r.number}</span>
     <span className="mt-1 block text-lg font-semibold" style={{fontFamily:'var(--pg-heading-font)'}}>{r.name}</span>
     <span className="mt-1 block text-sm text-muted-foreground">{r.character}</span>
    </button>)}
   </nav>
   <section ref={inspector} tabIndex={-1} aria-labelledby="residence-title" className={panel+' space-y-5 outline-none lg:sticky lg:top-24 lg:self-start'}>
    <header className="space-y-1"><p className="text-xs uppercase tracking-[.2em] text-primary/80">Residence {selected.number} · conceptual architecture</p><h2 id="residence-title" className="text-2xl font-semibold sm:text-3xl" style={{fontFamily:'var(--pg-heading-font)'}}>{selected.name}</h2><p className="text-muted-foreground">{selected.character}</p></header>
    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
     <ConceptPlan layout={selected.layout} label={selected.name+' concept plan'}/>
     <div className="space-y-4 text-sm">
      <div><h3 className="font-semibold">Architectural character</h3><ul className="mt-1 space-y-1">{selected.traits.map(t=><li key={t} className="flex gap-2"><Glyph e="🏛️"/>{t}</li>)}</ul></div>
      <div><h3 className="font-semibold">Living systems</h3><ul className="mt-1 space-y-1">{selected.systems.map(t=><li key={t} className="flex gap-2"><Glyph e="🌿"/>{t}</li>)}</ul></div>
      <p className="text-xs text-muted-foreground">The plan is an editable concept layout, not a site plan. Materials and systems are design intentions for learning.</p>
     </div>
    </div>
    <SaveIdea residence={selected}/>
   </section>
  </div>
  <section className={panel+' grid gap-4 sm:grid-cols-3'}>
   <div><h2 className="font-semibold">Walk the land</h2><p className="mt-1 text-sm text-muted-foreground">The public Black Mountain map shows real terrain with proposed territories.</p><a className={secondary+' mt-3'} href={BLACK_MOUNTAIN_MAP_URL} target="_blank" rel="noopener noreferrer">Open the Black Mountain map ↗</a></div>
   <div><h2 className="font-semibold">Learn the ideas</h2><p className="mt-1 text-sm text-muted-foreground">Regenerative architecture, soil and water, as learning pathways.</p><Link className={secondary+' mt-3'} to="/pathways#regenerative-architecture">Open the pathway</Link></div>
   <div><h2 className="font-semibold">Reopen your designs</h2><p className="mt-1 text-sm text-muted-foreground">Ideas live in Projects; layouts live in My worlds.</p><div className="mt-3 flex flex-wrap gap-2"><Link className={secondary} to="/projects">Projects</Link><Link className={secondary} to="/world-builder#world-library">My worlds</Link></div></div>
  </section>
 </Page>;
}

import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Page} from '../components/kit/Page';
import {Section} from '../components/kit/Section';
import {CONTROL,Field} from '../components/kit/Field';
import {backend} from '../lib/playground/client';
import {useIdentity} from '../contexts/IdentityContext';
import {LoadingCards} from '../components/kit/Status';
import {Note} from '../components/kit/Chip';
type Application={id:string;applicant:string;name:string;region:string;kind:string;summary:string;status:string};
const regions=['africa','asia','europe','north-america','south-america','oceania'];
const kinds=['landowner','community-founder','partner'];
export default function CommunityApplications(){
 const {session,role,loading}=useIdentity();
 const directory=<Button asChild variant="outline"><Link to="/communities">Community directory</Link></Button>;
 return <Page emoji="📝" eyebrow="Communities" title="Propose a community" purpose="Share a broad proposal for human review. Free participation; no wallet or purchase needed. An application does not publish a map marker, establish ownership, or grant site access.">
  {!backend||loading||!session?<Section title="Propose a community">
   {!backend?<>
    <p role="status">Preview only — private applications are not connected.</p>
    <p className="text-sm text-muted-foreground">Nothing can be sent from this preview. You can still look at the communities.</p>
    <Button asChild><Link to="/communities">Community directory</Link></Button>
   </>:loading?<LoadingCards count={2} label="Checking account…"/>:<>
    <p className="text-sm text-muted-foreground">You need an account to send a proposal.</p>
    <div className="flex flex-wrap gap-2"><Button asChild><Link to="/account">Sign in to apply</Link></Button>{directory}</div>
   </>}
  </Section>:<>
   <ApplicationPanel key={session.user.id} uid={session.user.id} admin={role==='admin'}/>
   <div>{directory}</div>
  </>}
 </Page>
}
function ApplicationPanel({uid,admin}:{uid:string;admin:boolean}){
 const cache=useQueryClient(),key=['community-applications',uid,admin];
 // The proposal is a short guided form: three steps, a progress bar, a review, and a clear end. What you type is kept on this
 // device (per account) until it is sent, so a reload or a closed tab loses nothing. The consent box is never remembered.
 const draftKey='pg.community-proposal:'+uid;
 const saved=(()=>{try{const d=JSON.parse(localStorage.getItem(draftKey)??'null');return d&&typeof d==='object'?d as Partial<{name:string;region:string;kind:string;summary:string;step:number}>:null}catch{return null}})();
 const [name,setName]=useState(typeof saved?.name==='string'?saved.name:''),[region,setRegion]=useState(regions.includes(saved?.region??'')?saved!.region!:regions[0]),[kind,setKind]=useState(kinds.includes(saved?.kind??'')?saved!.kind!:kinds[0]),[summary,setSummary]=useState(typeof saved?.summary==='string'?saved.summary:''),[consent,setConsent]=useState(false),[id,setId]=useState(()=>crypto.randomUUID());
 const [step,setStep]=useState(()=>saved?.step===1||saved?.step===2?saved.step:0),[tried,setTried]=useState(false);
 useEffect(()=>{try{if(name||summary)localStorage.setItem(draftKey,JSON.stringify({name,region,kind,summary,step}));else localStorage.removeItem(draftKey)}catch{/* private mode */}},[draftKey,name,region,kind,summary,step]);
 const list=useQuery({queryKey:key,retry:false,queryFn:async()=>{if(!backend)throw Error('Unavailable');const r=await backend.from('community_applications').select('id,applicant,name,region,kind,summary,status').order('created_at',{ascending:false}).limit(100);if(r.error)throw Error('Private application service unavailable');return r.data as Application[]}});
 const submit=useMutation({mutationFn:async()=>{if(!backend||!consent)throw Error('Consent required');const r=await backend.rpc('submit_community_application',{p_id:id,p_name:name,p_region:region,p_kind:kind,p_summary:summary,p_consent:consent});if(r.error)throw Error('Submission unavailable. Your application was not confirmed.');},onSuccess:()=>{setId(crypto.randomUUID());setName('');setSummary('');setConsent(false);setStep(3);setTried(false);try{localStorage.removeItem(draftKey)}catch{/* private mode */}void cache.invalidateQueries({queryKey:key})}});
 const decision=useMutation({mutationFn:async({id,status}:{id:string;status:string})=>{if(!backend)throw Error('Unavailable');const r=await backend.rpc('decide_community_application',{p_id:id,p_decision:status});if(r.error)throw Error('Decision not confirmed. Refresh and retry.');},onSuccess:()=>cache.invalidateQueries({queryKey:key})});
 const nameError=name.trim().length<2?'Give it a working name of at least 2 letters.':'';
 const summaryError=summary.trim().length<20?'Write at least 20 characters about the vision.':'';
 const STEPS=['Your project','Your vision','Review and send'];
 const next=()=>{const bad=step===0?nameError:summaryError;if(bad){setTried(true);return}setTried(false);setStep(s=>s+1)};
 const err=(text:string)=>tried&&text?<p className="text-sm text-destructive" role="alert">{text}</p>:null;
 return <>
  <form className="min-w-0 space-y-4 rounded-3xl border bg-card p-5" noValidate onSubmit={e=>{e.preventDefault();if(step<2)next();else if(consent&&!submit.isPending&&list.isSuccess)submit.mutate()}}>
   <h2 className="text-lg font-semibold">Private application</h2>
   {step<3&&<div className="space-y-1.5"><p className="text-sm text-muted-foreground">Step {step+1} of 3 · {STEPS[step]}</p><div role="progressbar" aria-label="Proposal progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step+1} className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--pg-text)_10%,transparent)]"><div className="h-full rounded-full bg-[var(--pg-accent)] transition-[width] duration-300 motion-reduce:transition-none" style={{width:((step+1)/3*100)+'%'}}/></div></div>}
   {step<2&&<p className="flex flex-wrap items-center gap-2 text-sm">Use a working project name and broad region only. <Note kind="draft" label="What not to include">Use a working project name and broad region only. Do not include private addresses, coordinates, contact details, identification, confidential land documents or sacred locations. Your account and authorized reviewers can access the submission. <Link to="/privacy" className="underline">Privacy notice</Link>.</Note></p>}
   {step===0&&<div className="grid gap-4 md:grid-cols-3">
    <div><Field id="app-name" label="Working project name"><Input id="app-name" className={CONTROL} autoComplete="off" required minLength={2} maxLength={120} value={name} aria-invalid={Boolean(tried&&nameError)} onChange={e=>setName(e.target.value)}/></Field>{err(nameError)}</div>
    <Field id="app-region" label="Broad region"><select id="app-region" className={CONTROL} value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(x=><option key={x} value={x}>{x}</option>)}</select></Field>
    <Field id="app-kind" label="Participation type"><select id="app-kind" className={CONTROL} value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(x=><option key={x}>{x}</option>)}</select></Field>
   </div>}
   {step===1&&<div><Field id="app-summary" label="Regenerative vision"><textarea id="app-summary" className={CONTROL} required minLength={20} maxLength={1000} rows={5} value={summary} aria-invalid={Boolean(tried&&summaryError)} onChange={e=>setSummary(e.target.value)}/></Field>{err(summaryError)}<p className="mt-1 text-right text-xs text-muted-foreground">{summary.length} / 1000</p></div>}
   {step===2&&<div className="space-y-3">
    <dl className="grid gap-2 rounded-2xl border p-4 text-sm sm:grid-cols-[10rem_1fr]">
     <dt className="text-muted-foreground">Working project name</dt><dd className="font-medium">{name}</dd>
     <dt className="text-muted-foreground">Broad region</dt><dd>{region}</dd>
     <dt className="text-muted-foreground">Participation type</dt><dd>{kind}</dd>
     <dt className="text-muted-foreground">Regenerative vision</dt><dd className="whitespace-pre-wrap">{summary}</dd>
    </dl>
    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I consent to private application review and will not submit sensitive information.</label>
   </div>}
   {step===3&&<div className="space-y-3 py-2 text-center"><p className="text-3xl text-[var(--pg-accent)]" aria-hidden>✦</p><p role="status" className="font-semibold">Application received for private review.</p><p className="text-sm text-muted-foreground">You can follow it under My applications below.</p><Button type="button" variant="outline" onClick={()=>setStep(0)}>Propose another</Button></div>}
   {step<3&&<div className="flex flex-wrap items-center gap-2">
    {step>0&&<Button type="button" variant="outline" onClick={()=>{setTried(false);setStep(s=>s-1)}}>Back</Button>}
    {step<2?<Button type="submit">Next</Button>:<Button disabled={!consent||submit.isPending||list.isError||list.isPending}>{submit.isPending?'Submitting…':'Submit for review'}</Button>}
   </div>}
   {step===2&&!submit.isPending&&(list.isError?<p className="text-sm">Your earlier applications could not load, so sending is paused. Please try again later.</p>:list.isPending?<p className="text-xs text-muted-foreground">Checking your earlier applications first…</p>:!consent?<p className="text-xs text-muted-foreground">Tick the consent box above to send.</p>:null)}
   {submit.error&&<p role="alert">{submit.error.message}</p>}
  </form>
  <Section title={admin?'Private review queue':'My applications'}>
   {list.isPending?<LoadingCards count={2} label="Loading applications…"/>:list.isError?<div className="space-y-2"><p role="alert">Private application service unavailable.</p><Button variant="outline" onClick={()=>void list.refetch()}>Try again</Button></div>:list.data.length===0?<p>No applications yet.</p>:list.data.map(a=><article key={a.id} className="space-y-2 rounded-2xl border p-4">
    <h3 className="font-semibold">{a.name}</h3>
    <p className="text-sm">{a.region} · {a.kind} · {a.status.replace(/_/g,' ')}</p>
    <p className="max-w-3xl">{a.summary}</p>
    {a.status==='pending'&&(a.applicant===uid?<Button variant="outline" disabled={decision.isPending} onClick={()=>decision.mutate({id:a.id,status:'withdrawn'})}>Withdraw</Button>:admin?<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={decision.isPending} onClick={()=>decision.mutate({id:a.id,status:'accepted_for_review'})}>Accept for diligence</Button><Button variant="outline" disabled={decision.isPending} onClick={()=>decision.mutate({id:a.id,status:'declined'})}>Decline</Button></div>:null)}
   </article>)}
   {decision.error&&<p role="alert">{decision.error.message}</p>}
   {admin&&<p className="text-sm text-muted-foreground">Acceptance is private diligence only. Use existing community administration for a separately verified and consented public card.</p>}
  </Section>
 </>
}

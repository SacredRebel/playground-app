import {useState} from 'react';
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
 const [name,setName]=useState(''),[region,setRegion]=useState(regions[0]),[kind,setKind]=useState(kinds[0]),[summary,setSummary]=useState(''),[consent,setConsent]=useState(false),[id,setId]=useState(()=>crypto.randomUUID());
 const list=useQuery({queryKey:key,retry:false,queryFn:async()=>{if(!backend)throw Error('Unavailable');const r=await backend.from('community_applications').select('id,applicant,name,region,kind,summary,status').order('created_at',{ascending:false}).limit(100);if(r.error)throw Error('Private application service unavailable');return r.data as Application[]}});
 const submit=useMutation({mutationFn:async()=>{if(!backend||!consent)throw Error('Consent required');const r=await backend.rpc('submit_community_application',{p_id:id,p_name:name,p_region:region,p_kind:kind,p_summary:summary,p_consent:consent});if(r.error)throw Error('Submission unavailable. Your application was not confirmed.');},onSuccess:()=>{setId(crypto.randomUUID());setName('');setSummary('');setConsent(false);void cache.invalidateQueries({queryKey:key})}});
 const decision=useMutation({mutationFn:async({id,status}:{id:string;status:string})=>{if(!backend)throw Error('Unavailable');const r=await backend.rpc('decide_community_application',{p_id:id,p_decision:status});if(r.error)throw Error('Decision not confirmed. Refresh and retry.');},onSuccess:()=>cache.invalidateQueries({queryKey:key})});
 return <>
  <form className="min-w-0 space-y-4 rounded-3xl border bg-card p-5" onSubmit={e=>{e.preventDefault();submit.mutate()}}>
   <h2 className="text-lg font-semibold">Private application</h2>
   <p className="max-w-3xl text-sm">Use a working project name and broad region only. Do not include private addresses, coordinates, contact details, identification, confidential land documents or sacred locations. Your account and authorized reviewers can access the submission. <Link to="/privacy" className="underline">Privacy notice</Link>.</p>
   <div className="grid gap-4 md:grid-cols-3">
    <Field id="app-name" label="Working project name"><Input id="app-name" className={CONTROL} required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></Field>
    <Field id="app-region" label="Broad region"><select id="app-region" className={CONTROL} value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(x=><option key={x} value={x}>{x}</option>)}</select></Field>
    <Field id="app-kind" label="Participation type"><select id="app-kind" className={CONTROL} value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(x=><option key={x}>{x}</option>)}</select></Field>
   </div>
   <Field id="app-summary" label="Regenerative vision"><textarea id="app-summary" className={CONTROL} required minLength={20} maxLength={1000} rows={5} value={summary} onChange={e=>setSummary(e.target.value)}/></Field>
   <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I consent to private application review and will not submit sensitive information.</label>
   <Button disabled={!consent||submit.isPending||list.isError||list.isPending}>{submit.isPending?'Submitting…':'Submit for review'}</Button>
   {!submit.isPending&&(list.isError?<p className="text-sm">Your earlier applications could not load, so sending is paused. Please try again later.</p>:list.isPending?<p className="text-xs text-muted-foreground">Checking your earlier applications first…</p>:!consent?<p className="text-xs text-muted-foreground">Tick the consent box above to send.</p>:null)}
   {submit.isSuccess&&<p role="status">Application received for private review.</p>}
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

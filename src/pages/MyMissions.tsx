import {SectionNav} from '../components/SectionNav';
import {PageIntro,EmptyState} from '../components/kit/Page';
import {Card,Fold} from '../components/kit/Section';
import {InPlace} from '../components/kit/InPlace';
import {CONTROL,Field} from '../components/kit/Field';
import {useConfirm} from '../components/kit/Confirm';
import {RewardStatus} from '../components/RewardStatus';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../components/ui/button';
import {adapter,isPreview} from '../lib/playground/adapter';
import {submitPrivateText,readTextFile,rpc} from '../lib/playground/contribution';
import {backend} from '../lib/playground/client';
import {useIdentity} from '../contexts/IdentityContext';
import type {MissionInstance} from '../../docs/missions/adapter-contract.v1';
import {LoadingCards} from '../components/kit/Status';
import {TRACK,trackStop} from '../lib/playground/mission-look';

type Review={instance_id:string;revision:number;decision:string;reason:string};
const QUIET='inline-flex min-h-11 items-center text-sm underline underline-offset-4';
const STATE:Record<string,string>={
 accepted:'Accepted. Do the mission, then send your evidence.',in_progress:'In progress.',submitted:'Submitted. Waiting for a steward to review.',
 under_review:'A steward is reviewing your evidence.',needs_changes:'Changes asked for. Fix your evidence and send it again.',verified:'Verified.',
 rejected:'Not verified. You can ask for an independent appeal.',appealed:'Appealed. Waiting for another review.',cancelled:'Cancelled.',expired:'Expired.',
};
const canSend=(i:MissionInstance)=>['accepted','needs_changes'].includes(i.state);

// Your track for one mission: accepted, doing, proof sent, reviewed. The stop you are at is filled; a mission
// that left the track (cancelled or expired) shows no stop.
function Track({state}:{state:string}){
 const at=trackStop(state);
 if(at===null)return null;
 return <ol aria-label="Where this mission stands" className="grid grid-cols-4 gap-1">{TRACK.map((label,n)=>{const done=n<at,here=n===at;return <li key={label} aria-current={here?'step':undefined} className="space-y-1">
  <span aria-hidden className={'block h-1.5 rounded-full transition-colors duration-300 '+(done||here?'bg-[var(--pg-accent)]':'bg-[color-mix(in_srgb,var(--pg-text)_12%,transparent)]')}/>
  <span className={'block text-xs '+(here?'font-semibold text-[var(--pg-text)]':'text-muted-foreground')}>{label}{done&&<span className="sr-only"> (done)</span>}</span>
 </li>})}</ol>;
}

export default function MyMissions(){
 const {session}=useIdentity();const confirm=useConfirm();
 const [items,setItems]=useState<MissionInstance[]>([]),[reviews,setReviews]=useState<Review[]>([]),[note,setNote]=useState(''),[failed,setFailed]=useState(false),[loading,setLoading]=useState(false),[selected,setSelected]=useState<MissionInstance|null>(null),[text,setText]=useState(''),[busy,setBusy]=useState(false),[photo,setPhoto]=useState<File|null>(null);
 async function load(){if(!session||!backend)return;setLoading(true);try{const p=await adapter.getMyMissions();setItems(p.items);const {data,error}=await backend.from('reviews').select('instance_id,revision,decision,reason');if(error)throw Error(error.message);setReviews(data||[])}catch(e){setFailed(true);setNote(e instanceof Error?e.message:'Unavailable')}finally{setLoading(false)}}
 useEffect(()=>{setItems([]);setReviews([]);setSelected(null);setText('');setPhoto(null);void load()},[session?.user.id]);
 async function act(fn:()=>Promise<unknown>){setBusy(true);setFailed(false);setNote('');try{await fn();setNote('Saved.');await load()}catch(e){setFailed(true);setNote(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}}
 // Opens one mission's form, or closes it (null). Typed evidence is only thrown away after a yes.
 async function open(next:MissionInstance|null){
  if(busy||(next&&next.instanceId===selected?.instanceId))return;
  if(selected&&(text||photo)&&!(await confirm({title:'Throw away your evidence?',body:'What you typed or attached has not been sent.',confirm:'Throw away',cancel:'Keep writing',danger:true})))return;
  setSelected(next);setText('');setPhoto(null);
 }
 const signedOut=isPreview||!session;
 const primary=selected?null:items.find(canSend)?.instanceId;
 const status=<p role={failed?'alert':'status'} className={failed?'rounded-2xl border border-destructive p-3 text-sm text-destructive':'text-sm'}>{note}</p>;

 return <main className="min-h-screen bg-background"><section className="space-y-4 px-4 py-5 sm:px-6 lg:px-8">
  <PageIntro emoji="🌱" eyebrow="Missions · yours · My missions & contributions" title="Mine" purpose="What you accepted, what you submitted and what the stewards decided."/>
  {signedOut?<EmptyState emoji="🌱" title="Nothing here yet">
    <p>Sign in to accept and submit published missions. Preview has no real progress.</p>
    <div className="mt-3 flex flex-wrap items-center justify-center gap-3"><Button asChild><Link to="/account">Sign in</Link></Button><Link className={QUIET} to="/missions">Browse missions</Link></div>
   </EmptyState>:<>
   {!selected&&status}
   {failed&&!selected&&<Button variant="outline" onClick={()=>{setFailed(false);setNote('');void load()}}>Try again</Button>}
   {loading&&<LoadingCards count={2} label="Loading your missions…"/>}
   {!loading&&!failed&&items.length===0&&<Card className="space-y-3"><p className="font-semibold">Your next contribution starts here.</p><p className="text-sm text-muted-foreground">You have not accepted any missions yet.</p><Button asChild><Link to="/missions">Find a mission</Link></Button></Card>}
   {items.map(i=><Card key={i.instanceId} className="space-y-3">
     <h2 className="text-lg font-semibold">{i.mission.id} · v{i.mission.version}</h2>
     <Track state={i.state}/>
     <p>{STATE[i.state]??i.state} <span className="text-sm text-muted-foreground">Revision {i.revision}.</span></p>
     {i.state==='verified'&&<RewardStatus instanceId={i.instanceId}/>}
     {reviews.filter(r=>r.instance_id===i.instanceId).map(r=><p key={r.revision} className="max-w-prose border-l pl-3 text-sm">Review update: {r.decision} — {r.reason}</p>)}
     {canSend(i)&&<Button variant={i.instanceId===primary?'default':'outline'} aria-expanded={selected?.instanceId===i.instanceId} onClick={()=>void open(i)}>Submit private evidence</Button>}
     {i.state==='rejected'&&<Button variant="outline" disabled={busy} onClick={()=>act(()=>rpc('appeal',{p_instance:i.instanceId,p_revision:i.revision}))}>Request independent appeal</Button>}
     {selected?.instanceId===i.instanceId&&<InPlace key={i.instanceId} label={'Evidence for '+selected.mission.id} closeLabel="Close evidence form" onClose={()=>void open(null)} className="relative rounded-3xl border border-primary p-4">
       <form className="max-w-3xl space-y-3" onSubmit={e=>{e.preventDefault();void act(async()=>{await submitPrivateText(selected.instanceId,selected.revision,text,photo);setSelected(null);setText('');setPhoto(null)})}}>
        <label htmlFor="proof" className="block pr-12 font-semibold">Evidence for {selected.mission.id}</label>
        <p className="text-sm">Remove names, addresses, precise locations and sensitive data before submitting.</p>
        <Fold emoji="ℹ️" title="About files, photos and review">
         <p className="text-sm">Private text and an optional JPEG are supported. The server re-encodes photos to remove metadata; visible people, addresses and location details must be removed before uploading. Reviewers can request a revision.</p>
        </Fold>
        <Field id="proof-file" label="Import a plain-text file"><input id="proof-file" className={CONTROL} type="file" accept=".txt,text/plain" onChange={async e=>{const file=e.target.files?.[0];if(file)try{setText(await readTextFile(file))}catch(err){setNote(err instanceof Error?err.message:'File unavailable')}}}/></Field>
        <Field id="proof-photo" label="Optional JPEG evidence (2 MB, 4 megapixels maximum)"><input id="proof-photo" className={CONTROL} type="file" accept="image/jpeg" onChange={e=>setPhoto(e.target.files?.[0]??null)}/></Field>
        <textarea id="proof" className={CONTROL} rows={6} required minLength={20} maxLength={10000} value={text} onChange={e=>setText(e.target.value)}/>
        {status}
        <div className="flex flex-wrap gap-3"><Button disabled={busy}>{busy?'Submitting…':'Submit for review'}</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>void open(null)}>Cancel</Button></div>
       </form>
      </InPlace>}
    </Card>)}
   {items.length>0&&<Link className={QUIET} to="/missions">Browse missions</Link>}
  </>}
  <Fold emoji="👤" title="More about you" summary="Your Higher Self and your other personal pages.">
   <SectionNav kind="me"/>
   <Link className={QUIET} to="/higher-self">Your Higher Self</Link>
  </Fold>
 </section></main>;
}

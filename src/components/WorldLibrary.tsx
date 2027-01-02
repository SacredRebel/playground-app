import {useCallback,useEffect,useRef,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {Button} from './ui/button';
import {useConfirm} from './kit/Confirm';
import {cleanDraft,validateDraft,type Draft} from '../lib/playground/world-builder';
import {readLibrary,saveLocalWorld,removeLocalWorld,type SavedWorld} from '../lib/playground/world-library';
import {parseAccountWorld,planWorldSave,type AccountWorld} from '../lib/playground/world-draft-concurrency';
export function WorldLibrary({draft,onOpen,onWalk,revision=0}:{draft:Draft;onOpen:(d:Draft)=>void;onWalk:(d:Draft)=>void;revision?:number}){
 const {session}=useIdentity();
 const uid=session?.user.id;
 return <Library key={(uid??'preview')+':'+revision} uid={uid} draft={draft} onOpen={onOpen} onWalk={onWalk}/>;
}
function Library({uid,draft,onOpen,onWalk}:{uid?:string;draft:Draft;onOpen:(d:Draft)=>void;onWalk:(d:Draft)=>void}){
 const confirm=useConfirm();
 const scope=uid??'preview';
 const [local,setLocal]=useState(()=>readLibrary(scope)),[cloud,setCloud]=useState<AccountWorld[]>([]);
 const [cloudState,setCloudState]=useState<'loading'|'ready'|'recovery'>('loading');
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const [selection,setSelection]=useState<{id:string;expected:string|null}>(()=>({id:crypto.randomUUID(),expected:null}));
 const generation=useRef(0),inFlight=useRef(false);
 const loadCloud=useCallback(async()=>{
  const epoch=++generation.current;
  if(!uid||!backend){setCloud([]);setCloudState('recovery');return}
  setCloudState('loading');
  try{
   const r=await backend.from('world_drafts').select('id,owner_id,layout,updated_at').eq('owner_id',uid).order('updated_at',{ascending:false}).order('id').limit(20);
   if(generation.current!==epoch)return;
   if(r.error||!Array.isArray(r.data))throw Error();
   const parsed=r.data.map(row=>parseAccountWorld(row,uid));
   if(parsed.some(x=>x===null))throw Error();
   setCloud(parsed.filter((x):x is AccountWorld=>x!==null));setCloudState('ready');
  }catch{if(generation.current===epoch){setCloud([]);setCloudState('recovery')}}
 },[uid]);
 useEffect(()=>{void loadCloud();return()=>{generation.current++}},[loadCloud]);
 function open(r:SavedWorld,expected:string|null=null){setSelection({id:r.id,expected});onOpen(r.layout);setStatus('Layout opened.')}
 async function deleteCloud(row:AccountWorld){
  if(!uid||!backend||cloudState!=='ready'||inFlight.current||!await confirm({title:'Remove this account world draft?',body:'It cannot be brought back.',confirm:'Remove',danger:true})||inFlight.current)return;
  inFlight.current=true;setBusy(true);
  try{
   const r=await backend.from('world_drafts').delete().eq('id',row.id).eq('owner_id',uid).eq('updated_at',row.updatedAt).select('id').maybeSingle();
   if(r.error)throw Error();
   if(r.data?.id!==row.id){setStatus('Conflict: the account copy changed or was removed. Reload and review it.');await loadCloud();return}
   setCloud(old=>old.filter(x=>x.id!==row.id));
   setSelection(s=>s.id===row.id?{id:crypto.randomUUID(),expected:null}:s);
   setStatus('Account copy removed.');
  }catch{setStatus('Account deletion was not confirmed. Reload before retrying.');await loadCloud()}finally{inFlight.current=false;setBusy(false)}
 }
 async function saveCloud(){
  if(!uid||!backend||inFlight.current)return;
  const plan=planWorldSave(selection.id,draft,selection.expected,cloudState==='ready'?cloud:null);
  if(plan.kind==='conflict'){setStatus('Conflict: open the latest account copy or save as a new copy. Your current layout is unchanged.');return}
  if(plan.kind==='recovery'){setStatus('Reload account storage or save on this device.');return}
  inFlight.current=true;setBusy(true);
  try{
   const fields='id,owner_id,layout,updated_at';
   const r=plan.kind==='create'
    ?await backend.from('world_drafts').insert({id:plan.id,owner_id:uid,layout:plan.layout}).select(fields).maybeSingle()
    :await backend.from('world_drafts').update({layout:plan.layout}).eq('id',plan.id).eq('owner_id',uid).eq('updated_at',plan.expected).select(fields).maybeSingle();
   if(r.error){
    if(r.error.code==='23505'){setStatus('Conflict: an account copy already exists or the library changed. Reload and review.');await loadCloud();return}
    throw Error();
   }
   const saved=parseAccountWorld(r.data,uid);
   if(!saved||saved.id!==plan.id){setStatus('Account save was not confirmed. Reload and review before retrying.');await loadCloud();return}
   setCloud(old=>[saved,...old.filter(x=>x.id!==saved.id)].slice(0,20));
   setSelection({id:saved.id,expected:saved.updatedAt});
   setStatus('Saved this concept snapshot to your account world library.');
  }catch{setStatus('Account save was not confirmed. Reload before retrying, or export this layout.');await loadCloud()}finally{inFlight.current=false;setBusy(false)}
 }
 return <section className="rounded-3xl border bg-card p-5 space-y-3"><h2 className="text-lg font-semibold">My worlds</h2><p className="text-sm text-muted-foreground">Concept drafts only. Device saves stay in this browser and are not protected from other people with device access. Account saves require the reviewed database migration. Neither publishes a world.</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!validateDraft(draft)||busy} onClick={()=>{try{setLocal(saveLocalWorld(scope,selection.id,draft));setStatus('Saved on this device.')}catch{setStatus('Device save failed. Export your layout instead.')}}}>Save on this device</Button>{uid&&<Button variant="outline" disabled={busy||cloudState!=='ready'||!validateDraft(draft)} onClick={()=>void saveCloud()}>Save to my account</Button>}<Button variant="outline" disabled={busy} onClick={()=>{setSelection({id:crypto.randomUUID(),expected:null});setStatus('Next save will create a new copy.')}}>Save as new copy</Button><Button variant="outline" disabled={!validateDraft(draft)} onClick={()=>onWalk(cleanDraft(draft))}>Walk through this world</Button></div><div className="space-y-2"><h3 className="text-sm font-medium">On this device</h3>{local.length===0?<p className="text-xs text-muted-foreground">No device layouts saved.</p>:local.map(r=><div key={r.id} className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"><span className="mr-auto text-sm">{r.layout.name}</span><Button size="sm" variant="outline" disabled={busy} onClick={()=>open(r)}>Edit</Button><Button size="sm" variant="outline" onClick={()=>onWalk(r.layout)}>Enter</Button><Button size="sm" variant="ghost" disabled={busy} onClick={()=>{try{setLocal(removeLocalWorld(scope,r.id));setStatus('Device copy removed.')}catch{setStatus('Device removal failed.')}}}>Remove device copy</Button></div>)}</div><div className="space-y-2"><h3 className="text-sm font-medium">My account</h3>{!uid?<p className="text-xs text-muted-foreground">Sign in to use account storage.</p>:cloudState==='loading'?<p role="status" className="text-xs text-muted-foreground">Loading account layouts…</p>:cloudState==='recovery'?<p role="status" className="text-xs text-muted-foreground">Account storage unavailable. Device saves remain available.</p>:cloud.length===0?<p className="text-xs text-muted-foreground">No account layouts saved.</p>:cloud.map(r=><div key={r.id} className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"><span className="mr-auto text-sm">{r.layout.name}</span><Button size="sm" variant="outline" disabled={busy} onClick={()=>open(r,r.updatedAt)}>Edit</Button><Button size="sm" variant="outline" onClick={()=>onWalk(r.layout)}>Enter</Button><Button size="sm" variant="ghost" disabled={busy} onClick={()=>void deleteCloud(r)}>Remove account copy</Button></div>)}{uid&&<Button size="sm" variant="outline" disabled={busy||cloudState==='loading'} onClick={()=>void loadCloud()}>Reload account layouts</Button>}</div><p role="status" className="text-sm">{status}</p></section>;
}

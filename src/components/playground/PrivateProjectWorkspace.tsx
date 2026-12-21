import {useCallback,useEffect,useState,useRef,useId,type FormEvent,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {prepareSpatialProposal,type SpatialProposalPreview} from '../../lib/playground/spatial-proposal.mjs';
import {useIdentity} from '../../contexts/IdentityContext';
import {usePrivateProjectOperation} from '../../hooks/usePrivateProjectOperation';
import {PrivateProjectCreation,PrivateTaskRow} from './PrivateProjectCreation';
import type {OperationState,Project,Progress,PrivateProjectService,Result} from '../../lib/playground/private-project-service.mjs';

const control='min-h-11 rounded-lg border px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50';
function Status<T>({state,empty='Nothing saved yet.'}:{state:OperationState<T>;empty?:string}){
 if(state.kind==='success')return null;
 if(state.kind==='loading')return <p role="status">Loading…</p>;
 if(state.kind==='empty')return <p role="status">{empty}</p>;
 return <p role="alert">{state.reason}</p>;
}
const loadTasks=(s:PrivateProjectService,id:string,after?:string)=>s.listTasks(id,after);
const loadLogs=(s:PrivateProjectService,id:string,after?:string)=>s.listLogs(id,after);
function ReadCollection<T extends {id:string}>({title,projectId,load,render}:{title:string;projectId:string;load:(service:PrivateProjectService,id:string,after?:string)=>Promise<Result<T[]>>;render:(row:T)=>ReactNode}){
 const {state,run}=usePrivateProjectOperation<T[]>();
 const [after,setAfter]=useState<string|undefined>();
 const reload=useCallback(()=>void run(s=>load(s,projectId,after)),[run,load,projectId,after]);
 useEffect(reload,[reload]);
 const rows=state.kind==='success'?state.data:[];
 return <section className="space-y-2 rounded-xl border p-4"><h2 className="text-lg font-semibold">{title}</h2>
 <Status state={state}/><button className={control} onClick={reload}>Reload {title.toLowerCase()}</button>
 {rows.length>0&&<ul className="space-y-2">{rows.map(r=><li key={r.id} className="rounded-lg border p-3 break-words">{render(r)}</li>)}</ul>}
 <div className="flex flex-wrap gap-2">{after&&<button className={control} onClick={()=>setAfter(undefined)}>First page</button>}
 {rows.length===50&&<button className={control} onClick={()=>setAfter(rows[49].id)}>Next page</button>}</div>
 </section>;
}
function ProjectEditor({project,initial,onSaved,onClose}:{project?:Project;initial?:SpatialProposalPreview;onSaved:(id:string)=>void;onClose:()=>void}){
 const {state,run}=usePrivateProjectOperation<Project>();
 const check=usePrivateProjectOperation<Project>();
 const [title,setTitle]=useState(project?.title??initial?.title??'');
 const [description,setDescription]=useState(project?.description??initial?.description??'');
 const descriptionId=useId();
 const [archive,setArchive]=useState(Boolean(project?.archived_at));
 const [attempt,setAttempt]=useState(false);
 const [id,setId]=useState<string|null>(project?.id??null);
 const inFlight=useRef(false);
 const save=async(e:FormEvent)=>{
  e.preventDefault(); if(inFlight.current||attempt||!title.trim())return;
  inFlight.current=true; const stableId=id??crypto.randomUUID();setId(stableId);setAttempt(true);
  try{await run(s=>s.saveProject({id:stableId,expected:project?.revision??-1,title:title.trim(),description,archive}))}finally{inFlight.current=false}
 };
 const verify=()=>{if(id)void check.run(s=>s.getProject(id))};
 const known=state.kind==='success'?state.data:check.state.kind==='success'?check.state.data:null;
 const busy=state.kind==='loading'||check.state.kind==='loading';
 const close=()=>{if(inFlight.current||busy)return;onClose()};
 return <section className="rounded-xl border p-4 space-y-3"><h2 className="text-lg font-semibold">{project?'Edit project details':'Create a private project'}</h2>
 <form className="space-y-3" onSubmit={save}>
 <label className="block">Project name<input required maxLength={120} value={title} disabled={attempt} onChange={e=>setTitle(e.target.value)} className={control+' block w-full'}/></label>
 <div><label htmlFor={descriptionId} className="block">Description</label><textarea id={descriptionId} maxLength={4000} value={description} disabled={attempt} onChange={e=>setDescription(e.target.value)} className={control+' block w-full'}/></div>
 {project&&<label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={archive} disabled={attempt} onChange={e=>setArchive(e.target.checked)}/>Archive project</label>}
 <div className="flex flex-wrap gap-2"><button className={control+' bg-primary text-primary-foreground'} disabled={attempt||!title.trim()} type="submit">{project?'Save changes':'Create project'}</button>
 <button type="button" className={control} disabled={busy} onClick={close}>{attempt?'Return and reload':'Cancel'}</button></div>
 </form>
 {attempt&&<><Status state={state}/>{state.kind==='success'?<p role="status">Saved. Open the saved record to continue.</p>:state.kind!=='loading'&&<><p>Do not repeat the write until you check the saved record. An interrupted response may still have saved your changes.</p><button className={control} onClick={verify} disabled={check.state.kind==='loading'}>Check saved record</button><Status state={check.state} empty="No record found in this check. Reload the workspace before any new attempt."/></>}
 {known&&<button className={control} onClick={()=>onSaved(known.id)}>{state.kind==='success'?'Open saved project':'Open current record'}</button>}</>}
 </section>;
}
function Detail({id,onBack}:{id:string;onBack:()=>void}){
 const {state,run}=usePrivateProjectOperation<Project>();
 const progress=usePrivateProjectOperation<Progress>();
 const reload=useCallback(()=>void run(s=>s.getProject(id)),[run,id]);
 const reloadProgress=useCallback(()=>void progress.run(s=>s.getProgress(id)),[progress.run,id]);
 const [editing,setEditing]=useState(false);
 const [taskRevision,setTaskRevision]=useState(0),[logRevision,setLogRevision]=useState(0);
 const tasksSaved=useCallback(()=>{setTaskRevision(n=>n+1);reloadProgress()},[reloadProgress]);
 const logsSaved=useCallback(()=>setLogRevision(n=>n+1),[]);
 useEffect(reload,[reload]);useEffect(reloadProgress,[reloadProgress]);
 const p=state.kind==='success'?state.data:null;
 return <section className="space-y-4"><div className="flex flex-wrap gap-2"><button className={control} onClick={onBack}>All private projects</button><button className={control} onClick={()=>{setEditing(false);reload();reloadProgress()}}>Reload project</button></div>
 <Status state={state} empty="This project is not available."/>
 {p&&<><div className="rounded-xl border p-4 space-y-2"><h2 className="text-2xl font-semibold break-words">{p.title}</h2><p className="whitespace-pre-wrap break-words">{p.description}</p><p className="text-sm text-muted-foreground">{p.archived_at?'Archived':'Active'} · Revision {p.revision}</p>
 {!editing&&<button className={control} onClick={()=>setEditing(true)}>Edit details</button>}</div>
 {editing&&<ProjectEditor key={p.id+':'+p.revision} project={p} onSaved={()=>{setEditing(false);reload()}} onClose={()=>{setEditing(false);reload();reloadProgress()}}/>}
 {!p.archived_at&&<PrivateProjectCreation projectId={id} onTasksSaved={tasksSaved} onLogsSaved={logsSaved}/>}
 <ReadCollection key={"tasks:"+taskRevision} title="Tasks" load={loadTasks} projectId={id} render={t=><PrivateTaskRow task={t} editable={!p.archived_at} onSaved={tasksSaved}/>}/>
 <ReadCollection key={"logs:"+logRevision} title="Project journal" load={loadLogs} projectId={id} render={l=><><p className="whitespace-pre-wrap">{l.body}</p><time dateTime={l.created_at}>{new Date(l.created_at).toLocaleDateString()}</time></>}/>
 <section className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Verified contribution</h2><Status state={progress.state} empty="No verified progress available."/>
 {progress.state.kind==='success'&&<p>{progress.state.data.verifiedCount} independently verified of {progress.state.data.linkedCount} linked missions · {progress.state.data.verifiedXp} verified XP</p>}
 <p className="text-sm text-muted-foreground">Project details and journal entries are not verified evidence or financial rewards.</p></section></>}
 </section>;
}
function Workspace(){
 const {state,run}=usePrivateProjectOperation<Project[]>();
 const [offset,setOffset]=useState(0),[selected,setSelected]=useState<string|null>(null),[creating,setCreating]=useState(false);
 const [proposal,setProposal]=useState<SpatialProposalPreview|undefined>();
 const [importError,setImportError]=useState('');
 const importEpoch=useRef(0);
 useEffect(()=>()=>{importEpoch.current++},[]);
 async function loadProposal(file:File|undefined){
  const epoch=++importEpoch.current;setProposal(undefined);setImportError('');
  if(!file)return;
  if(file.size>16384){setImportError('Choose a proposal JSON file under 16 KB.');return}
  try{
   const result=prepareSpatialProposal(await file.text());
   if(importEpoch.current!==epoch)return;
   if(result.kind==='invalid'){setImportError(result.message);return}
   setProposal(result);
  }catch{if(importEpoch.current===epoch)setImportError('Unable to read the local proposal. Nothing was saved.')}
 }
 const reload=useCallback(()=>void run(s=>s.listProjects(offset)),[run,offset]);
 useEffect(reload,[reload]);
 const rows=state.kind==='success'?state.data:[];
 if(selected)return <Detail key={selected} id={selected} onBack={()=>{setSelected(null);reload()}}/>;
 return <section className="space-y-4"><div className="flex flex-wrap gap-2"><button className={control} onClick={()=>{importEpoch.current++;setProposal(undefined);setImportError('');setCreating(true)}} disabled={creating}>New private project</button><button className={control} onClick={reload}>Reload list</button></div>
 {!creating&&<section className="rounded-xl border p-4 space-y-2"><h2 className="font-semibold">Bring a local design proposal</h2><p className="text-sm text-muted-foreground">Select the downloaded proposal JSON from a community explorer. File metadata is unverified. No geometry, registry association or permissions are imported. Nothing uploads until you explicitly create your private project.</p><label className="block">Local proposal JSON<input type="file" accept=".json,application/json" className={control+' block w-full'} onChange={e=>{void loadProposal(e.target.files?.[0]);e.target.value=''}}/></label>{importError&&<p role="alert">{importError}</p>}{proposal&&<><p className="whitespace-pre-wrap break-words text-sm">{proposal.description}</p><div className="flex flex-wrap gap-2"><button className={control} onClick={()=>{importEpoch.current++;setCreating(true)}}>Use proposal in new private project</button><button className={control} onClick={()=>{importEpoch.current++;setProposal(undefined)}}>Discard proposal</button></div></>}</section>}
 {creating&&<ProjectEditor initial={proposal} onSaved={id=>{setCreating(false);setProposal(undefined);setSelected(id)}} onClose={()=>{setCreating(false);setProposal(undefined);reload()}}/>}
 <Status state={state}/>{rows.length>0&&<ul className="space-y-2">{rows.map(p=><li key={p.id}><button className={control+' block w-full break-words'} disabled={creating} onClick={()=>{importEpoch.current++;setProposal(undefined);setImportError('');setSelected(p.id)}}>{p.title}{p.archived_at?' (archived)':''}</button></li>)}</ul>}
 <div className="flex gap-2">{offset>0&&<button className={control} onClick={()=>setOffset(Math.max(0,offset-50))}>Previous page</button>}{rows.length===50&&<button className={control} onClick={()=>setOffset(offset+50)}>Next page</button>}</div>
 <p className="text-sm text-muted-foreground">Only your account's project records are shown. Legacy maps are separate.</p></section>;
}
export function PrivateProjectWorkspace(){
 const {session,loading}=useIdentity();
 if(loading)return <p role="status">Checking your account…</p>;
 if(!session)return <section className="rounded-xl border p-4 space-y-3"><p>Sign in to create and reopen private projects. No wallet or token purchase is required.</p><Link className={control+' inline-block'} to="/account">Sign in</Link></section>;
 return <Workspace key={session.user.id+':'+session.access_token}/>;
}

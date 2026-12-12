import {useEffect,useRef,useState,type FormEvent} from 'react';
import {usePrivateProjectOperation} from '../../hooks/usePrivateProjectOperation';
import type {Task,Log} from '../../lib/playground/private-project-service.mjs';

const control='min-h-11 rounded-lg border px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50';
type Attempt={id:string;title:string;body:string};
// Creation and append are replay-safe in B-10 only for the same UUID and identical payload.
// Never auto-retry, never generate a second ID for an uncertain write, never persist private text locally.
function Composer({kind,projectId,onSaved}:{kind:'task'|'journal';projectId:string;onSaved:()=>void}){
 const task=kind==='task';
 const {state,run}=usePrivateProjectOperation<Task|Log>();
 const [title,setTitle]=useState(''),[body,setBody]=useState(''),[attempt,setAttempt]=useState<Attempt|null>(null);
 const pending=useRef<Attempt|null>(null),inFlight=useRef(false),reported=useRef<string|null>(null);
 const send=async(value:Attempt)=>{
  if(inFlight.current)return;
  inFlight.current=true;
  try{
   await run(async s=>task
    ?await s.saveTask({projectId,id:value.id,expected:-1,title:value.title,description:value.body,archive:false})
    :await s.appendLog({projectId,id:value.id,body:value.body}));
  }finally{inFlight.current=false}
 };
 const submit=(e:FormEvent)=>{
  e.preventDefault();
  if(pending.current||inFlight.current||(task?!title.trim():!body.trim()))return;
  const value={id:crypto.randomUUID(),title:title.trim(),body};
  pending.current=value;setAttempt(value);void send(value);
 };
 useEffect(()=>{
  if(attempt&&state.kind==='success'&&reported.current!==attempt.id){
   reported.current=attempt.id;onSaved();
  }
 },[attempt,state.kind,onSaved]);
 const reset=()=>{
  if(state.kind!=='success'||inFlight.current)return;
  pending.current=null;setAttempt(null);setTitle('');setBody('');
 };
 return <section aria-label={task?'Create a private task':'Write a private journal entry'} className="space-y-3 rounded-xl border p-4">
  <h3 className="font-semibold">{task?'Add a task':'Add a journal entry'}</h3>
  <form onSubmit={submit} className="space-y-2">
   {task&&<label className="block">Task title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} disabled={!!attempt} className={control+' block w-full'}/></label>}
   <label className="block">{task?'Task description':'Journal entry'}<textarea required={!task} maxLength={4000} value={body} onChange={e=>setBody(e.target.value)} disabled={!!attempt} className={control+' block w-full'}/></label>
   <button type="submit" disabled={!!attempt||(task?!title.trim():!body.trim())} className={control+' bg-primary text-primary-foreground'}>{task?'Save task':'Save journal entry'}</button>
  </form>
  {attempt&&state.kind==='loading'&&<p role="status">Saving to your private account…</p>}
  {attempt&&state.kind==='success'&&<><p role="status">{task?'Task saved to your private account.':'Journal entry saved to your private account.'}</p><button type="button" className={control} onClick={reset}>{task?'Add another task':'Add another journal entry'}</button></>}
  {attempt&&(state.kind==='recovery'||state.kind==='conflict'||state.kind==='permission-denied')&&<><p role="alert">{state.reason}</p><p className="text-sm">The response may have been interrupted. Do not create a replacement until you reload the saved records and check the result.</p>{state.kind==='recovery'&&<button type="button" className={control} onClick={()=>{if(pending.current)void send(pending.current)}}>{task?'Retry same task request':'Retry same journal request'}</button>}</>}
  <p className="text-xs text-muted-foreground">Only your account can access this record. These entries do not publish evidence or award XP.</p>
 </section>;
}
export function PrivateProjectCreation({projectId,onTasksSaved,onLogsSaved}:{projectId:string;onTasksSaved:()=>void;onLogsSaved:()=>void}){
 return <div className="grid gap-3 md:grid-cols-2"><Composer key={projectId+':task'} kind="task" projectId={projectId} onSaved={onTasksSaved}/><Composer key={projectId+':journal'} kind="journal" projectId={projectId} onSaved={onLogsSaved}/></div>;
}

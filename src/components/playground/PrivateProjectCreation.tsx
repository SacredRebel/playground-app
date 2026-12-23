import {useEffect,useRef,useState,type FormEvent} from 'react';
import {usePrivateProjectOperation} from '../../hooks/usePrivateProjectOperation';
import type {Task,Log} from '../../lib/playground/private-project-service.mjs';
import {draftProjectTasks,type TaskSuggestion} from '../../lib/playground/project-planning';

const control='min-h-11 rounded-lg border px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50';
type Attempt={id:string;title:string;body:string};
// Creation and append are replay-safe in B-10 only for the same UUID and identical payload.
// Never auto-retry, never generate a second ID for an uncertain write, never persist private text locally.
function Composer({kind,quiet,projectId,onSaved}:{kind:'task'|'journal';quiet?:boolean;projectId:string;onSaved:()=>void}){
 const task=kind==='task';
 const {state,run}=usePrivateProjectOperation<Task|Log>();
 const [title,setTitle]=useState(''),[body,setBody]=useState(''),[attempt,setAttempt]=useState<Attempt|null>(null);
 const pending=useRef<Attempt|null>(null),inFlight=useRef(false),reported=useRef<string|null>(null);
 const [goal,setGoal]=useState(''),[suggestions,setSuggestions]=useState<TaskSuggestion[]>([]);
 const pick=(s:TaskSuggestion)=>{if(!pending.current){setTitle(s.title);setBody(s.description)}};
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
  {task&&<div className="space-y-2 rounded-lg border p-3">
   <h4 className="font-medium">Plan with the built-in guide</h4>
   <p className="text-xs text-muted-foreground">A local planning template, not a connected AI model. Describe your goal or enter one task per line. Review each suggestion before saving; nothing is sent while drafting.</p>
   <label className="block">Describe your project goal<textarea maxLength={2000} value={goal} disabled={!!attempt} onChange={e=>{setGoal(e.target.value);setSuggestions([])}} className={control+' block w-full'}/></label>
   <button type="button" disabled={!!attempt||!goal.trim()} className={control} onClick={()=>setSuggestions(draftProjectTasks(goal))}>Draft task suggestions</button>
   {suggestions.length>0&&<ul className="space-y-2">{suggestions.map((s,i)=><li key={i} className="space-y-1 rounded border p-2"><p className="font-medium break-words">{s.title}</p><p className="text-xs whitespace-pre-wrap break-words">{s.description}</p><button type="button" disabled={!!attempt} className={control} onClick={()=>pick(s)}>Use suggestion {i+1}</button></li>)}</ul>}
  </div>}
  <form onSubmit={submit} className="space-y-2">
   {task&&<label className="block">Task title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} disabled={!!attempt} className={control+' block w-full'}/></label>}
   <label className="block">{task?'Task description':'Journal entry'}<textarea required={!task} maxLength={4000} value={body} onChange={e=>setBody(e.target.value)} disabled={!!attempt} className={control+' block w-full'}/></label>
   <button type="submit" disabled={!!attempt||(task?!title.trim():!body.trim())} className={control+(task&&!quiet?' bg-primary text-primary-foreground':'')}>{task?'Save task':'Save journal entry'}</button>
  </form>
  {attempt&&state.kind==='loading'&&<p role="status">Saving to your private account…</p>}
  {attempt&&state.kind==='success'&&<><p role="status">{task?'Task saved to your private account.':'Journal entry saved to your private account.'}</p><button type="button" className={control} onClick={reset}>{task?'Add another task':'Add another journal entry'}</button></>}
  {attempt&&(state.kind==='recovery'||state.kind==='conflict'||state.kind==='permission-denied')&&<><p role="alert">{state.reason}</p><p className="text-sm">The response may have been interrupted. Do not create a replacement until you reload the saved records and check the result.</p>{state.kind==='recovery'&&<button type="button" className={control} onClick={()=>{if(pending.current)void send(pending.current)}}>{task?'Retry same task request':'Retry same journal request'}</button>}</>}
  <p className="text-xs text-muted-foreground">Only your account can access this record. These entries do not publish evidence or award XP.</p>
 </section>;
}
// `quiet`: another form on the page holds the one gold button.
export function PrivateProjectCreation({projectId,quiet,onTasksSaved,onLogsSaved}:{projectId:string;quiet?:boolean;onTasksSaved:()=>void;onLogsSaved:()=>void}){
 return <div className="grid gap-3 md:grid-cols-2"><Composer key={projectId+':task'} kind="task" quiet={quiet} projectId={projectId} onSaved={onTasksSaved}/><Composer key={projectId+':journal'} kind="journal" projectId={projectId} onSaved={onLogsSaved}/></div>;
}

export function PrivateTaskRow({task,editable,onSaved}:{task:Task;editable:boolean;onSaved:()=>void}){
 const [editing,setEditing]=useState(false),[title,setTitle]=useState(task.title),[body,setBody]=useState(task.description),[archive,setArchive]=useState(Boolean(task.archived_at)),[attempt,setAttempt]=useState(false);
 const lock=useRef(false);
 const {state,run}=usePrivateProjectOperation<Task>();
 const save=async(e:FormEvent)=>{
  e.preventDefault();if(lock.current||attempt||!title.trim()||!editable)return;
  lock.current=true;setAttempt(true);
  try{await run(s=>s.saveTask({projectId:task.project_id,id:task.id,expected:task.revision,title:title.trim(),description:body,archive}))}finally{lock.current=false}
 };
 useEffect(()=>{if(attempt&&state.kind==='success')onSaved()},[attempt,state.kind,onSaved]);
 return <div className="space-y-2">
  <p className="font-medium break-words">{task.title}</p><p className="whitespace-pre-wrap break-words">{task.description}</p><p className="text-xs text-muted-foreground">{task.archived_at?'Archived':'Active'} · Task revision {task.revision}</p>
  {editable&&!editing&&<button type="button" className={control} onClick={()=>setEditing(true)}>Edit task</button>}
  {editing&&<form className="space-y-2" onSubmit={save}>
   <label className="block">Edit task title<input required maxLength={160} value={title} disabled={attempt} onChange={e=>setTitle(e.target.value)} className={control+' block w-full'}/></label>
   <label className="block">Edit task description<textarea maxLength={4000} value={body} disabled={attempt} onChange={e=>setBody(e.target.value)} className={control+' block w-full'}/></label>
   <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={archive} disabled={attempt} onChange={e=>setArchive(e.target.checked)}/>Archive task</label>
   <button type="submit" disabled={attempt||!title.trim()} className={control}>Save task changes</button>
   {!attempt&&<button type="button" className={control} onClick={()=>{setEditing(false);setTitle(task.title);setBody(task.description);setArchive(Boolean(task.archived_at))}}>Cancel task edit</button>}
  </form>}
  {attempt&&state.kind==='loading'&&<p role="status">Saving task changes…</p>}
  {attempt&&(state.kind==='recovery'||state.kind==='conflict'||state.kind==='permission-denied')&&<><p role="alert">{state.reason}</p><button type="button" className={control} onClick={onSaved}>Reload tasks before retrying</button></>}
 </div>;
}

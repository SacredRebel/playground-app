import {useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {runtimeConfig} from '../lib/flags';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Textarea} from './ui/textarea';
import {personalPracticeTables as tables} from '../../docs/schemas/personal-practice.v1';
import {accountPracticeAvailable,blankPractice,cleanCheckin,cleanGoal,localPracticeDate,parseDevicePractice,practiceKey,validPracticeDate,type Goal,type Checkin,type DevicePractice} from '../lib/playground/personal-practice';

export function PersonalPractice(){
 const {session,loading}=useIdentity();
 if(loading)return <section id="practice" className="rounded-2xl border bg-card p-5" aria-label="Personal practice"><p role="status">Checking your account…</p></section>;
 const uid=session?.user.id;
 return <PracticeEditor key={uid??'guest'} uid={uid}/>;
}
function readDevice(scope:string){
 try{return parseDevicePractice(localStorage.getItem(practiceKey(scope)))}catch{return blankPractice()}
}
function newCheckin(date:string):Checkin{return {practice_date:date,completed:false,minutes:0,reflection:''}}
function PracticeEditor({uid}:{uid?:string}){
 const scope=uid??'guest';
 const [device,setDevice]=useState(()=>readDevice(scope));
 const [goals,setGoals]=useState<Goal[]>(()=>device.goals);
 const [goal,setGoal]=useState<Goal>(()=>({goal_id:'',title:'',status:'active'}));
 const [checkin,setCheckin]=useState<Checkin>(()=>device.checkins[localPracticeDate()]??newCheckin(localPracticeDate()));
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const canSync=Boolean(uid&&backend&&accountPracticeAvailable(runtimeConfig.backend?.url,runtimeConfig.mode,import.meta.env.VITE_ENABLE_PERSONAL_PRACTICE_SYNC==='true'));
 function persist(next:DevicePractice){
  try{localStorage.setItem(practiceKey(scope),JSON.stringify(next));setDevice(next);setNotice('Personal practice saved on this device. Nothing was uploaded.')}catch{setNotice('Device storage unavailable. Nothing was saved.')}
 }
 function preparedGoal(){
  const next=cleanGoal({...goal,goal_id:goal.goal_id||crypto.randomUUID()});
  if(!next){setNotice('Enter a goal of 1–120 characters.');return null}
  return next;
 }
 function showGoal(next:Goal){setGoal(next);setGoals(old=>[...old.filter(g=>g.goal_id!==next.goal_id),next])}
 function saveGoalDevice(){
  const next=preparedGoal();if(!next)return;showGoal(next);
  persist({...device,goals:[...device.goals.filter(g=>g.goal_id!==next.goal_id),next]});
 }
 function saveCheckinDevice(){
  const next=cleanCheckin(checkin);if(!next){setNotice('Use a valid local date, 0–1440 whole minutes and up to 1000 reflection characters.');return}
  persist({...device,checkins:{...device.checkins,[next.practice_date]:next}});
 }
 async function accountAction(action:(id:string)=>Promise<void>){
  if(!canSync||!backend||!uid)return;
  setBusy(true);setNotice('');
  try{
   const {data,error}=await backend.auth.getSession();if(error||data.session?.user.id!==uid)throw Error('Session changed');
   await action(uid);
  }catch{setNotice('Account operation not confirmed. Your device copy has not been changed.')}finally{setBusy(false)}
 }
 async function uploadGoal(){
  const next=preparedGoal();if(!next)return;
  await accountAction(async id=>{
   const {data,error}=await backend!.from(tables.goals).upsert({user_id:id,...next},{onConflict:tables.goalConflict}).select('goal_id,title,status').single();
   const saved=cleanGoal(data);if(error||!saved||saved.goal_id!==next.goal_id||saved.title!==next.title||saved.status!==next.status)throw Error('Save not confirmed');
   showGoal(saved);setNotice('Goal saved to your private account.');
  });
 }
 async function uploadCheckin(){
  const next=cleanCheckin(checkin);if(!next){setNotice('Use a valid date, minutes and reflection.');return}
  await accountAction(async id=>{
   const {data,error}=await backend!.from(tables.checkins).upsert({user_id:id,...next},{onConflict:tables.checkinConflict}).select('practice_date,completed,minutes,reflection').single();
   const saved=cleanCheckin(data);if(error||!saved||saved.practice_date!==next.practice_date||saved.completed!==next.completed||saved.minutes!==next.minutes||saved.reflection!==next.reflection)throw Error('Save not confirmed');
   setNotice('Daily practice saved to your private account.');
  });
 }
 async function loadAccount(){
  const date=checkin.practice_date;if(!validPracticeDate(date)){setNotice('Choose a valid date first.');return}
  await accountAction(async id=>{
   const [g,c]=await Promise.all([backend!.from(tables.goals).select('goal_id,title,status').eq('user_id',id).order('title'),backend!.from(tables.checkins).select('practice_date,completed,minutes,reflection').eq('user_id',id).eq('practice_date',date).maybeSingle()]);
   if(g.error||c.error||!g.data)throw Error('Load failed');
   const list=g.data.map(cleanGoal);if(list.some(x=>!x))throw Error('Invalid goals');
   const daily=c.data?cleanCheckin(c.data):newCheckin(date);if(!daily)throw Error('Invalid check-in');
   setGoals(list as Goal[]);setGoal({goal_id:'',title:'',status:'active'});setCheckin(daily);setNotice('Account practice loaded. Device-saved records were not overwritten.');
  });
 }
 function clearDevice(){
  try{localStorage.removeItem(practiceKey(scope));setDevice(blankPractice());setGoals([]);setGoal({goal_id:'',title:'',status:'active'});setCheckin(newCheckin(localPracticeDate()));setNotice('Device practice cleared. Account records were not changed.')}catch{setNotice('Could not clear device practice.')}
 }
 return <section id="practice" aria-labelledby="practice-heading" className="scroll-mt-24 rounded-2xl border bg-card p-5 space-y-4">
  <p className="text-sm text-primary">Today's practice · Higher Self</p><h2 id="practice-heading" className="text-lg font-semibold">Personal goals and daily practice</h2>
  <p className="text-sm text-muted-foreground">Private self-reports, never verified contributions, XP or rewards. Nothing uploads automatically. Device saves stay in this browser profile; avoid sensitive reflections on shared devices.</p>
  {!canSync&&<p className="text-sm text-muted-foreground">Account practice sync is {uid?'not enabled for this deployment':'available only after sign-in on a supported deployment'}. Device-only practice is available.</p>}
  <fieldset disabled={busy} className="space-y-2 min-w-0"><legend className="font-semibold">Personal goals</legend>
   {goals.length>0&&<ul className="space-y-1">{goals.map(g=><li key={g.goal_id}><button type="button" className="text-left underline break-words" onClick={()=>setGoal(g)}>{g.title} · {g.status}</button></li>)}</ul>}
   <label className="block text-sm">Goal title<Input value={goal.title} onChange={e=>setGoal({...goal,title:e.target.value})} maxLength={120}/></label>
   <label className="block text-sm">Goal status<select className="block w-full rounded-md border bg-background p-2" value={goal.status} onChange={e=>setGoal({...goal,status:e.target.value as Goal['status']})}><option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option></select></label>
   <div className="flex flex-wrap gap-2"><Button type="button" size="sm" onClick={saveGoalDevice}>Save goal on device</Button>{canSync&&<Button type="button" size="sm" variant="outline" onClick={()=>void uploadGoal()}>Save goal to account</Button>}<Button type="button" size="sm" variant="ghost" onClick={()=>setGoal({goal_id:'',title:'',status:'active'})}>New goal</Button></div>
  </fieldset>
  <fieldset disabled={busy} className="space-y-2 min-w-0"><legend className="font-semibold">Daily check-in</legend>
   <label className="block text-sm">Practice date<Input type="date" min="2000-01-01" max="9999-12-31" value={checkin.practice_date} onChange={e=>{const date=e.target.value;setCheckin(device.checkins[date]??newCheckin(date))}}/></label>
   <label className="flex gap-2 text-sm"><input type="checkbox" checked={checkin.completed} onChange={e=>setCheckin({...checkin,completed:e.target.checked})}/>Practice completed</label>
   <label className="block text-sm">Practice minutes<Input type="number" min={0} max={1440} step={1} value={Number.isNaN(checkin.minutes)?'':checkin.minutes} onChange={e=>setCheckin({...checkin,minutes:e.target.valueAsNumber})}/></label>
   <label className="block text-sm">Private reflection (optional)<Textarea maxLength={1000} value={checkin.reflection} onChange={e=>setCheckin({...checkin,reflection:e.target.value})}/></label>
   <div className="flex flex-wrap gap-2"><Button type="button" size="sm" onClick={saveCheckinDevice}>Save check-in on device</Button>{canSync&&<Button type="button" size="sm" variant="outline" onClick={()=>void uploadCheckin()}>Save check-in to account</Button>}</div>
  </fieldset>
  <div className="flex flex-wrap gap-2">{canSync&&<Button type="button" variant="outline" size="sm" disabled={busy} onClick={()=>void loadAccount()}>Load account practice (replace editor)</Button>}<Button type="button" variant="outline" size="sm" disabled={busy} onClick={clearDevice}>Clear device practice</Button></div>
  <p role="status" className="text-sm">{busy?'Working…':notice}</p>
 </section>
}

import {useState} from 'react';
import {Link} from 'react-router-dom';
import {MePage} from '../components/me/MePage';
import {Textarea} from '../components/ui/textarea';
import {runtimeConfig} from '../lib/flags';
import {personalPracticeTables as tables} from '../../docs/schemas/personal-practice.v1';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {Card,Fold} from '../components/kit/Section';
import {PhoneFold} from '../components/kit/PhoneFold';
import {CONTROL,Field} from '../components/kit/Field';
import {useConfirm} from '../components/kit/Confirm';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {paths} from '../lib/playground/higher-self';
import {accountPracticeAvailable,blankPractice,practiceDays,cleanCheckin,cleanGoal,localPracticeDate,parseDevicePractice,practiceKey,validPracticeDate,type Goal,type Checkin,type DevicePractice} from '../lib/playground/practice';
import {LoadingCards} from '../components/kit/Status';

// Me · Higher Self: private goals and a daily check-in (B-06). They never earn XP or rewards.
export default function Practice(){
 const {value}=useHigherSelf();const {session,loading}=useIdentity();const uid=session?.user.id;
 const path=paths.find(p=>p.id===value.path);
 return <MePage emoji="✨" eyebrow="Higher Self" title="Goals and practice" purpose="The inner side of your character. Private to you, and never turned into XP or rewards.">
  <Card className="space-y-2">
   <h2 className="text-xl font-semibold">{value.name||'Your Higher Self'}</h2>
   {path&&<p className="max-w-3xl">{path.label} — <span className="text-muted-foreground">{path.description}</span></p>}
   <div className="flex flex-wrap gap-x-4"><Link className="inline-flex min-h-11 items-center underline" to="/avatar">Change your name, look or path</Link><Link className="inline-flex min-h-11 items-center underline" to="/progress">Evolve — explore all six paths</Link></div>
  </Card>
  {loading?<Card><LoadingCards count={2} label="Loading your account…"/></Card>:<Journal key={uid??'guest'} uid={uid}/>}
 </MePage>
}

function readDevice(scope:string){
 try{return parseDevicePractice(localStorage.getItem(practiceKey(scope)))}catch{return blankPractice()}
}
function newCheckin(date:string):Checkin{return {practice_date:date,completed:false,minutes:0,reflection:''}}
// One large check row: a round tick, a title and a short state line. Press feedback at once; calm with reduced motion.
function CheckRow({done,label,detail,onToggle}:{done:boolean;label:string;detail:string;onToggle():void}){
 return <button type="button" role="checkbox" aria-checked={done} onClick={onToggle} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-2 text-left outline-none transition-[background-color,transform] duration-150 hover:bg-[color-mix(in_srgb,var(--pg-text)_4%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)] active:scale-[.99] motion-reduce:active:scale-100">
  <span aria-hidden className={'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold transition-colors duration-150 '+(done?'border-[var(--pg-accent)] bg-[var(--pg-accent)] text-[var(--pg-on-accent)]':'border-[color-mix(in_srgb,var(--pg-text)_30%,transparent)]')}>{done?'✓':''}</span>
  <span className="min-w-0"><span className={'block break-words font-medium '+(done?'line-through decoration-[color-mix(in_srgb,var(--pg-text)_40%,transparent)]':'')}>{label}</span><span className="block text-xs text-muted-foreground">{detail}</span></span>
 </button>;
}

function Journal({uid}:{uid?:string}){
 const scope=uid??'guest';
 const confirm=useConfirm();
 const [device,setDevice]=useState(()=>readDevice(scope));
 const [goals,setGoals]=useState<Goal[]>(()=>device.goals);
 const [goal,setGoal]=useState<Goal>(()=>({goal_id:'',title:'',status:'active'}));
 const [checkin,setCheckin]=useState<Checkin>(()=>device.checkins[localPracticeDate()]??newCheckin(localPracticeDate()));
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const week=practiceDays(device);const todayDone=week[6].done;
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
 function removeDeviceGoal(){
  if(!goal.goal_id)return;
  const next={...device,goals:device.goals.filter(g=>g.goal_id!==goal.goal_id)};
  try{localStorage.setItem(practiceKey(scope),JSON.stringify(next));setDevice(next);setGoals(old=>old.filter(g=>g.goal_id!==goal.goal_id));setGoal({goal_id:'',title:'',status:'active'});setNotice('Goal removed from this device. Account records were not changed.')}catch{setNotice('Device storage unavailable. Nothing was removed.')}
 }
 async function removeAccountGoal(){
  if(!goal.goal_id)return;
  const goalId=goal.goal_id;
  await accountAction(async id=>{
   const {data,error}=await backend!.from(tables.goals).delete().eq('user_id',id).eq('goal_id',goalId).select('goal_id').single();
   if(error||data?.goal_id!==goalId)throw Error('Delete not confirmed');
   setGoals(old=>old.filter(g=>g.goal_id!==goalId));setGoal({goal_id:'',title:'',status:'active'});setNotice('Goal removed from your private account. Device records were not changed.');
  });
 }
 function clearDevice(){
  try{localStorage.removeItem(practiceKey(scope));setDevice(blankPractice());setGoals([]);setGoal({goal_id:'',title:'',status:'active'});setCheckin(newCheckin(localPracticeDate()));setNotice('Device practice cleared. Account records were not changed.')}catch{setNotice('Could not clear device practice.')}
 }
 return <Card id="practice" aria-labelledby="practice-heading" className="scroll-mt-24 space-y-4">
  <div className="space-y-1">
   <p className="text-sm text-primary">Today's practice · Higher Self</p><h2 id="practice-heading" className="text-lg font-semibold">Personal goals and daily practice</h2>
   <p className="max-w-3xl text-sm text-muted-foreground">Private self-reports, never verified contributions, XP or rewards. Nothing uploads automatically.</p>
  </div>
  {/* Today first: a few large check rows (today's practice and your active goals) and the week at a glance. Each tick saves on this device. */}
  <section aria-labelledby="today-heading" className="space-y-3">
   <h3 id="today-heading" className="font-semibold">Today</h3>
   <ul className="space-y-2">
    <li><CheckRow done={todayDone} label="Today's practice" detail={todayDone?'Done. Saved on this device.':'Tick when you have practised today.'} onToggle={()=>{const date=localPracticeDate();const base=device.checkins[date]??newCheckin(date);const next={...base,completed:!base.completed};persist({...device,checkins:{...device.checkins,[date]:next}});if(checkin.practice_date===date)setCheckin(next)}}/></li>
    {goals.filter(g=>g.status!=='archived').map(g=><li key={g.goal_id}><CheckRow done={g.status==='completed'} label={g.title} detail={g.status==='completed'?'Goal completed':'Goal · active'} onToggle={()=>{const next={...g,status:(g.status==='completed'?'active':'completed') as Goal['status']};showGoal(next);persist({...device,goals:[...device.goals.filter(x=>x.goal_id!==next.goal_id),next]})}}/></li>)}
   </ul>
   <ol aria-label="Practice this week" className="grid grid-cols-7 gap-1 text-center">{week.map(d=><li key={d.date} className="space-y-1"><span aria-hidden className={'mx-auto block h-8 w-8 rounded-full border-2 transition-colors duration-150 '+(d.done?'border-[var(--pg-accent)] bg-[var(--pg-accent)]':'border-[color-mix(in_srgb,var(--pg-text)_18%,transparent)]')}/><span className="block text-xs text-muted-foreground">{d.day}</span><span className="sr-only">{d.date}: {d.done?'practice done':'no practice'}</span></li>)}</ol>
  </section>
  <Fold title="Where your practice is kept" summary="On this device, unless you save it to your account.">
   <p className="max-w-3xl text-sm text-muted-foreground">Device saves stay in this browser profile; avoid sensitive reflections on shared devices.</p>
   {!canSync&&<p className="max-w-3xl text-sm text-muted-foreground">Account practice sync is {uid?'not enabled for this deployment':'available only after sign-in on a supported deployment'}. Device-only practice is available.</p>}
  </Fold>
  <div className="grid gap-3 sm:gap-6 lg:grid-cols-2 lg:items-start">
   <PhoneFold emoji="🎯" title="Personal goals" summary={goals.length?goals.length+' kept':'Write down your first goal.'}><fieldset disabled={busy} className="min-w-0 space-y-3"><legend className="mb-2 font-semibold max-sm:sr-only">Personal goals</legend>
    {goals.length>0&&<ul className="space-y-1">{goals.map(g=><li key={g.goal_id}><button type="button" className="min-h-11 break-words text-left underline" onClick={()=>setGoal(g)}>{g.title} · {g.status}</button></li>)}</ul>}
    <Field id="goal-title" label="Goal title"><Input id="goal-title" className={CONTROL} value={goal.title} onChange={e=>setGoal({...goal,title:e.target.value})} maxLength={120}/></Field>
    <Field id="goal-status" label="Goal status"><select id="goal-status" className={CONTROL} value={goal.status} onChange={e=>setGoal({...goal,status:e.target.value as Goal['status']})}><option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option></select></Field>
    <div className="flex flex-wrap gap-2"><Button type="button" onClick={saveGoalDevice}>Save goal on device</Button>{canSync&&<Button type="button" variant="outline" onClick={()=>void uploadGoal()}>Save goal to account</Button>}<Button type="button" variant="ghost" onClick={()=>setGoal({goal_id:'',title:'',status:'active'})}>New goal</Button>{goal.goal_id&&<><Button type="button" variant="outline" onClick={removeDeviceGoal}>Remove goal from device</Button>{canSync&&<Button type="button" variant="outline" onClick={()=>void removeAccountGoal()}>Remove goal from account</Button>}</>}</div>
   </fieldset></PhoneFold>
   <PhoneFold emoji="📅" title="Daily check-in" summary="A date, your minutes and a private note."><fieldset disabled={busy} className="min-w-0 space-y-3"><legend className="mb-2 font-semibold max-sm:sr-only">Daily check-in</legend>
    <Field id="practice-date" label="Practice date"><Input id="practice-date" className={CONTROL} type="date" min="2000-01-01" max="9999-12-31" value={checkin.practice_date} onChange={e=>{const date=e.target.value;setCheckin(device.checkins[date]??newCheckin(date))}}/></Field>
    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={checkin.completed} onChange={e=>setCheckin({...checkin,completed:e.target.checked})}/>Practice completed</label>
    <Field id="practice-minutes" label="Practice minutes"><Input id="practice-minutes" className={CONTROL} type="number" min={0} max={1440} step={1} value={Number.isNaN(checkin.minutes)?'':checkin.minutes} onChange={e=>setCheckin({...checkin,minutes:e.target.valueAsNumber})}/></Field>
    <Field id="practice-reflection" label="Private reflection (optional)"><Textarea id="practice-reflection" className={CONTROL} maxLength={1000} value={checkin.reflection} onChange={e=>setCheckin({...checkin,reflection:e.target.value})}/></Field>
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={saveCheckinDevice}>Save check-in on device</Button>{canSync&&<Button type="button" variant="outline" onClick={()=>void uploadCheckin()}>Save check-in to account</Button>}</div>
   </fieldset></PhoneFold>
  </div>
  <p role="status" className="text-sm">{busy?'Working…':notice}</p>
  <div className="flex flex-wrap gap-2 border-t pt-4">{canSync&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void loadAccount()}>Load account practice (replace editor)</Button>}<Button type="button" variant="outline" disabled={busy} onClick={async()=>{if(await confirm({title:'Clear all personal practice saved in this browser for this profile? Account records will not change.',confirm:'Clear',danger:true}))clearDevice()}}>Clear device practice</Button></div>
 </Card>
}

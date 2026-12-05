import {useEffect,useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {MePage} from '../components/me/MePage';
import {EmptyState} from '../components/kit/Page';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {paths} from '../lib/playground/higher-self';
import {cleanMinutes,emptyCheckin,localDate,type Checkin,type Goal} from '../lib/playground/practice';

const card='space-y-3 rounded-3xl border bg-card p-4';

// Me · Higher Self: private goals and a daily check-in (B-06). They never earn XP or rewards.
export default function Practice(){
 const {value}=useHigherSelf();const {session,loading}=useIdentity();const uid=session?.user.id;
 const path=paths.find(p=>p.id===value.path);
 return <MePage emoji="✨" eyebrow="Higher Self" title="Goals and practice" purpose="The inner side of your character. Private to you, and never turned into XP or rewards.">
  <section className={card}>
   <h2 className="text-xl font-semibold">{value.name||'Your Higher Self'}</h2>
   {path&&<p>{path.label} — <span className="text-muted-foreground">{path.description}</span></p>}
   <Link className="inline-flex min-h-11 items-center underline" to="/avatar">Change your name, look or path</Link>
  </section>
  {!backend?<EmptyState emoji="🎯" title="Goals are kept in your account">Accounts are not connected in this preview.</EmptyState>
   :!uid?loading?<p role="status" className={card}>Loading your account…</p>:<EmptyState emoji="🎯" title="Sign in to keep goals and practice"><Link className="underline" to="/account">Sign in</Link></EmptyState>
   :<Journal key={uid} uid={uid}/>}
 </MePage>
}

function Journal({uid}:{uid:string}){
 const [goals,setGoals]=useState<Goal[]|null>(null),[today,setToday]=useState<Checkin>(emptyCheckin),[title,setTitle]=useState(''),[failed,setFailed]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const date=localDate();
 useEffect(()=>{let active=true;
  Promise.all([
   backend!.from('personal_goals').select('goal_id,title,status').eq('user_id',uid).order('title'),
   backend!.from('personal_practice_checkins').select('completed,minutes,reflection').eq('user_id',uid).eq('practice_date',date).maybeSingle(),
  ]).then(([g,c])=>{if(!active)return;if(g.error||c.error){setFailed(true);return}setGoals(g.data as Goal[]);setToday((c.data as Checkin|null)??emptyCheckin)});
  return()=>{active=false}},[uid,date]);
 // Every write shows its result only after the account accepts it.
 async function write(request:PromiseLike<{error:{message:string}|null}>,done:()=>void){
  setBusy(true);setNotice('');const {error}=await request;setBusy(false);
  if(error)setNotice(error.message);else done();
 }
 function add(e:FormEvent){
  e.preventDefault();const goal:Goal={goal_id:crypto.randomUUID(),title:title.trim(),status:'active'};
  if(goal.title)void write(backend!.from('personal_goals').insert({user_id:uid,...goal}),()=>{setGoals(g=>[...(g??[]),goal]);setTitle('')});
 }
 const setStatus=(goal:Goal,status:Goal['status'])=>write(backend!.from('personal_goals').update({status}).eq('user_id',uid).eq('goal_id',goal.goal_id),()=>setGoals(g=>g!.map(x=>x.goal_id===goal.goal_id?{...x,status}:x)));
 const remove=(goal:Goal)=>write(backend!.from('personal_goals').delete().eq('user_id',uid).eq('goal_id',goal.goal_id),()=>setGoals(g=>g!.filter(x=>x.goal_id!==goal.goal_id)));
 function save(e:FormEvent){
  e.preventDefault();
  void write(backend!.from('personal_practice_checkins').upsert({user_id:uid,practice_date:date,...today},{onConflict:'user_id,practice_date'}),()=>setNotice('Today is saved.'));
 }
 if(failed)return <EmptyState emoji="🎯" title="Goals are not available right now">Nothing was changed. Try again later.</EmptyState>;
 if(!goals)return <p role="status" className={card}>Loading your goals…</p>;
 return <>
  <section className={card}><h2 className="text-xl font-semibold">🎯 Goals</h2>
   {!goals.length&&<p className="text-muted-foreground">Name one thing you want to grow into.</p>}
   <ul className="space-y-2">{goals.map(g=><li key={g.goal_id} className="flex flex-wrap items-center gap-2 rounded-2xl border p-3">
    <span className={'min-w-0 flex-1 break-words '+(g.status==='active'?'':'text-muted-foreground line-through')}>{g.title}</span>
    <Button type="button" variant="outline" disabled={busy} onClick={()=>void setStatus(g,g.status==='active'?'completed':'active')}>{g.status==='active'?'Done':'Reopen'}</Button>
    <Button type="button" variant="ghost" disabled={busy} aria-label={'Remove goal: '+g.title} onClick={()=>void remove(g)}>Remove</Button>
   </li>)}</ul>
   <form className="flex flex-wrap gap-2" onSubmit={add}><Input aria-label="New goal" className="min-h-11 min-w-0 flex-1" maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="A new goal"/><Button disabled={busy||!title.trim()}>Add goal</Button></form>
  </section>
  <form className={card} onSubmit={save}><h2 className="text-xl font-semibold">🕯️ Today's practice</h2>
   <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={today.completed} onChange={e=>setToday({...today,completed:e.target.checked})}/>I practised today</label>
   <label className="block text-sm">Minutes<Input type="number" className="mt-1 min-h-11" min={0} max={1440} value={today.minutes} onChange={e=>setToday({...today,minutes:cleanMinutes(Number(e.target.value))})}/></label>
   <label className="block text-sm">Reflection (only you can read it)<textarea className="mt-1 block w-full rounded-2xl border bg-background p-3" rows={3} maxLength={1000} value={today.reflection} onChange={e=>setToday({...today,reflection:e.target.value})}/></label>
   <Button disabled={busy}>Save today</Button>
  </form>
  <p role="status" className="text-sm">{notice}</p>
 </>
}

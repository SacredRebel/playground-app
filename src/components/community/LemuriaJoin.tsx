import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {Button} from '../ui/button';
import {backend} from '../../lib/playground/client';
import {useIdentity} from '../../contexts/IdentityContext';
import {membershipOwner,useMyCommunities} from '../../hooks/useCommunityParticipation';
import {LEMURIA_DASHBOARD_PATH,LEMURIA_ID,clearDeviceMembership,writeDeviceMembership} from '../../lib/playground/lemuria-membership';

// The one short onboarding step for joining Lemuria (card and portal). Online membership only.
export function LemuriaJoin({onClose}:{onClose?:()=>void}){
 const {session,loading:identityLoading}=useIdentity();const uid=session?.user.id;const owner=membershipOwner(uid);
 const mine=useMyCommunities();const cache=useQueryClient();
 const member=mine.data.find(m=>m.id===LEMURIA_ID);
 const [agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[problem,setProblem]=useState('');
 useEffect(()=>{if(window.location.hash==='#join')document.getElementById('join')?.scrollIntoView({block:'center'})},[]);
 const refresh=()=>cache.invalidateQueries({queryKey:['my-communities',uid]});
 async function join(){
  if(!owner)return;setBusy(true);setProblem('');
  try{
   if(backend&&uid){const r=await backend.rpc('join_community',{p_node:LEMURIA_ID});if(!r.error){clearDeviceMembership(owner);await refresh();return}writeDeviceMembership(owner,r.error.message);return}
   writeDeviceMembership(owner);
  }catch(e){writeDeviceMembership(owner,e instanceof Error?e.message:'Membership service unreachable')}finally{setBusy(false)}
 }
 async function leave(){
  if(!owner)return;setBusy(true);setProblem('');
  try{if(backend&&uid&&!member?.device){const r=await backend.rpc('leave_community',{p_node:LEMURIA_ID});if(r.error)throw Error(r.error.message);await refresh()}clearDeviceMembership(owner)}
  catch(e){setProblem(e instanceof Error?e.message:'Could not leave right now.')}finally{setBusy(false)}
 }
 return <section id="join" className="space-y-3 rounded-xl border bg-card p-3" aria-labelledby="lemuria-join-title">
  <h3 id="lemuria-join-title" className="font-semibold">{member?'You are a Lemuria member':'Join Lemuria'}</h3>
  <ul className="list-disc space-y-1 pl-5 text-sm">
   <li><span className="font-medium">Online membership.</span> You join the Lemuria community on Playground.</li>
   <li><span className="font-medium">No land access.</span> Membership gives no right to visit, stay on or use any property.</li>
   <li><span className="font-medium">Black Mountain is a proposal.</span> The ranch is on the market and not acquired.</li>
  </ul>
  {member?<>
   <Button asChild className="w-full"><Link onClick={onClose} to={LEMURIA_DASHBOARD_PATH}>Open your Lemuria dashboard</Link></Button>
   <p role="status" className="text-sm">{member.device?'Kept on this device only. The Playground membership service does not open Lemuria yet, so this membership is not on your account.':'Joined · on your Playground account.'} Lemuria's stewards may review memberships later.</p>
   <Button variant="outline" className="w-full" disabled={busy} onClick={()=>void leave()}>Leave Lemuria</Button>
  </>:!owner?(identityLoading?<p role="status" className="text-sm">Checking your account…</p>:<Button asChild variant="outline" className="w-full"><Link onClick={onClose} to="/account?next=join-lemuria">Sign in to join</Link></Button>)
  :<>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/>I understand: online membership only, no land access.</label>
   <Button className="w-full" disabled={!agreed||busy} onClick={()=>void join()}>{busy?'Joining…':'Join Lemuria'}</Button>
   <p className="text-xs text-muted-foreground">Joining is instant. Lemuria's stewards may review memberships later.{!backend?' Preview build: kept on this device only.':''}</p>
  </>}
  {problem&&<p role="alert" className="text-sm text-destructive">{problem}</p>}
  <p className="text-xs text-muted-foreground">This record does not authorize land access. Other communities open only when they are verified and consented.</p>
 </section>
}

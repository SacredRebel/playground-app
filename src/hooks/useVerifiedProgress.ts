import {useEffect,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {parseVerifiedProgress,type VerifiedProgress} from '../lib/playground/evolution';
export type {VerifiedProgress} from '../lib/playground/evolution';

export function useVerifiedProgress(){
 const {session}=useIdentity();
 const [state,setState]=useState<{session:NonNullable<typeof session>;data:VerifiedProgress|null;error:string}|null>(null);
 useEffect(()=>{
  if(!session||!backend)return;
  const client=backend,owner=session;
  let active=true,sequence=0;
  const refresh=async()=>{
   const request=++sequence;
   const current=()=>active&&request===sequence;
   try{
    const before=await client.auth.getSession();
    if(!current())return;
    if(before.error||before.data.session?.access_token!==owner.access_token)throw Error('Session changed');
    const result=await client.rpc('get_progress');
    if(!current())return;
    const after=await client.auth.getSession();
    if(!current())return;
    if(after.error||after.data.session?.access_token!==owner.access_token)throw Error('Session changed');
    const data=result.error?null:parseVerifiedProgress(result.data);
    if(!data)throw Error('Progress unavailable');
    setState({session:owner,data,error:''});
   }catch{
    if(current())setState({session:owner,data:null,error:'Verified progress unavailable. Return to this page or retry after signing in.'});
   }
  };
  const focus=()=>void refresh();
  void refresh();
  window.addEventListener('focus',focus);
  return()=>{active=false;window.removeEventListener('focus',focus)};
 },[session]);
 // Match the exact session, not only the account ID: logout/relogin never reuses an old result.
 const own=state&&session&&state.session===session?state:null;
 return {data:own?.data??null,error:own?.error??'',connected:Boolean(backend),signedIn:Boolean(session)};
}

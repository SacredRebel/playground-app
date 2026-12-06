import {useCallback,useEffect,useRef,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {privateProjectsForSession} from '../lib/playground/private-projects';
import type {OperationState,Result,PrivateProjectService} from '../lib/playground/private-project-service.mjs';

// Reusable state for the owning UI. No old-account data is rendered while a new session loads.
export function usePrivateProjectOperation<T>(){
 const {session,loading}=useIdentity();
 const token=session?.access_token??null;
 const uid=session?.user.id??null;
 const epoch=useRef(0);
 const [value,setValue]=useState<{token:string|null;state:OperationState<T>}>({token:null,state:{kind:'empty'}});
 useEffect(()=>{epoch.current++;setValue({token,state:{kind:'empty'}});return()=>{epoch.current++}},[token]);
 const run=useCallback(async(operation:(service:PrivateProjectService)=>Promise<Result<T>>)=>{
  if(!token||!uid)return;
  const request=++epoch.current;
  setValue({token,state:{kind:'loading'}});
  let result:Result<T>;
  try{result=await operation(privateProjectsForSession({userId:uid,token}))}catch{result={kind:'recovery',reason:'Service unavailable. Reload before retrying.'}}
  if(epoch.current===request)setValue({token,state:result});
 },[token,uid]);
 const state:OperationState<T>=loading?{kind:'loading'}:!token?{kind:'permission-denied',reason:'Sign in first.'}:value.token===token?value.state:{kind:'empty'};
 return {state,run};
}

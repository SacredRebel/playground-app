// Reads the owner-only portable card (B-09) for a world visit. Only after consent, only for the signed-in
// account, and every in-flight read is aborted on account switch, logout or unmount.
import {useEffect,useState} from 'react';
import type {CharacterCard} from '../character/card';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import {CARD_RPC,parsePortableCard} from '../lib/playground/account-character';

const TIMEOUT_MS=4000;
type State={account:string|null;card:CharacterCard|null;done:boolean};

export function usePortableCard(enabled:boolean){
 const {session}=useIdentity();const uid=session?.user.id??null;
 const [state,setState]=useState<State>({account:null,card:null,done:false});
 useEffect(()=>{
  if(!enabled||!backend||!uid){setState({account:uid,card:null,done:true});return}
  setState({account:uid,card:null,done:false});
  let active=true;const controller=new AbortController();
  const timer=window.setTimeout(()=>controller.abort(),TIMEOUT_MS);
  void Promise.resolve(backend.rpc(CARD_RPC).abortSignal(controller.signal)).then(({data,error})=>{
   if(active)setState({account:uid,card:error?null:parsePortableCard(data),done:true});
  },()=>{if(active)setState({account:uid,card:null,done:true})}).finally(()=>window.clearTimeout(timer));
  // Unmount or account change: cancel, and never let the old answer land.
  return()=>{active=false;window.clearTimeout(timer);controller.abort()};
 },[enabled,uid]);
 // A card from another account is never returned, even for one render.
 return state.account===uid?state:{account:uid,card:null,done:false};
}

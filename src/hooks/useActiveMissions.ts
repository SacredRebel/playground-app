import {useEffect,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {adapter} from '../lib/playground/adapter';
import {backend} from '../lib/playground/client';
import type {MissionInstance} from '../../docs/missions/adapter-contract.v1';

const DONE=new Set(['verified','rejected','cancelled','expired']);
type State={uid:string|null;items:MissionInstance[]|null;error:boolean};
// One source of mission truth for the dashboard and phone. Failures are not empty lists.
export function useActiveMissions(){
 const {session}=useIdentity();const uid=session?.user.id??null;
 const [state,setState]=useState<State>({uid:null,items:null,error:false});
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{let on=true;setState({uid,items:null,error:false});if(!uid||!backend)return;adapter.getMyMissions().then(p=>{if(on)setState({uid,items:p.items.filter(i=>!DONE.has(i.state)),error:false})}).catch(()=>{if(on)setState({uid,items:null,error:true})});return()=>{on=false}},[uid,attempt]);
 // Account changes immediately hide the old account's results even before the effect runs.
 const current=state.uid===uid?state:{items:null,error:false};
 return {active:current.items,unavailable:current.error,retry:()=>setAttempt(n=>n+1)};
}

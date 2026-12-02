import {useEffect,useRef,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {backend} from '../lib/playground/client';
import type {Position} from '../lib/playground/higher-self';
import type {Peer} from '../lib/playground/social-world';
export function parsePresence(v:unknown):Peer[]{if(!Array.isArray(v))return [];const now=Date.now();return v.filter(p=>p&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/i.test(p.id)&&typeof p.name==='string'&&p.name.length<=32&&Number.isInteger(p.x)&&Number.isInteger(p.z)&&Math.abs(p.x)<=8&&Math.abs(p.z)<=7).slice(0,24).map(p=>({id:p.id,name:p.name,x:p.x,z:p.z,seen:now}))}
export function useApprovedWorld(position:Position,enabled:boolean){
 const {session}=useIdentity();const uid=session?.user.id;
 const available=Boolean(uid&&backend&&import.meta.env.VITE_SOCIAL_WORLD_BETA==='true');
 const [peers,setPeers]=useState<Peer[]>([]),[connected,setConnected]=useState(false),[status,setStatus]=useState('Solo');const latest=useRef(position);latest.current=position;
 useEffect(()=>{setPeers([]);setConnected(false);setStatus(enabled?'Connecting to approved world…':'Solo');if(!enabled||!available||!backend)return;
 const client=backend;let alive=true,busy=false;const tick=async()=>{if(!alive||busy)return;busy=true;try{const p=latest.current;const r=await client.rpc('world_room_step',{p_room:'lemuria-sanctuary',p_x:p.x,p_z:p.z});if(!alive)return;if(r.error)throw Error();setPeers(parsePresence(r.data));setConnected(true);setStatus('Shared sanctuary · approved members')}catch{if(alive){setPeers([]);setConnected(false);setStatus('Shared sanctuary unavailable — check approved membership')}}finally{busy=false}};
 void tick();const interval=window.setInterval(()=>void tick(),1000);
 return()=>{alive=false;clearInterval(interval);void client.rpc('world_room_leave',{p_room:'lemuria-sanctuary'});};
 },[enabled,available,uid]);
 return {available,connected,peers,status};
}

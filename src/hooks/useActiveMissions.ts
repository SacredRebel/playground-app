import {useEffect,useState} from 'react';
import {useIdentity} from '../contexts/IdentityContext';
import {adapter} from '../lib/playground/adapter';
import {backend} from '../lib/playground/client';
import type {MissionInstance} from '../../docs/missions/adapter-contract.v1';

const DONE=new Set(['verified','rejected','cancelled','expired']);
// The missions a signed-in member is working on; null while loading (or for a guest).
export function useActiveMissions(){
 const {session}=useIdentity();
 const [active,setActive]=useState<MissionInstance[]|null>(null);
 useEffect(()=>{let on=true;setActive(null);if(!session||!backend)return;adapter.getMyMissions().then(p=>{if(on)setActive(p.items.filter(i=>!DONE.has(i.state)))}).catch(()=>{if(on)setActive([])});return()=>{on=false}},[session]);
 return active;
}

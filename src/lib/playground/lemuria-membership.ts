import {useSyncExternalStore} from 'react';
// Lemuria is the one community open to join now (Paul, 2026-12-10): an online membership, no land access.
// Device membership is for backend-free previews only.
export const LEMURIA_ID='lemuria';
// A member's Lemuria dashboard: the Worlds portal inside Playground.
export const LEMURIA_DASHBOARD_PATH='/enter/lemuria';
// Where a community in "My communities" leads: Lemuria to its dashboard, others to their card.
export function communityHome(id:string){return id===LEMURIA_ID?LEMURIA_DASHBOARD_PATH:'/node/'+encodeURIComponent(id)}
const KEY='playground-lemuria-membership-v1:';
const EVENT='playground-lemuria-membership';
type Record={joinedAt:string;serviceNote?:string};

export function readDeviceMembership(owner:string|null|undefined):Record|null{
 if(!owner)return null;
 try{const raw=localStorage.getItem(KEY+owner);if(!raw)return null;const r=JSON.parse(raw) as Record;return typeof r?.joinedAt==='string'?r:null}catch{return null}
}
export function writeDeviceMembership(owner:string,serviceNote?:string){
 try{localStorage.setItem(KEY+owner,JSON.stringify({joinedAt:new Date().toISOString(),...(serviceNote?{serviceNote}:{})}))}catch{/* storage blocked: nothing kept */}
 window.dispatchEvent(new Event(EVENT));
}
export function clearDeviceMembership(owner:string){
 try{localStorage.removeItem(KEY+owner)}catch{/* nothing to clear */}
 window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb:()=>void){window.addEventListener(EVENT,cb);window.addEventListener('storage',cb);return()=>{window.removeEventListener(EVENT,cb);window.removeEventListener('storage',cb)}}
// Raw string snapshot so React sees a stable value between changes.
export function useDeviceMembership(owner:string|null|undefined){
 const raw=useSyncExternalStore(subscribe,()=>{try{return owner?localStorage.getItem(KEY+owner):null}catch{return null}},()=>null);
 return raw?readDeviceMembership(owner):null;
}
// A guest who taps "Sign in to join" comes back to the join step after signing in (the link may open in a new tab).
export const LEMURIA_JOIN_PATH='/node/lemuria#join';
const INTENT='playground-after-sign-in';
const INTENT_TTL=60*60*1000;
export function rememberJoinIntent(){try{localStorage.setItem(INTENT,JSON.stringify({to:'join-lemuria',at:Date.now()}))}catch{/* storage blocked */}}
export function takeJoinIntent(now=Date.now()){
 try{const raw=localStorage.getItem(INTENT);if(!raw)return false;localStorage.removeItem(INTENT);const r=JSON.parse(raw);return r?.to==='join-lemuria'&&now-r.at<INTENT_TTL}catch{return false}
}
// A refused join saves nothing anywhere, and says so.
export function joinProblem(message:string|undefined){
 if(/community unavailable/i.test(message??''))return 'Lemuria membership is not switched on for this service yet. Nothing was saved.';
 if(/active account required|jwt/i.test(message??''))return 'Your sign-in has ended. Sign in again to join.';
 return 'The membership service could not be reached. Nothing was saved; please try again.';
}

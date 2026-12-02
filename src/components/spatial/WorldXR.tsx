import {useEffect,useRef,useState} from 'react';
import type {WebGLRenderer} from 'three';
import {Button} from '../ui/button';
export type WorldXRMode='immersive-vr'|'immersive-ar';
export function WorldXR({renderer,onMode,placement=false}:{renderer:WebGLRenderer|null;onMode:(mode:WorldXRMode|null)=>void;placement?:boolean}){
 const [supported,setSupported]=useState<WorldXRMode[]>([]),[active,setActive]=useState<XRSession|null>(null),[error,setError]=useState(''),[pending,setPending]=useState(false);
 const sessionRef=useRef<XRSession|null>(null),busy=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;const xr=navigator.xr;if(window.isSecureContext&&xr)void Promise.all((['immersive-vr','immersive-ar'] as const).map(async mode=>await xr.isSessionSupported(mode).catch(()=>false)?mode:null)).then(items=>{if(mounted.current)setSupported(items.filter((x):x is WorldXRMode=>x!==null))});return()=>{mounted.current=false;void sessionRef.current?.end().catch(()=>{})}},[]);
 async function enter(mode:WorldXRMode){
  if(!renderer||!navigator.xr||busy.current||sessionRef.current)return;
  busy.current=true;setPending(true);setError('');let session:XRSession|null=null;
  try{
   session=await navigator.xr.requestSession(mode,{requiredFeatures:mode==='immersive-vr'?['local-floor']:placement?['local','hit-test']:['local']});
   if(!mounted.current){await session.end();return}
   sessionRef.current=session;const current=session;
   current.addEventListener('end',()=>{if(sessionRef.current!==current)return;sessionRef.current=null;renderer.xr.enabled=false;if(mounted.current){setActive(null);onMode(null)}},{once:true});
   renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType(mode==='immersive-vr'?'local-floor':'local');
   await renderer.xr.setSession(current);
   if(mounted.current&&sessionRef.current===current){setActive(current);onMode(mode)}
  }catch(e){if(session)void session.end().catch(()=>{});renderer.xr.enabled=false;if(mounted.current)setError(e instanceof Error?e.message:'Immersive session unavailable')}
  finally{busy.current=false;if(mounted.current)setPending(false)}
 }
 return <div className="space-y-2"><div className="flex flex-wrap gap-2">{(['immersive-vr','immersive-ar'] as const).map(mode=><Button key={mode} variant="outline" disabled={!renderer||pending||!!active||!supported.includes(mode)} onClick={()=>void enter(mode)}>{mode==='immersive-vr'?'VR preview':placement?'Place sanctuary in AR':'AR tabletop preview'}</Button>)}{active&&<Button variant="outline" onClick={()=>void active.end().catch(()=>setError('Use device controls to exit.'))}>Exit immersive mode</Button>}</div><p className="text-xs text-muted-foreground">{placement?'Experimental headset and surface placement pilot. Requires compatible secure browser and device permission. No GPS registration.':'Experimental WebXR preview on compatible secure browsers. AR is not GPS-registered. In-headset locomotion and conversation UI are not validated.'} {!supported.length?'Immersive mode unavailable here; use the 3D controls instead.':'Use device controls to exit.'}</p>{error&&<p role="alert" className="text-sm">{error}</p>}</div>
}

import {useEffect,useState} from 'react';
import type {WebGLRenderer} from 'three';
import {Button} from '../ui/button';
export type WorldXRMode='immersive-vr'|'immersive-ar';
export function WorldXR({renderer,onMode}:{renderer:WebGLRenderer|null;onMode:(mode:WorldXRMode|null)=>void}){
 const [supported,setSupported]=useState<WorldXRMode[]>([]),[active,setActive]=useState<XRSession|null>(null),[error,setError]=useState('');
 useEffect(()=>{let live=true;const xr=navigator.xr;if(xr)void Promise.all((['immersive-vr','immersive-ar'] as const).map(async mode=>await xr.isSessionSupported(mode).catch(()=>false)?mode:null)).then(items=>{if(live)setSupported(items.filter((x):x is WorldXRMode=>x!==null))});return()=>{live=false}},[]);
 useEffect(()=>()=>{if(active)void active.end().catch(()=>{})},[active]);
 async function enter(mode:WorldXRMode){if(!renderer||!navigator.xr||active)return;setError('');let session:XRSession|null=null;try{
  session=await navigator.xr.requestSession(mode,{requiredFeatures:[mode==='immersive-vr'?'local-floor':'local']});
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType(mode==='immersive-vr'?'local-floor':'local');
  await renderer.xr.setSession(session);setActive(session);onMode(mode);
  session.addEventListener('end',()=>{setActive(null);onMode(null);renderer.xr.enabled=false},{once:true});
 }catch(e){if(session)void session.end().catch(()=>{});renderer.xr.enabled=false;setError(e instanceof Error?e.message:'Headset session unavailable')}}
 return <div className="space-y-2"><div className="flex flex-wrap gap-2">{(['immersive-vr','immersive-ar'] as const).map(mode=><Button key={mode} variant="outline" disabled={!renderer||!!active||!supported.includes(mode)} onClick={()=>void enter(mode)}>{mode==='immersive-vr'?'VR preview':'AR tabletop preview'}</Button>)}{active&&<Button variant="outline" onClick={()=>void active.end()}>Exit immersive mode</Button>}</div><p className="text-xs text-muted-foreground">Experimental WebXR preview on compatible secure browsers. AR is not GPS-registered. Use device controls to exit. In-headset locomotion and conversation UI are not validated.</p>{error&&<p role="alert" className="text-sm">{error}</p>}</div>
}

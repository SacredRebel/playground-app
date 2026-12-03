import {useMemo} from 'react';
import {detectPlatform,planSpatialAccess,recommended,sceneViewerUrl} from '../../lib/playground/xr-fallback';
import type {WorldXRMode} from './WorldXR';

function hasWebGL(){try{const c=document.createElement('canvas');return Boolean(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}}
function hasQuickLook(){try{return document.createElement('a').relList.supports('ar')}catch{return false}}

/** Device-aware summary of every way to experience this world, with the reason any route is unavailable. */
export function SpatialAccessPanel({worldId,title,supported,checked}:{worldId:string;title:string;supported:WorldXRMode[];checked:boolean}){
 const env=useMemo(()=>typeof window==='undefined'?null:{secure:window.isSecureContext,webgl:hasWebGL(),quickLook:hasQuickLook(),platform:detectPlatform(navigator.userAgent,navigator.maxTouchPoints,navigator.platform)},[]);
 if(!env)return null;
 const options=planSpatialAccess({...env,vr:supported.includes('immersive-vr'),ar:supported.includes('immersive-ar')});const best=recommended(options);
 const miniature='/worlds/ar-miniatures/'+worldId+'.glb';
 const scene=sceneViewerUrl(window.location.origin,miniature,title,window.location.pathname+window.location.search);
 return <section className="rounded-xl border p-3 space-y-2" aria-labelledby={'access-'+worldId}>
  <h3 id={'access-'+worldId} className="font-semibold">Ways to explore {title} on this device</h3>
  <p role="status" className="text-sm">{checked?<>Recommended here: <strong>{best.label}</strong>.</>:'Checking immersive support…'}</p>
  <ul className="space-y-1 text-sm">{options.map(o=><li key={o.id} className="flex flex-wrap items-baseline gap-x-2">
   <span className={'rounded px-1.5 text-xs font-semibold '+(o.available?'bg-emerald-100 text-emerald-900':'bg-muted text-muted-foreground')}>{o.available?'Available':'Not available'}</span>
   <span className="font-medium">{o.label}</span><span className="text-muted-foreground">{o.detail}</span>
   {o.id==='scene-viewer'&&o.available&&scene&&<a className="underline" href={scene}>Open in Scene Viewer</a>}
  </li>)}</ul>
  <p className="text-xs text-muted-foreground"><a className="underline" href={miniature} download={worldId+'-ar-miniature.glb'}>Download the tabletop AR miniature (GLB)</a> · static concept scenery, not geographic. Keyboard: WASD or arrows to walk, E to interact; all actions also have buttons.</p>
 </section>;
}

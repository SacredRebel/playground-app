import {VillageStewardship, plantingStage, useVillageStewardship, villageTasks} from './VillageStewardship';
import {VillageMovementButton} from './VillageMovementButton';
import {VillageGuide} from './VillageGuide';
import {Component,Suspense,useEffect,useRef,useState,type ReactNode} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {OrbitControls,useGLTF} from '@react-three/drei';
import {Mesh,MeshStandardMaterial,Vector3,type Group,type WebGLRenderer,type Texture} from 'three';
import {WorldXR,type WorldXRMode} from './WorldXR';
import {SanctuaryXRStage} from './SanctuaryXRStage';
import {SanctuaryQuickLook} from './SanctuaryQuickLook';
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {useSanctuaryManifest} from '../../hooks/useSanctuaryManifest';
import {Button} from '../ui/button';
import {Character} from './Character';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {EvolutionPanel} from './EvolutionPanel';
import {makeTabletopGlb} from '../../lib/playground/sanctuary-tabletop';
import {walk,nearbyPortal,sanctuaryRoot,type Point,type SanctuaryManifest} from '../../lib/playground/sanctuary';
class SceneBoundary extends Component<{children:ReactNode;onRetry:()=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<div className="space-y-3 p-6"><p role="alert">The 3D Sanctuary did not load. The village guide and mission links are still available.</p><Button variant="outline" onClick={this.props.onRetry}>Retry 3D Sanctuary</Button></div>:this.props.children}
}
function Landscape({onScene}:{onScene:(scene:Group|null)=>void}){const {scene}=useGLTF(sanctuaryRoot+'sanctuary.glb');useEffect(()=>{onScene(scene);return()=>onScene(null)},[scene,onScene]);const ripples=useRef<Texture[]>([]);const reduced=useRef(false);useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>{reduced.current=media.matches};change();media.addEventListener('change',change);const maps=new Set<Texture>();scene.traverse(o=>{if(o instanceof Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof MeshStandardMaterial&&/water/i.test(mat.name)&&mat.normalMap)maps.add(mat.normalMap)});ripples.current=[...maps];return()=>{media.removeEventListener('change',change);maps.forEach(m=>m.offset.set(0,0));ripples.current=[]}},[scene]);useFrame(({clock})=>{for(const t of ripples.current)t.offset.set(reduced.current?0:(clock.elapsedTime*.025)%1,reduced.current?0:(clock.elapsedTime*.013)%1)});return <primitive object={scene} dispose={null}/>}
function Follow({p}:{p:Point}){const first=useRef(true);const desired=useRef(new Vector3());const target=useRef(new Vector3());useFrame(({camera},dt)=>{desired.current.set(p.x+3.2,8,p.z+5.2);target.current.set(p.x,1.3,p.z-2);if(first.current){camera.position.copy(desired.current);first.current=false}else camera.position.lerp(desired.current,Math.min(1,dt*5));camera.lookAt(target.current)});return null}
const directions:Record<string,[number,number]>={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
function Journey({m}:{m:SanctuaryManifest}){
 const [sceneAttempt,setSceneAttempt]=useState(0);
 function retryScene(){
  useGLTF.clear(sanctuaryRoot+'sanctuary.glb');
  setRenderer(null);
  setSceneAttempt(previous=>previous+1);
 }
 const [landscapeScene,setLandscapeScene]=useState<Group|null>(null);const [preparingQuickLook,setPreparingQuickLook]=useState(false);
 const {value}=useHigherSelf();const {data:progress}=useVerifiedProgress();const [p,setP]=useState(m.spawn);const [visited,setVisited]=useState<string[]>([]);const [overview,setOverview]=useState(true);const [renderer,setRenderer]=useState<WebGLRenderer|null>(null);const [xr,setXR]=useState<WorldXRMode|null>(null);
 const [smooth,setSmooth]=useState(false),[arScale,setARScale]=useState(.01),[yaw,setYaw]=useState(0);const [overlay,setOverlay]=useState<HTMLDivElement|null>(null);
 const [params]=useSearchParams();
 const district=params.get('district');
 const {hash,pathname}=useLocation();
 const navigate=useNavigate();
 const {completed, advance, storageAvailable}=useVillageStewardship();
 const districts=m.districts??[];
 const destination=districts.find(district=>district.id===villageTasks[completed]?.district);
 const pinned=districts.find(area=>area.id===district);
 function pinDistrict(id:string){
  const next=new URLSearchParams(params);
  next.set('district',id);
  navigate({pathname,search:next.toString(),hash},{replace:true,preventScrollReset:true});
 }
 const orchard=districts.find(district=>district.id==='orchard');
 const near=nearbyPortal(m,p);const found=m.portals.every(portal=>visited.includes(portal.id));const [exportStatus,setExportStatus]=useState(''),[exporting,setExporting]=useState(false);
 useEffect(()=>{
  const id=hash.slice(1);
  if(id==='sanctuary-xr'||id==='village-guide')document.getElementById(id)?.scrollIntoView();
 },[hash]);
 useEffect(()=>{if(near)setVisited(v=>v.includes(near.id)?v:[...v,near.id])},[near]);
 async function exportTabletop(){setExporting(true);try{const res=await fetch(sanctuaryRoot+'sanctuary.glb');if(!res.ok)throw Error();const bytes=makeTabletopGlb(await res.arrayBuffer(),arScale);const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));const a=document.createElement('a');a.href=url;a.download='lemurian-sanctuary-tabletop.glb';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),2000);setExportStatus('Tabletop GLB exported at selected scale.')}catch{setExportStatus('Tabletop export failed. Use the original GLB instead.')}finally{setExporting(false)}}
 useEffect(()=>{if(xr)return;const keys=new Set<string>();let last=0,frame=0;const down=(e:KeyboardEvent)=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(directions[k]){e.preventDefault();setOverview(false);keys.add(k)}};const up=(e:KeyboardEvent)=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key);const clear=()=>keys.clear();const loop=(t:number)=>{if(t-last>=50){last=t;let dx=0,dz=0;for(const k of keys){const d=directions[k];dx+=d[0];dz+=d[1]}const l=Math.hypot(dx,dz);if(l)setP(v=>walk(m,v,dx/l*.18,dz/l*.18))}frame=requestAnimationFrame(loop)};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);frame=requestAnimationFrame(loop);return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}},[m,xr]);
 const step=(dx:number,dz:number)=>{if(!xr){setOverview(false);setP(v=>walk(m,v,dx*.8,dz*.8))}};
 return <div className="mx-auto max-w-6xl space-y-4">
 <p className="text-xs uppercase tracking-widest text-muted-foreground">Lemuria Life · World 01 · concept preview</p><h1 className="text-3xl font-bold">Lemurian Sanctuary</h1><p>Follow the lanes from the Sanctuary to the homes, market, workshops and community orchard. Fictional village concept.</p>
 <div className="h-[min(65vh,620px)] min-h-[280px] overflow-hidden rounded-2xl border bg-[#b5c9c2]"><SceneBoundary key={sceneAttempt} onRetry={retryScene}><Canvas frameloop={preparingQuickLook?'never':'always'} dpr={[1,1.5]} camera={{position:[35,43,53],fov:52,near:.2,far:180}} gl={{antialias:true,alpha:true}} onCreated={({gl})=>setRenderer(gl)}>{xr!=='immersive-ar'&&<><color attach="background" args={['#c4d4d0']}/><fog attach="fog" args={['#c4d4d0',50,125]}/></>}<hemisphereLight args={[m.lighting.hemisphere.sky,m.lighting.hemisphere.ground,m.lighting.hemisphere.intensity]}/><directionalLight position={m.lighting.sun.position} intensity={m.lighting.sun.intensity}/><Suspense fallback={null}>{xr?<SanctuaryXRStage mode={xr} manifest={m} onTeleport={setP} smooth={smooth} arScale={arScale} yaw={yaw} ruler><Landscape onScene={setLandscapeScene}/></SanctuaryXRStage>:<><Landscape onScene={setLandscapeScene}/>
 {m.portals.map(a=><group key={a.id} position={[a.x,.12,a.z]}><mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.65,.82,32]}/><meshBasicMaterial color="#d4ae66" toneMapped={false}/></mesh><mesh position={[0,.6,0]}><sphereGeometry args={[.11,10,8]}/><meshBasicMaterial color="#b2f0d0"/></mesh></group>)}
 {destination&&<group position={[destination.x,.09,destination.z]}>
  <mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.78,1,32]}/><meshBasicMaterial color="#3deaa0" toneMapped={false}/></mesh>
  <mesh position={[0,1.45,0]}><octahedronGeometry args={[.24]}/><meshBasicMaterial color="#3deaa0" toneMapped={false}/></mesh>
 </group>}
 {pinned&&<group position={[pinned.x,.11,pinned.z]}>
  <mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.07,1.23,32]}/><meshBasicMaterial color="#ffc96a" toneMapped={false}/></mesh>
  <mesh position={[0,2.1,0]}><octahedronGeometry args={[.21]}/><meshBasicMaterial color="#ffc96a" toneMapped={false}/></mesh>
 </group>}
 {orchard&&completed>=plantingStage&&<group position={[orchard.x,.1,orchard.z]} scale={completed===villageTasks.length?1.35:1}>
  <mesh position={[0,.26,0]}><cylinderGeometry args={[.035,.05,.52,8]}/><meshStandardMaterial color="#604932"/></mesh>
  <mesh position={[0,.57,0]}><icosahedronGeometry args={[.28,1]}/><meshStandardMaterial color="#40884a"/></mesh>
 </group>}
 <group position={[m.spawn.x,.07,m.spawn.z]}><Character appearance={value} position={{x:p.x-m.spawn.x,z:p.z-m.spawn.z}} animated explorer={found} evolution={progress?.verifiedXp??0}/></group>
 {overview?<OrbitControls target={[0,0,0]} minDistance={22} maxDistance={95} maxPolarAngle={Math.PI*.46}/>:<Follow p={p}/>}</>}</Suspense></Canvas></SceneBoundary></div>
 <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{value.name||'Your explorer'}</p><p className="text-sm text-muted-foreground">{xr?"Use the controls in your XR session.":"WASD / arrow keys or press and hold a direction."}</p><p className="text-sm">Portals discovered: {visited.length} / {m.portals.length}</p></div><div className="grid grid-cols-3 gap-1"><span/><VillageMovementButton disabled={!!xr} direction="north" symbol="↑" onStep={()=>step(0,-1)}/><span/><VillageMovementButton disabled={!!xr} direction="west" symbol="←" onStep={()=>step(-1,0)}/><VillageMovementButton disabled={!!xr} direction="south" symbol="↓" onStep={()=>step(0,1)}/><VillageMovementButton disabled={!!xr} direction="east" symbol="→" onStep={()=>step(1,0)}/></div><div className="flex gap-2"><Button disabled={!!xr} variant="outline" onClick={()=>setOverview(v=>!v)}>{overview?'Follow explorer':'Orbit view'}</Button><Button disabled={!!xr} variant="outline" onClick={()=>{setP(m.spawn)}}>Return to arrival</Button></div></div>
 {!xr&&districts.length>0&&<>
  <VillageStewardship storageAvailable={storageAvailable} completed={completed} advance={advance} destination={destination} position={p}/>
  <VillageGuide selected={pinned?.id} onSelect={pinDistrict} bounds={m.bounds} districts={districts} position={p} objective={destination?.id}/>
 </>}
 <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={smooth} disabled={!!xr} onChange={e=>setSmooth(e.target.checked)}/>Enable slow thumbstick movement (off by default; teleport is the comfort mode)</label><div ref={setOverlay} id="sanctuary-xr" className="xr-overlay-root rounded-xl border p-3 space-y-2 bg-background text-foreground"><label className="block text-sm">AR scale 1:{Math.round(1/arScale)} · model width {(104*arScale).toFixed(2)} m<input className="block w-full" type="range" aria-label="AR model scale" min={.008} max={.035} step={.001} value={arScale} onChange={e=>setARScale(Number(e.target.value))}/></label><label className="block text-sm">AR rotation {yaw}°<input className="block w-full" type="range" min={-180} max={180} step={15} value={yaw} onChange={e=>setYaw(Number(e.target.value))}/></label><p className="text-xs">Gold bar represents one physical meter in tracked space, not a certified measurement. Overlay availability varies.</p><WorldXR renderer={renderer} onMode={setXR} placement overlay={overlay}/><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!!xr||exporting} onClick={()=>void exportTabletop()}>Export tabletop GLB</Button><Button asChild variant="outline"><a href={sanctuaryRoot+'sanctuary.glb'} download>Download full-scale GLB</a></Button><Button asChild variant="outline"><Link to="/world-builder">Edit modular assets</Link></Button></div><p role="status" className="text-xs">{exportStatus}</p></div>
 {!xr&&<SanctuaryQuickLook source={landscapeScene} onPreparingChange={setPreparingQuickLook}/>}<p className="text-xs text-muted-foreground">AR: point at a level surface, then tap or select to place or reposition the miniature. VR: point a controller at the ground and select to teleport. Stay seated or within your safe boundary. No camera recording, location request, shared anchor or live multiplayer in this asset pilot.</p>
 <div role="status" className="rounded-xl border p-4">{near?<><h2 className="font-semibold">{near.title}</h2><Link className="underline" to={'/missions?category='+encodeURIComponent(near.category)}>Explore related missions</Link></>:<p>Follow the paths to a gold portal marker.</p>}</div>
 <div className="grid gap-2 sm:grid-cols-2">{m.portals.map(a=><Link key={a.id} className="rounded-xl border p-3 underline" to={'/missions?category='+encodeURIComponent(a.category)}>{a.title} · missions</Link>)}</div><p className="text-sm">Exploration is local practice only; no verified XP, LEMU, or physical access is granted.</p><EvolutionPanel data={progress}/><div className="flex gap-4 flex-wrap"><Link className="underline" to="/higher-self">Customize Higher Self</Link><Link className="underline" to="/world-portal">Return to social World Portal</Link><Link className="underline" to="/worlds">All worlds</Link><Link className="underline" to="/asset-studio">Editable sanctuary kit</Link><Link className="underline" to="/spatial">Original practice world</Link></div></div>
}
export default function SanctuaryJourney(){
 const {manifest,error,retry}=useSanctuaryManifest();
 if(manifest)return <Journey m={manifest}/>;
 return <div className="space-y-3 p-4">
  <p role={error?'alert':'status'}>{error?'Sanctuary unavailable.':'Loading sanctuary…'}</p>
  {error&&<Button variant="outline" onClick={retry}>Retry loading Sanctuary</Button>}
  <Link className="block underline" to="/spatial">Return to practice world</Link>
 </div>;
}

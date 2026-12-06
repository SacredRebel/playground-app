import {WorldCanvasBoundary} from './WorldCanvasBoundary';
import {SanctuaryCourtyard} from './SanctuaryCourtyard';
import {moveInSanctuary} from '../../lib/playground/sanctuary-movement';
import {useIdentity} from '../../contexts/IdentityContext';
import {useWorldGamepad} from '../../hooks/useWorldGamepad';
import {campaignKey,decodeCampaign,readCampaign} from '../../lib/playground/sanctuary-campaign';
import {SanctuaryCampaign} from './SanctuaryCampaign';
import {CooperativePanel,CooperativeModels} from './CooperativeWorld';
import {useCooperativeWorld} from '../../hooks/useCooperativeWorld';
import {GardenPlots} from './GardenPlots';
import {gardenResources,tendPlot,plots,type PlotId} from '../../lib/playground/garden-challenge';
import {ActivityPlayer} from './ActivityPlayer';
import {RegenerationStations} from './RegenerationStations';
import {activities,activityAt,canPlay,startActivity,type PlayState} from '../../lib/playground/world-activities';
import {SanctuaryAssetScene} from './SanctuaryAssetScene';
import {Link} from 'react-router-dom';
import {fieldPath} from '../../lib/playground/concept-journey';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Canvas} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {WebGLRenderer} from 'three';
import {RegionLandscape,JourneyCamera} from './RegionLandscape';
import {useHumanAvatar} from '../../contexts/HumanAvatarContext';
import {Character,ProceduralCharacter} from './Character';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {useSocialWorld} from '../../hooks/useSocialWorld';
import {defaultSelf} from '../../lib/playground/higher-self';
import {Button} from '../ui/button';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from '../ui/dialog';
import {moveInWorld,nearest,type Portal} from '../../lib/playground/global-world';
import {WorldXR,type WorldXRMode} from './WorldXR';
import {ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Compass,Crosshair,MapPin,RotateCcw} from 'lucide-react';
import {WorldSocialPanel} from './WorldSocialPanel';
const steps=[['Move north',0,-1,ArrowUp],['Move west',-1,0,ArrowLeft],['Move south',0,1,ArrowDown],['Move east',1,0,ArrowRight]] as const;
type WorldWalkProps = {portals:Portal[];color:string;onDiscover:(p:Portal)=>void;room?:string;sanctuary?:boolean;immersive?:boolean;portalMode?:boolean;onExit?:()=>void};

export function GlobalWorldWalk(props: WorldWalkProps) {
 const {session,loading}=useIdentity();
 if(props.sanctuary && loading) return <p role="status">Loading sanctuary…</p>;
 const saveKey = props.sanctuary ? campaignKey(session?.user.id ?? 'guest') : undefined;
 return <WorldWalk key={saveKey ?? props.room} saveKey={saveKey} {...props}/>;
}

function WorldWalk({portals,color,onDiscover,room='sandbox',sanctuary=false,immersive=false,portalMode=false,onExit,saveKey}:WorldWalkProps & {saveKey?:string}){
 const [initialCampaign]=useState(()=>saveKey?readCampaign(saveKey):decodeCampaign(null));
 const {value}=useHigherSelf();const {model}=useHumanAvatar();const {data}=useVerifiedProgress();const [position,setPosition]=useState({x:0,z:0}),[active,setActive]=useState(immersive),[follow,setFollow]=useState(immersive);
 const [social,setSocial]=useState(false),[online,setOnline]=useState(false),[selected,setSelected]=useState<string|null>(null),[renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null);
 const [shared,setShared]=useState(false);const world=useSocialWorld(room,position,active&&(shared||social),shared||(!immersive&&online));const coop=useCooperativeWorld(immersive&&shared&&world.connected);const peers=world.peers;const actual=(shared||online)&&world.connected?world.position:position;const close=nearest(actual.x,actual.z,portals);const [activityId,setActivityId]=useState<string|null>(null),[progress,setProgress]=useState<Record<string,PlayState>>(initialCampaign.activities);const [garden,setGarden]=useState(initialCampaign.garden),[tool,setTool]=useState<'seed'|'water'>('seed');const resources=gardenResources(garden);const nearbyPlot=plots.find(p=>canPlay(actual,p));const applyPlotTool=(id:PlotId)=>setGarden(s=>tendPlot(s,id,actual,tool));const currentActivity=activities.find(a=>a.id===activityId);const target=portals.find(p=>p.id===currentActivity?.portalId);const activeActivity=currentActivity&&target&&canPlay(actual,target)?currentActivity:null;
 const [sprint,setSprint]=useState(false);
 const [helpOpen,setHelpOpen]=useState(false);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const movePlayer=(x:number,z:number,running=false)=>setPosition(p=>sanctuary
  ?moveInSanctuary(p,x,z,running?1.65:1)
  :moveInWorld(p,x,z));
 const [saved,setSaved]=useState(true);
 useEffect(()=>{
  if(!saveKey)return;
  try {
   localStorage.setItem(saveKey,JSON.stringify({garden,activities:progress}));
   setSaved(true);
  } catch {
   setSaved(false);
  }
 },[saveKey,garden,progress]);

 const interact=()=>{
  if(sanctuary&&nearbyPlot&&garden[nearbyPlot.id]<2){
   setGarden(s=>tendPlot(s,nearbyPlot.id,actual,s[nearbyPlot.id]===0?'seed':'water'));
   return;
  }
  if(!close)return;
  const activity=sanctuary?activityAt(close.id):undefined;
  if(activity)setActivityId(activity.id);
  else onDiscover(close);
 };
 const interaction=useRef(interact);
 useEffect(()=>{interaction.current=interact});
 useWorldGamepad(active&&!xr&&!activeActivity&&!helpOpen,(x,z)=>{setSprint(false);movePlayer(x,z)},interact);

 useEffect(()=>{
  if(!active||xr||activeActivity||helpOpen)return;
  let lastStep=0;
  function key(e:KeyboardEvent){
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.target instanceof HTMLElement&&e.target.closest(portalMode?'input,select,textarea,[contenteditable]':'input,select,textarea,button,a,[contenteditable]'))return;
   if(e.key.toLowerCase()==='e'){
    e.preventDefault();
    if(!e.repeat)interaction.current();
    return;
   }
   const label=({arrowup:'Move north',w:'Move north',arrowleft:'Move west',a:'Move west',arrowdown:'Move south',s:'Move south',arrowright:'Move east',d:'Move east'} as Record<string,string>)[e.key.toLowerCase()];
   const direction=steps.find(step=>step[0]===label);
   if(!direction)return;
   e.preventDefault();
   const running=sanctuary&&!shared&&!online&&e.shiftKey;
   const now=performance.now();
   if(e.repeat&&now-lastStep<(running?175:245))return;
   lastStep=now;
   setSprint(running);
   setPosition(p=>sanctuary?moveInSanctuary(p,direction[1],direction[2],running?1.65:1):moveInWorld(p,direction[1],direction[2]));
  }
  window.addEventListener('keydown',key);
  return()=>window.removeEventListener('keydown',key);
 },[active,xr,activeActivity,helpOpen,portalMode,sanctuary,shared,online]);

 return <section className={immersive?(portalMode?'immersive-world portal-play space-y-3':'immersive-world space-y-3'):'rounded-2xl border bg-card p-3 sm:p-5 space-y-4'}><div className="flex flex-wrap items-center justify-between gap-3"><div>{!portalMode&&<p className="text-xs uppercase tracking-widest text-muted-foreground">{sanctuary?'World 001 · Lemuria':'Lemuria · living worlds'}</p>}<h2 className="text-2xl font-semibold" aria-label={portalMode?"Central Lemurian Sanctuary":undefined}>{portalMode?"Sanctuary":immersive?'Central Lemurian Sanctuary':'Explore in 3D'}</h2>{!portalMode&&<p className="text-sm text-muted-foreground">Concept landscape · social and headset previews are experimental.</p>}</div><div className="flex items-center gap-2">
 {portalMode&&<Dialog open={helpOpen} onOpenChange={setHelpOpen}><DialogTrigger asChild><Button type="button" variant="outline" size="icon" aria-label="How to play" disabled={!!xr}>?</Button></DialogTrigger>
  <DialogContent className="max-h-[85dvh] w-[calc(100%_-_1.5rem)] max-w-sm overflow-y-auto"><DialogTitle>How to play</DialogTitle>
   <DialogDescription>Explore the Sanctuary and follow the golden portals.</DialogDescription>
   <ul className="space-y-2 text-sm">
    <li><strong>Move:</strong> WASD, arrow keys, touch arrows, or a gamepad. Hold Shift to run in solo mode.</li>
    <li><strong>Interact:</strong> Press E or Cross / A near a portal or garden plot, or use the action button.</li>
    <li><strong>Gardens:</strong> Plant and water the three marked plots west of the arrival point.</li>
    <li><strong>Progress:</strong> Solo play is local practice. Verified XP comes from approved real-world mission evidence.</li>
    <li><strong>Online and XR:</strong> Experimental. Online rooms require an approved account. Immersive mode requires a compatible device.</li>
   </ul>
   <Link className="text-sm underline" to="/worlds/lemurian-sanctuary">Open full Sanctuary</Link>
  </DialogContent></Dialog>}
 <Button disabled={!!xr} onClick={()=>{if(immersive&&onExit){onExit();return}setActive(v=>!v);setSocial(false);setOnline(false);setSelected(null);setRenderer(null)}}>{immersive?'Exit world':active?'Close 3D world':'Enter 3D world'}</Button></div></div>{active&&<div className={portalMode?"portal-play-layout space-y-3":immersive?"grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]":"grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_310px]"}><div className="min-w-0 space-y-3">
 <div className={portalMode?"portal-play-canvas relative overflow-hidden rounded-xl border bg-muted":immersive?"relative h-[54dvh] min-h-[300px] overflow-hidden rounded-xl border bg-muted sm:h-[min(72dvh,760px)] sm:min-h-[360px]":"relative h-[min(58dvh,520px)] min-h-64 overflow-hidden rounded-xl border bg-muted"}><WorldCanvasBoundary><Canvas dpr={[1,1.25]} gl={{powerPreference:'low-power'}} camera={{position:immersive?[4.6,4.1,7.4]:[11,10,13],fov:immersive?60:45}} onCreated={({gl})=>setRenderer(gl)}><hemisphereLight args={sanctuary?['#e8f5e9','#4b5141',1.75]:['#f0f4ff','#45594e',1.5]}/><directionalLight position={[-5,9,4]} color={sanctuary?'#ffe0ad':'#ffffff'} intensity={sanctuary?2.35:2.1}/>{xr!=='immersive-ar'&&<color attach="background" args={['#a7b9bc']}/>}<group scale={xr==='immersive-ar'?.08:1} position={xr==='immersive-ar'?[0,-.4,-1.5]:xr==='immersive-vr'?[-actual.x,0,-actual.z-3]:[0,0,0]}><RegionLandscape color={color} sanctuary={sanctuary}/>{sanctuary&&<><SanctuaryCourtyard reducedMotion={reducedMotion}/><SanctuaryAssetScene/><RegenerationStations progress={progress}/><GardenPlots state={garden} onUse={applyPlotTool}/>{shared&&<CooperativeModels rows={coop.rows}/>}</>}{portals.map((p,i)=><group key={p.id} position={[p.x,0,p.z]}><mesh position={[0,.07,0]}><cylinderGeometry args={[.78,.92,.14,24]}/><meshStandardMaterial color={i%2?'#c5d5ca':'#d8c69b'} roughness={.7}/></mesh><mesh position={[0,.95,0]}><torusGeometry args={[.68,.065,12,36]}/><meshStandardMaterial color="#52b4a6" emissive="#3b9f91" emissiveIntensity={.5}/></mesh>{[-1,1].map(s=><mesh key={s} position={[s*.88,.75,0]}><cylinderGeometry args={[.13,.18,1.5,8]}/><meshStandardMaterial color="#b9ad90" roughness={.9}/></mesh>)}<mesh position={[0,1.52,0]}><boxGeometry args={[2.05,.12,.34]}/><meshStandardMaterial color="#cbb68b" roughness={.8}/></mesh></group>)}<Character appearance={value} position={actual} animated sprint={sprint&&!shared&&!online} evolution={data?.verifiedXp??0}/>{peers.map(p=><group key={p.id}><ProceduralCharacter appearance={{...defaultSelf,name:p.name,outfit:'#41867c'}} position={p} animated>{!xr&&<Html position={[0,2.13,0]} center distanceFactor={12}><span className="whitespace-nowrap rounded-full bg-black/75 px-2 py-1 text-xs text-white">{p.name}</span>{<button type="button" aria-label={'Select '+p.name} onClick={()=>setSelected(p.id)} className="mt-1 block w-full rounded-full bg-[#e6d4a1] px-2 py-1 text-[10px] text-[#173b32]">Connect</button>}</Html>}</ProceduralCharacter></group>)}</group>{!xr&&<JourneyCamera position={actual} follow={follow} immersive={immersive}/>}</Canvas></WorldCanvasBoundary><div className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{shared?world.status:social?world.status:'Solo exploration'}</div><div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-[#102d28]/90 p-2 text-[#f1ead7] shadow"><p className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider"><Compass className="h-3 w-3"/> Local map</p><svg viewBox="0 0 100 86" className="h-[66px] w-[78px]" aria-label="Map of local portals and players" role="img"><rect x="1" y="1" width="98" height="84" rx="8" fill="#244b41" stroke="#74998a"/><path d="M50 4V82M4 43H96" stroke="#74998a" strokeDasharray="2 4"/>{portals.map(p=><circle key={p.id} cx={50+p.x*5.5} cy={43+p.z*5.5} r="3" fill="#d6be80"/>)}{peers.map(p=><circle key={p.id} cx={50+p.x*5.5} cy={43+p.z*5.5} r="2.6" fill="#8dd8cc"/>)}<circle cx={50+actual.x*5.5} cy={43+actual.z*5.5} r="4" fill="#fff" stroke="#0f4338" strokeWidth="1.5"/></svg></div></div>
 <div className={portalMode?"portal-play-controls":"flex flex-wrap items-center justify-between gap-2"}><div className={portalMode?"sr-only":undefined}><p role="status">{value.name||'Your Higher Self'} · position {Number(actual.x.toFixed(2))}, {Number(actual.z.toFixed(2))}</p>{!portalMode&&<p className="text-xs text-muted-foreground">{model?'Private human 3D model active':'Stylized Lemurian preview'}{sanctuary&&<> · <Link className="underline" to="/higher-self">Customize avatar</Link></>}</p>}</div><div className="flex gap-1">{steps.map(([label,x,z,Icon])=><Button key={label} aria-label={label} variant="outline" size="icon" onClick={()=>{setSprint(false);movePlayer(x,z)}}><Icon className="h-4 w-4"/></Button>)}</div><Button variant="outline" size={portalMode?"icon":"default"} aria-label={portalMode?"Follow camera":undefined} title={portalMode?"Follow camera":undefined} aria-pressed={follow} onClick={()=>setFollow(v=>!v)}>{portalMode?<Crosshair className="h-4 w-4"/>:follow?'Follow camera on':'Follow avatar'}</Button><Button variant={portalMode?"outline":"ghost"} size={portalMode?"icon":"default"} aria-label={portalMode?"Return to center":undefined} title={portalMode?"Return to center":undefined} onClick={()=>setPosition({x:0,z:0})}>{portalMode?<RotateCcw className="h-4 w-4"/>:'Return to center'}</Button></div>
 {close?<div className="flex flex-wrap gap-2"><Button onClick={()=>onDiscover(close)}>Discover {close.title}</Button>{sanctuary&&activityAt(close.id)&&<Button onClick={()=>setActivityId(activityAt(close.id)!.id)}>Play {activityAt(close.id)!.title}</Button>}</div>:!portalMode&&<p className="text-sm text-muted-foreground">Walk near a portal with WASD, arrow keys, touch controls, or a gamepad.</p>}
 {!portalMode&&<><p className="text-xs text-muted-foreground">{sanctuary&&"Hold Shift while walking to run in solo mode. "}Interact with a nearby plot or portal using E or the gamepad’s bottom face button (Cross / A).</p>
 <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-3 text-sm"><MapPin className="h-4 w-4 shrink-0 text-primary"/><span>{selected&&peers.some(p=>p.id===selected)?'Traveler selected · see People for voice and block controls':'Follow the golden portals to discover regenerative missions.'}</span></div></>}
 {sanctuary&&(!portalMode||nearbyPlot||resources.restored===3)&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Garden restoration challenge</h3>{!portalMode&&<p className="text-sm">Walk west to the three marked plots, plant a seed and water each one. Your virtual garden changes as you play.</p>}<p role="status" className="text-sm">Seeds {resources.seeds} · Water {resources.water} · Plots restored {resources.restored}/3</p><div className="flex flex-wrap gap-2"><Button variant={tool==='seed'?'default':'outline'} aria-pressed={tool==='seed'} onClick={()=>setTool('seed')}>Seed tool</Button><Button variant={tool==='water'?'default':'outline'} aria-pressed={tool==='water'} onClick={()=>setTool('water')}>Water tool</Button><Button disabled={!nearbyPlot||resources.restored===3} onClick={()=>nearbyPlot&&applyPlotTool(nearbyPlot.id)}>{tool==='seed'?'Plant nearby plot':'Water nearby plot'}</Button></div>{nearbyPlot&&<p className="text-xs">Nearby plot: {nearbyPlot.id} · {['bare','seeded','watered'][garden[nearbyPlot.id]]}</p>}{resources.restored===3&&<div><p className="font-semibold">Virtual garden challenge complete.</p><Link className="text-sm underline" to={fieldPath('soil-01')!}>Prepare a real soil mission</Link></div>}{!portalMode&&<p className="text-xs text-muted-foreground">Local practice only. No actual seeds, water measurements, verified XP or physical restoration.</p>}</section>}{activeActivity&&<ActivityPlayer key={activeActivity.id} activity={activeActivity} state={progress[activeActivity.id]??startActivity()} onChange={s=>setProgress(old=>({...old,[activeActivity.id]:s}))} onClose={()=>setActivityId(null)}/>}{!portalMode&&<WorldXR renderer={shared||online?null:renderer} onMode={setXR}/>}</div>
 <PlayPanels compact={portalMode}>
 {portalMode&&<WorldXR renderer={shared||online?null:renderer} onMode={setXR}/>}{sanctuary&&<SanctuaryCampaign campaign={{garden,activities:progress}} saved={saved}/>}{immersive&&<section className="rounded-xl border bg-card p-3 space-y-2"><h3 className="font-semibold">Shared Lemuria</h3><p role="status" className="text-sm">{shared?world.status:'Enter with your Higher Self. Share your position and room alias only if you opt in.'}</p><Button className="w-full" disabled={!shared&&!world.onlineAvailable} onClick={()=>{setShared(v=>!v);setSocial(false);setOnline(false);setSelected(null)}}>{shared?'Leave shared world':'Join multiplayer world'}</Button>{!world.onlineAvailable&&!shared&&<p className="text-xs text-muted-foreground">Online beta requires sign-in, approved room membership and server configuration. Local preview is available below.</p>}{shared&&<><p className="text-sm">{peers.length} other travelers visible</p><ul aria-label="Shared world travelers" className="space-y-1 text-xs">{peers.map(p=><li key={p.id}>{p.name} · position {Number(p.x.toFixed(2))}, {Number(p.z.toFixed(2))}</li>)}</ul></>}</section>}{shared&&world.connected&&<><CooperativePanel rows={coop.rows} position={actual} status={coop.status} busy={coop.busy} onAdvance={s=>void coop.advance(s)}/></>}<WorldSocialPanel world={world} social={shared||social} online={shared||online} setSocial={v=>{if(shared&&!v)setShared(false);else setSocial(v);if(!v)setOnline(false)}} setOnline={setOnline} position={actual} portals={portals} onDiscover={onDiscover} selected={selected} onSelect={setSelected} allowOnline={!immersive}/></PlayPanels></div>}</section>
}

function PlayPanels({compact,children}:{compact:boolean;children:ReactNode}){
 if(!compact)return <div className="space-y-3 min-w-0">{children}</div>;
 return <details className="portal-play-panels rounded-xl border">
  <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">Campaign, people & XR</summary>
  <div className="grid min-w-0 gap-3 px-3 pb-3 md:grid-cols-2">{children}</div>
 </details>;
}

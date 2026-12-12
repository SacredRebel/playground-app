// The one character studio: the Avatar System stage and the Higher Self look, merged and live.
import {Suspense,useEffect,useRef,useState,type FormEvent} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import * as THREE from 'three';
import {Character,useHumanAvatar as useKit} from '../../character';
import {FollowCamera,circleBounds,useWalk} from '../../character/walk';
import {higherSelfClipNames} from '../../character/avatar-pilot.mjs';
import {stockAvatars} from '../../character/stock-avatars';
import {naturalColors} from '../../character/types';
import {sacredRingTexture,ringTint} from '../globe/sacredRing';
import {useInterfaceTheme} from '../theme/InterfaceTheme';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {useVerifiedProgress} from '../../hooks/useVerifiedProgress';
import {paths} from '../../lib/playground/higher-self';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import {AvatarStyleControls} from './AvatarStyleControls';

const views={front:[0,1.25,4.6],side:[4.6,1.25,0],back:[0,1.25,-4.6],perspective:[2.8,1.9,3.7]} as const;
type View=keyof typeof views;
const walkArea=circleBounds(2.4);
const pill='min-h-11 min-w-11 rounded-full border px-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] disabled:opacity-50 ';
const on='border-[var(--pg-accent)] bg-[var(--pg-accent)] text-[var(--pg-on-accent)] shadow-[0_0_16px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]';
const off='border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-card)_75%,transparent)] text-[var(--pg-text)] hover:brightness-125';

const swatches={
 skin:['#e6b18c','#d29b73','#b57a55','#8d5a3b','#5b3a29'],
 hair:['#6b3f22','#c9963f','#a8321f','#d9d9d9','#5a3fa0'],
 outfit:['#8b2f3c','#274b8f','#2f7a52','#b8892f','#5b3f8f'],
};
const colourRows=[{k:'skin',label:'Skin',emoji:'🖐️'},{k:'hair',label:'Hair',emoji:'💇'},{k:'outfit',label:'Top',emoji:'🧥'}] as const;

function Floor({still,card,accent,wide}:{still:boolean;card:string;accent:string;wide:boolean}){
 const ring=useRef<THREE.Mesh>(null),mat=useRef<THREE.MeshBasicMaterial>(null);
 useFrame(({clock})=>{if(still||!ring.current||!mat.current)return;ring.current.rotation.z=clock.elapsedTime*.06;mat.current.opacity=.8+.2*Math.sin(clock.elapsedTime*1.1)});
 return <group rotation={[-Math.PI/2,0,0]} scale={wide?2.2:1}>
  <mesh position={[0,0,-.02]}><circleGeometry args={[1.25,64]}/><meshStandardMaterial color={card} roughness={.95}/></mesh>
  <mesh ref={ring} scale={2.6} raycast={()=>null}><planeGeometry/><meshBasicMaterial ref={mat} map={sacredRingTexture()} color={ringTint(accent)} transparent opacity={.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></mesh>
 </group>
}
function ViewCamera({view,revision}:{view:View;revision:number}){
 const {camera}=useThree();
 useEffect(()=>{camera.position.set(...(views[view] as unknown as [number,number,number]));camera.lookAt(0,.95,0)},[camera,view,revision]);
 return null;
}

// Rendered once per screen: over the stage (here or at Home) for the first pick, in the side panel afterwards.
export function BodyChoice({big}:{big?:boolean}){
 const {model,loading,body,importStock,chooseFigure}=useKit();
 const figure=body==='figure'&&!model;
 return <div className="space-y-2">
  <div className="grid grid-cols-2 gap-2">{stockAvatars.map((a,i)=><button type="button" key={a.id} className={pill+(big?'flex min-h-28 flex-col items-center justify-center gap-1 !rounded-3xl ':'')+(model?.stockId===a.id?on:off)} aria-pressed={model?.stockId===a.id} disabled={loading} onClick={()=>void importStock(a.id)}>{big&&<span aria-hidden className="text-4xl">{i?'👩':'🧔'}</span>}<span>{a.label}</span></button>)}</div>
  <button type="button" className={pill+'w-full '+(figure?on:off)} aria-pressed={figure} disabled={loading} onClick={chooseFigure}>Simple figure (for slow phones)</button>
 </div>
}

export function CharacterStudio(){
 const {model,loading,error,body,previewAction,setPreviewAction}=useKit();
 const {theme,ambient}=useInterfaceTheme();const {data:progress}=useVerifiedProgress();
 const {value,setValue,loading:accountLoading,error:accountError,save,connected,signedIn,accountCharacter:sync}=useHigherSelf();
 const [view,setView]=useState<View>('front'),[revision,setRevision]=useState(0),[walking,setWalking]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const walk=useWalk({bounds:walkArea,enabled:walking});
 const picking=body===null&&!model;
 const clips=model?higherSelfClipNames.filter(n=>model.animations.includes(n)):[];
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setNotice('');try{await save(value);setNotice(!connected?'Saved on this device.':sync.consent&&sync.state==='available'?'Higher Self and character saved to your account.':'Higher Self saved to your account. Your body choice stays on this device.')}catch(err){setNotice(err instanceof Error?err.message:'Save failed')}finally{setBusy(false)}}
 const download=<p className="text-xs text-muted-foreground">{error||'A realistic human is a 4–5 MB download from a pinned public repository, checked by its hash. Nothing about you is sent.'}</p>;
 return <div className="grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-start" aria-label="Avatar System">
  <div className="contents lg:sticky lg:top-6 lg:block lg:space-y-3">
   <div className="sticky top-0 z-10 h-[42dvh] min-h-[300px] overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_50%_35%,var(--pg-glow),var(--pg-card)_60%,var(--pg-bg))] shadow-[0_20px_60px_-20px_color-mix(in_srgb,var(--pg-bg)_80%,transparent)] lg:relative lg:top-0 lg:h-[calc(100dvh-13rem)] lg:max-h-[760px] lg:min-h-[420px]" data-testid="avatar-stage">
    <div className="absolute inset-0" aria-label="3D character preview">
     <Canvas dpr={[1,1.5]} camera={{position:[0,1.25,4.6],fov:32}} gl={{antialias:true,alpha:true}}>
      <hemisphereLight args={['#fff1d6','#1e2742',1.35]}/>
      <directionalLight position={[2.5,4.5,3]} intensity={2.3} color="#fff3dc"/>
      <directionalLight position={[-3,2.5,-2.5]} intensity={1.4} color="#8fa8ff"/>
      <pointLight position={[0,.35,.9]} intensity={2.2} distance={3.5} color={theme.accent}/>
      <Floor still={!ambient} card={theme.card} accent={theme.accent} wide={walking}/>
      {!picking&&<Suspense fallback={null}><Character appearance={value} position={walking?walk.position:undefined} animated={walking} worldAction={walking?'Idle':previewAction} evolution={progress?.verifiedXp??0}/></Suspense>}
      {walking?<FollowCamera target={walk.position}/>:<><ViewCamera view={view} revision={revision}/><OrbitControls key={revision} target={[0,.95,0]} enablePan={false} minDistance={1.6} maxDistance={7} minPolarAngle={.6} maxPolarAngle={1.62} enableDamping/></>}
     </Canvas>
    </div>
    {picking?<div className="absolute inset-0 flex flex-col justify-center gap-3 overflow-y-auto p-4">
      <p className="text-center font-[family-name:var(--pg-heading-font)] text-xl">Who will you be?</p>
      <BodyChoice big/>
      <div className="rounded-2xl bg-[color-mix(in_srgb,var(--pg-card)_88%,transparent)] px-3 py-1 text-center">{download}</div>
     </div>:<>
      {!walking&&<div className="absolute inset-x-2 top-2 flex justify-center gap-1" role="group" aria-label="Character reference views">{(Object.keys(views) as View[]).map(v=><button type="button" key={v} className={pill+'capitalize '+(view===v?on:off)} aria-pressed={view===v} onClick={()=>{setView(v);setRevision(n=>n+1)}}>{v}</button>)}</div>}
      <p className="pointer-events-none absolute bottom-3 left-4 max-w-[55%] text-xs text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{value.name||(model?stockAvatars.find(a=>a.id===model.stockId)?.label??model.name:'Simple figure')}{walking?' · arrows or WASD':' · drag to turn'}</p>
      <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1">
       {walking&&<div className="grid grid-cols-3 gap-1" role="group" aria-label="Walking pad">{([['↑','Step forward',0,-1,'col-start-2'],['←','Step left',-1,0,'col-start-1'],['↓','Step back',0,1,''],['→','Step right',1,0,'']] as const).map(([icon,name,x,z,cell])=><button type="button" key={name} aria-label={name} className={pill+'w-11 !px-0 '+cell+' '+off} onClick={()=>walk.step(x,z,.45)}>{icon}</button>)}</div>}
       <button type="button" className={pill+(walking?on:off)} aria-pressed={walking} onClick={()=>{walk.reset();setWalking(w=>!w)}}>🚶 {walking?'Stop walking':'Walk around'}</button>
      </div>
     </>}
    {loading&&<p role="status" className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-sm text-[var(--pg-accent)] motion-safe:animate-pulse">Summoning your character…</p>}
   </div>
   <fieldset className="rounded-3xl border bg-card p-3">
    <legend className="sr-only">Movement</legend>
    {clips.length?<div role="group" aria-label="Character movements" className="flex flex-wrap gap-2">{clips.map(n=><button type="button" key={n} className={pill+(previewAction===n&&!walking?on:off)} aria-pressed={previewAction===n&&!walking} onClick={()=>{setWalking(false);setPreviewAction(n)}}>{n}</button>)}</div>
     :<p className="text-sm text-muted-foreground">Choose a realistic human to try its {higherSelfClipNames.length} movements. The simple figure only walks.</p>}
   </fieldset>
  </div>

  <form className="space-y-4 rounded-3xl border bg-card p-4" onSubmit={submit}>
   <h2 className="text-2xl font-semibold">Create your Higher Self</h2>
   <label className="block text-sm font-medium">Character name<Input aria-label="Character name" className="mt-1 min-h-11" required maxLength={60} value={value.name} onChange={e=>setValue({...value,name:e.target.value})}/></label>
   {!picking&&<fieldset><legend className="mb-2 text-sm font-medium">🧍 Body</legend><BodyChoice/><div className="mt-2">{download}</div></fieldset>}
   {colourRows.map(({k,label,emoji})=><fieldset key={k}><legend className="mb-2 text-sm font-medium">{emoji} {label}</legend><div className="flex flex-wrap items-center gap-2">
    <button type="button" className={pill+(value[k]===naturalColors[k]?on:off)} aria-pressed={value[k]===naturalColors[k]} onClick={()=>setValue({...value,[k]:naturalColors[k]})}>Natural</button>
    {swatches[k].map(c=><button type="button" key={c} aria-label={label+' '+c} aria-pressed={value[k]===c} className={'h-11 w-11 shrink-0 rounded-full border-2 transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] '+(value[k]===c?'border-[var(--pg-accent)] shadow-[0_0_14px_var(--pg-accent)]':'border-white/20')} style={{background:c}} onClick={()=>setValue({...value,[k]:c})}/>)}
    <label className={pill+'flex cursor-pointer items-center gap-2 '+off}><span aria-hidden>🎨</span>Any<input aria-label={k+' color'} type="color" className="h-6 !min-h-0 w-6 cursor-pointer border-0 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-white/30" value={value[k]} onChange={e=>setValue({...value,[k]:e.target.value})}/></label>
   </div></fieldset>)}
   {model&&!model.stockId&&<p className="text-sm text-muted-foreground">Colours dye the stock humans and the simple figure. Your imported model keeps its own.</p>}
   <AvatarStyleControls value={value.style} onChange={style=>setValue({...value,style})}/>
   <fieldset className="space-y-2"><legend className="font-semibold">Choose your starting path</legend>{paths.map(p=><label key={p.id} className="flex min-h-11 items-center gap-3 rounded-2xl border p-3"><input type="radio" name="path" checked={value.path===p.id} onChange={()=>setValue({...value,path:p.id})}/><span>{p.label}<small className="block text-muted-foreground">{p.description}</small></span></label>)}</fieldset>
   {connected&&signedIn&&<AccountCharacterSync sync={sync} body={body} busy={busy} onNotice={setNotice}/>}
   <Button className="min-h-11 w-full" disabled={busy||accountLoading||(connected&&!signedIn)}>{busy?'Saving…':'Save Higher Self'}</Button>
   {connected&&!signedIn&&<Link className="block underline" to="/account">Sign in to save</Link>}
   <p role="status" className="text-sm">{notice||accountError}</p>
  </form>
 </div>
}

type Sync=ReturnType<typeof useHigherSelf>['accountCharacter'];
const bodyLabel=(id:string|null|undefined)=>stockAvatars.find(a=>a.id===id)?.label??(id==='figure'?'Simple figure':'none');
// Explicit, reversible consent for the account copy and the portable card. Nothing is sent before it is ticked and saved.
function AccountCharacterSync({sync,body,busy,onNotice}:{sync:Sync;body:string|null;busy:boolean;onNotice:(text:string)=>void}){
 const [working,setWorking]=useState(false);
 if(sync.state==='unknown')return null;
 if(sync.state==='unavailable')return <p className="rounded-2xl border p-3 text-sm text-muted-foreground">Account character storage is not switched on for this server yet. Your body choice stays on this device.</p>;
 const differs=sync.saved&&sync.saved.record.body!==body;
 async function remove(){setWorking(true);try{await sync.removeAccountCharacter();onNotice('Character removed from your account. This device keeps its copy.')}catch(e){onNotice(e instanceof Error?e.message:'Could not remove')}finally{setWorking(false)}}
 return <fieldset className="space-y-2 rounded-2xl border p-3">
  <legend className="px-1 text-sm font-semibold">Keep my character with my account</legend>
  <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5" checked={sync.consent} disabled={busy||working} onChange={e=>sync.setConsent(e.target.checked)}/>
   <span>Save my stock body, its proportions and eye colour to my Playground account, so it reloads on my other devices and enters community worlds as a character card.<small className="block text-muted-foreground">The card carries appearance only: never your name, email, account, imported models or photos. Takes effect when you save.</small></span></label>
  <p className="text-xs text-muted-foreground" aria-live="polite">On your account: {sync.saved?bodyLabel(sync.saved.record.body):'nothing saved'}{differs?` · this device: ${bodyLabel(body)}`:''}</p>
  <div className="flex flex-wrap gap-2">
   {differs&&<Button type="button" variant="outline" className="min-h-11" disabled={busy||working} onClick={()=>{sync.adoptAccountCharacter();onNotice('Using your account character on this device.')}}>Use account character here</Button>}
   {sync.saved&&<Button type="button" variant="outline" className="min-h-11" disabled={busy||working} onClick={()=>void remove()}>{working?'Removing…':'Remove from my account'}</Button>}
  </div>
 </fieldset>;
}

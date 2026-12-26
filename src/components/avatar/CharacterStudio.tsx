// The one character creator: tabs on the left, the live 3D preview in the middle, the open tab's options on the right.
// Paul's Character Studio, Mark's stock-human options and the older makers, merged (CHARACTER-OPTIONS.md, 2026-12-13).
import {Suspense,useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {SceneSafe} from '../kit/SceneSafe';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import * as THREE from 'three';
import {Footprints,IdCard,Image,Palette,PersonStanding,Scissors,Shirt,Smile,Sparkles} from 'lucide-react';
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
import {rankFor} from '../../lib/playground/ranks';
import {isPanel,notifyCharacterSaved} from '../../lib/playground/panel';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import {Glyph} from '../theme/Glyph';
import {AvatarStyleControls} from './AvatarStyleControls';
import {StockPresetControls} from './StockPresetControls';
import {LivingPortrait} from './LivingPortrait';

const views={front:[0,1.25,4.6],side:[4.6,1.25,0],back:[0,1.25,-4.6],perspective:[2.8,1.9,3.7]} as const;
type View=keyof typeof views;
const walkArea=circleBounds(2.4);
const pill='min-h-11 min-w-11 rounded-full border px-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] disabled:opacity-50 ';
const on='border-[var(--pg-accent)] bg-[var(--pg-fill)] text-[var(--pg-on-accent)] shadow-[0_0_16px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]';
const off='border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--pg-card)_75%,transparent)] text-[var(--pg-text)] hover:brightness-125';
const note='text-xs text-muted-foreground';

const swatches={
 skin:['#e6b18c','#d29b73','#b57a55','#8d5a3b','#5b3a29'],
 hair:['#6b3f22','#c9963f','#a8321f','#d9d9d9','#5a3fa0'],
 outfit:['#8b2f3c','#274b8f','#2f7a52','#b8892f','#5b3f8f'],
};
const colourLabel={skin:{label:'Skin',emoji:'🖐️'},hair:{label:'Hair',emoji:'💇'},outfit:{label:'Top',emoji:'🧥'}} as const;

const creatorTabs=[
 {id:'body',label:'Body',Icon:PersonStanding},
 {id:'face',label:'Face',Icon:Smile},
 {id:'hair',label:'Hair',Icon:Scissors},
 {id:'outfit',label:'Outfit',Icon:Shirt},
 {id:'colours',label:'Colours',Icon:Palette},
 {id:'higherSelf',label:'Higher Self',Icon:Sparkles},
 {id:'move',label:'Move and view',Icon:Footprints},
 {id:'name',label:'Name and card',Icon:IdCard},
 {id:'portrait',label:'Portrait',Icon:Image},
] as const;
export type CreatorTab=typeof creatorTabs[number]['id'];

// Mark's two linen humans (lemuria-worlds avatar-pack/wardrobe.ts), live on worlds.lemuria.life/assets/avatars; not switched on here yet.
const comingHumans=[{id:'linen-feminine',label:'Lemurian linen · feminine'},{id:'linen-masculine',label:'Lemurian linen · masculine'}];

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

// Stills of the real models (scripts are not needed to show them; the 4-5 MB body loads only once it is chosen).
const portrait=(id:string)=>import.meta.env.BASE_URL+'assets/stock-humans/portraits/'+id+'.webp';
// Before a choice, the two people you can be stand in the scene as pictures that breathe.
export function StandIns(){
 return <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[7%] top-[24%] flex justify-center">
  {stockAvatars.map((a,i)=><LivingPortrait key={a.id} id={a.id} src={portrait(a.id)} from={i*3.1} className="-mx-[4%] h-full w-auto object-contain"/>)}
 </div>
}

// Four humans: the two stock humans, and Mark's two linen humans shown honestly as coming.
// The block figure is not a choice any more; it only stands in when a human cannot load.
export function BodyChoice({big}:{big?:boolean}){
 const {model,loading,importStock}=useKit();
 const card=big?'flex min-h-20 items-center gap-3 !rounded-3xl !p-2 text-left ':'';
 const face=(id:string)=>big&&<span aria-hidden className="h-16 w-12 shrink-0 overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_35%,var(--pg-glow),var(--pg-card))]"><img src={portrait(id)} alt="" className="h-full w-full origin-[50%_6%] scale-[3] object-cover"/></span>;
 return <div className="grid grid-cols-2 gap-2">
  {stockAvatars.map(a=><button type="button" key={a.id} className={pill+card+(model?.stockId===a.id?on:off)} aria-pressed={model?.stockId===a.id} disabled={loading} onClick={()=>void importStock(a.id)}>{face(a.id)}<span>{a.label}</span></button>)}
  {comingHumans.map(h=><button type="button" key={h.id} className={pill+card+off+' border-dashed'+(big?' disabled:!opacity-100 !bg-[var(--pg-card)] !text-muted-foreground':'')} disabled aria-describedby="linen-coming">{face(h.id)}<span className="min-w-0"><span>{h.label}</span><span className="block text-xs text-muted-foreground">Coming</span></span></button>)}
  <p id="linen-coming" className={note+' col-span-2'}>The two linen humans come from Lemuria. You can already walk as them in Lemuria Worlds; they are not switched on here yet.</p>
 </div>
}

function ColourRow({k,value,onPick}:{k:keyof typeof swatches;value:string;onPick:(c:string)=>void}){
 const {label,emoji}=colourLabel[k];
 return <fieldset><legend className="mb-2 text-sm font-medium"><Glyph e={emoji}/> {label}</legend><div className="flex flex-wrap items-center gap-2">
  <button type="button" className={pill+(value===naturalColors[k]?on:off)} aria-pressed={value===naturalColors[k]} onClick={()=>onPick(naturalColors[k])}>Natural</button>
  {swatches[k].map(c=><button type="button" key={c} aria-label={label+' '+c} aria-pressed={value===c} className={'h-11 w-11 shrink-0 rounded-full border-2 transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] '+(value===c?'border-[var(--pg-accent)] shadow-[0_0_14px_var(--pg-accent)]':'border-white/20')} style={{background:c}} onClick={()=>onPick(c)}/>)}
  <label className={pill+'flex cursor-pointer items-center gap-2 '+off}><span aria-hidden><Glyph e="🎨"/></span>Any<input aria-label={k+' color'} type="color" className="h-6 !min-h-0 w-6 cursor-pointer border-0 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-white/30" value={value} onChange={e=>onPick(e.target.value)}/></label>
 </div></fieldset>
}
function Group({title,children}:{title:string;children:ReactNode}){return <section className="space-y-3"><h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--pg-accent)]">{title}</h3>{children}</section>}

export function CharacterStudio({extra={},initialTab='body'}:{extra?:Partial<Record<CreatorTab,ReactNode>>;initialTab?:CreatorTab}){
 const {model,loading,error,body,previewAction,setPreviewAction}=useKit();
 const {theme,ambient}=useInterfaceTheme();const {data:progress}=useVerifiedProgress();
 const {value,setValue,loading:accountLoading,error:accountError,save,connected,signedIn,accountCharacter:sync}=useHigherSelf();
 const [view,setView]=useState<View>('front'),[revision,setRevision]=useState(0),[walking,setWalking]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState<CreatorTab>(initialTab);
 const walk=useWalk({bounds:walkArea,enabled:walking});
 // A failed download with no saved body falls through to the stand-in figure instead of the picker.
 const picking=body===null&&!model&&!error;
 const clips=model?higherSelfClipNames.filter(n=>model.animations.includes(n)):[];
 const stockLoaded=Boolean(model?.stockId);
 const xp=progress?.verifiedXp??0,rank=Number.isSafeInteger(xp)&&xp>=0?rankFor(xp):'Seed';
 const pathLabel=paths.find(p=>p.id===value.path)?.label;
 const who=value.name||(model?stockAvatars.find(a=>a.id===model.stockId)?.label??model.name:picking?'Choose a body':'Stand-in figure');
 async function submit(){
  // The name box may sit in a hidden tab, where the browser cannot point at it: say so and open it.
  if(!value.name.trim()){setTab('name');setNotice('Give your character a name first.');return}
  setBusy(true);setNotice('');try{await save(value);if(isPanel(location.pathname,location.search))notifyCharacterSaved();setNotice(!connected?'Saved on this device.':sync.consent&&sync.state==='available'?'Higher Self and character saved to your account.':'Higher Self saved to your account. Your body choice stays on this device.')}catch(err){setNotice(err instanceof Error?err.message:'Save failed')}finally{setBusy(false)}
 }
 function tabKeys(e:KeyboardEvent<HTMLDivElement>){
  const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key as 'ArrowDown'];if(!step&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=creatorTabs.findIndex(t=>t.id===tab),n=creatorTabs.length,next=e.key==='Home'?0:e.key==='End'?n-1:(i+step+n)%n;
  setTab(creatorTabs[next].id);(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next])?.focus();
 }
 const download=<p className={note}>{error?`${error} A simple stand-in figure is shown meanwhile.`:'A realistic human is a 4–5 MB download from a pinned public repository, checked by its hash. Nothing about you is sent.'}</p>;
 const needHuman=<p className={note}>Choose a human in the Body tab to use these sliders.</p>;
 const pick=(k:'skin'|'hair'|'outfit')=>(c:string)=>setValue({...value,[k]:c});
 const panels:Record<CreatorTab,ReactNode>={
  body:<>
   <Group title="Your human">{picking?<p className={note}>Choose your human under the preview.</p>:<><BodyChoice/>{download}</>}</Group>
   <Group title="Shape"><AvatarStyleControls keys={['build']} value={value.style} onChange={style=>setValue({...value,style})}/>{stockLoaded?<StockPresetControls key={model?.stockId} only={['height','width']}/>:needHuman}</Group>
  </>,
  face:<>
   <AvatarStyleControls keys={['faceShape','ears','eyeColor']} value={value.style} onChange={style=>setValue({...value,style})}/>
   <p className={note}>Eye colour changes your human too.</p>
   <Group title="Expression">{stockLoaded?<StockPresetControls key={model?.stockId} only={['smile','brow']}/>:needHuman}</Group>
  </>,
  hair:<><AvatarStyleControls keys={['hairStyle']} value={value.style} onChange={style=>setValue({...value,style})}/><ColourRow k="hair" value={value.hair} onPick={pick('hair')}/><p className={note}>Hair colour dyes your human.</p></>,
  outfit:<>
   <AvatarStyleControls keys={['clothing','accessory']} value={value.style} onChange={style=>setValue({...value,style})}/>
   <Group title="Community looks"><p className={note}>Whole outfits a community offers will show here. None are registered in Playground yet.</p></Group>
  </>,
  colours:<>
   <ColourRow k="skin" value={value.skin} onPick={pick('skin')}/>
   <ColourRow k="outfit" value={value.outfit} onPick={pick('outfit')}/>
   <p className={note}>{model&&!model.stockId?'Colours dye the stock humans and the stand-in figure. Your imported model keeps its own.':'Colours dye your human at once. Hair colour is in the Hair tab.'}</p>
  </>,
  higherSelf:<><h4 className="text-xl font-semibold">Create your Higher Self</h4><fieldset className="space-y-2"><legend className="mb-2 font-semibold">Choose your starting path</legend>{paths.map(p=><label key={p.id} className="flex min-h-11 items-center gap-3 rounded-2xl border p-3"><input type="radio" name="path" checked={value.path===p.id} onChange={()=>setValue({...value,path:p.id})}/><span>{p.label}<small className="block text-muted-foreground">{p.description}</small></span></label>)}</fieldset></>,
  move:<div className="space-y-2 text-sm">
   <p>The views and movements sit under the preview, so they stay in sight while you change things.</p>
   <ul className="list-disc space-y-1 pl-5 text-muted-foreground"><li>Drag the preview to turn, scroll or pinch to zoom.</li><li>Front, Side, Back and Perspective jump to a set view.</li><li>Walk around: arrow keys, WASD or the on-screen pad.</li><li>Each movement button plays one of your human's {higherSelfClipNames.length} movements. The stand-in figure only walks.</li></ul>
   <p className={note}>Nothing here is saved; it is only for looking.</p>
  </div>,
  name:<>
   <label className="block text-sm font-medium">Character name<Input aria-label="Character name" className="mt-1 min-h-11" maxLength={60} value={value.name} onChange={e=>setValue({...value,name:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void submit()}}}/></label>
   {connected&&signedIn&&<AccountCharacterSync sync={sync} body={body} busy={busy} onNotice={setNotice}/>}
   <Group title="Reset and settings file"><AvatarStyleControls keys={[]} reset value={value.style} onChange={style=>setValue({...value,style})}/>{stockLoaded?<StockPresetControls key={model?.stockId} only={[]} tools/>:<p className={note}>The stock settings file and its reset show once a human is loaded.</p>}</Group>
  </>,
  portrait:<p className={note}>A flat picture for your profile. It does not change your 3D character.</p>,
 };

 return <div aria-label="Avatar System" className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[11rem_minmax(0,1fr)_minmax(19rem,24rem)] lg:items-start">
  <div role="tablist" aria-label="Character creator" aria-orientation="vertical" onKeyDown={tabKeys} className="order-2 -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 lg:sticky lg:top-6 lg:order-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
   {creatorTabs.map(t=><button type="button" role="tab" key={t.id} id={'tab-'+t.id} aria-controls={'panel-'+t.id} aria-selected={tab===t.id} tabIndex={tab===t.id?0:-1} onClick={()=>setTab(t.id)} className={pill+'flex shrink-0 snap-start items-center gap-2 whitespace-nowrap lg:w-full lg:justify-start lg:rounded-2xl '+(tab===t.id?on:off)}><t.Icon aria-hidden className="h-4 w-4 shrink-0"/>{t.label}</button>)}
  </div>

  <div className="order-1 space-y-3 lg:sticky lg:top-6 lg:order-2">
   <div className={(picking?'relative ':'sticky top-0 z-10 ')+'pg-scroll-past min-h-[300px] max-sm:min-h-[240px] max-sm:h-[36dvh] h-[42dvh] overflow-hidden rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_50%_35%,var(--pg-glow),var(--pg-card)_60%,var(--pg-bg))] shadow-[0_20px_60px_-20px_color-mix(in_srgb,var(--pg-bg)_80%,transparent)] md:h-[48dvh] lg:relative lg:top-0 '+(picking?'lg:h-[calc(100dvh-29rem)] lg:min-h-[340px]':'lg:h-[calc(100dvh-16rem)] lg:max-h-[720px] lg:min-h-[420px]')} data-testid="avatar-stage">
    <div className="absolute inset-0" aria-label="3D character preview">
     <SceneSafe what="Your character preview"><Canvas dpr={[1,1.5]} camera={{position:[0,1.25,4.6],fov:32}} gl={{antialias:true,alpha:true}}>
      <hemisphereLight args={['#fff1d6','#1e2742',1.35]}/>
      <directionalLight position={[2.5,4.5,3]} intensity={2.3} color="#fff3dc"/>
      <directionalLight position={[-3,2.5,-2.5]} intensity={1.4} color="#8fa8ff"/>
      <pointLight position={[0,.35,.9]} intensity={2.2} distance={3.5} color={theme.accent}/>
      <Floor still={!ambient} card={theme.card} accent={theme.accent} wide={walking}/>
      {!picking&&<Suspense fallback={null}><Character appearance={value} position={walking?walk.position:undefined} animated={walking} worldAction={walking?'Idle':previewAction} evolution={xp}/></Suspense>}
      {walking?<FollowCamera target={walk.position}/>:<><ViewCamera view={view} revision={revision}/><OrbitControls key={revision} target={[0,.95,0]} enablePan={false} minDistance={1.6} maxDistance={7} minPolarAngle={.6} maxPolarAngle={1.62} enableDamping/></>}
     </Canvas></SceneSafe>
    </div>
    <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[color-mix(in_srgb,var(--pg-card)_82%,transparent)] px-3 py-2 text-sm" aria-live="polite">
     <span className="font-[family-name:var(--pg-heading-font)] text-base">{who}</span>
     {pathLabel&&<span className="text-muted-foreground">· {pathLabel}</span>}
     <span className="ml-auto text-[var(--pg-accent)]">{rank} · {xp} XP</span>
    </div>
    {picking&&<StandIns/>}
    {!picking&&<>
     <p className="pointer-events-none absolute bottom-3 left-4 max-w-[55%] text-xs text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{walking?'Arrows or WASD':'Drag to turn'}</p>
     {walking&&<div className="absolute bottom-2 right-2 grid grid-cols-3 gap-1" role="group" aria-label="Walking pad">{([['↑','Step forward',0,-1,'col-start-2'],['←','Step left',-1,0,'col-start-1'],['↓','Step back',0,1,''],['→','Step right',1,0,'']] as const).map(([icon,name,x,z,cell])=><button type="button" key={name} aria-label={name} className={pill+'w-11 !px-0 '+cell+' '+off} onClick={()=>walk.step(x,z,.45)}>{icon}</button>)}</div>}
    </>}
    {loading&&<p role="status" className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-sm text-[var(--pg-accent)] motion-safe:animate-pulse">Summoning your character…</p>}
   </div>
   {picking&&<div className="space-y-3 rounded-3xl border bg-card p-4">
    <p className="font-[family-name:var(--pg-heading-font)] text-xl">Who will you be?</p>
    <BodyChoice big/>
    {download}
   </div>}
   {!picking&&<div className="space-y-2 rounded-3xl border bg-card p-3">
    <div className="flex flex-wrap items-center gap-2">
     {!walking&&<div className="flex flex-wrap gap-1" role="group" aria-label="Character reference views">{(Object.keys(views) as View[]).map(v=><button type="button" key={v} className={pill+'capitalize '+(view===v?on:off)} aria-pressed={view===v} onClick={()=>{setView(v);setRevision(n=>n+1)}}>{v}</button>)}</div>}
     <button type="button" className={pill+'ml-auto '+(walking?on:off)} aria-pressed={walking} onClick={()=>{walk.reset();setWalking(w=>!w)}}><Glyph e="🚶"/> {walking?'Stop walking':'Walk around'}</button>
    </div>
    {clips.length?<div role="group" aria-label="Character movements" className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">{clips.map(n=><button type="button" key={n} className={pill+'shrink-0 '+(previewAction===n&&!walking?on:off)} aria-pressed={previewAction===n&&!walking} onClick={()=>{setWalking(false);setPreviewAction(n)}}>{n}</button>)}</div>
     :<p className="text-sm text-muted-foreground">Choose a realistic human to try its {higherSelfClipNames.length} movements. The stand-in figure only walks.</p>}
   </div>}
  </div>

  <div className="order-3 flex flex-col gap-4 rounded-3xl border bg-card p-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]">
   <h2 className="text-2xl font-semibold">Character creator</h2>
   {creatorTabs.map(t=><div key={t.id} role="tabpanel" id={'panel-'+t.id} aria-labelledby={'tab-'+t.id} hidden={tab!==t.id} className="min-h-0 space-y-4 lg:overflow-y-auto lg:pr-1">
    <h3 className="flex items-center gap-2 text-lg font-semibold"><t.Icon aria-hidden className="h-5 w-5"/>{t.label}</h3>
    {panels[t.id]}
    {extra[t.id]}
   </div>)}
   <div className="space-y-1 border-t pt-3">
    <Button type="button" onClick={()=>void submit()} className="min-h-11 w-full max-lg:sticky max-lg:bottom-3 max-lg:z-10 max-lg:shadow-lg" disabled={busy||accountLoading||(connected&&!signedIn)}>{busy?'Saving…':'Save character'}</Button>
    {connected&&!signedIn&&<Link className="flex min-h-11 items-center justify-center underline" to="/account">Sign in to save</Link>}
    <p role="status" className="text-sm">{notice||accountError}</p>
   </div>
  </div>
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

import {Suspense,useRef} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import * as THREE from 'three';
import {Character} from '../spatial/Character';
import {sacredRingTexture,ringTint} from '../globe/sacredRing';
import {useInterfaceTheme} from '../theme/InterfaceTheme';
import {useHumanAvatar} from '../../contexts/HumanAvatarContext';
import {useHigherSelf} from '../../hooks/useHigherSelf';
import {higherSelfClipNames} from '../../lib/playground/avatar-pilot.mjs';
import {stockAvatars} from '../../lib/playground/stock-avatars';

const GOLD_BTN='rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)] disabled:opacity-50 ';
const ON='border-[var(--pg-accent)] bg-[var(--pg-accent)] text-[var(--pg-on-accent)] shadow-[0_0_16px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)]';
const OFF='border-[color-mix(in_srgb,var(--pg-accent)_35%,transparent)] bg-white/5 text-[var(--pg-text)] hover:bg-white/10';

// The sacred-geometry floor the character stands on: the globe's marker ring, turning slowly and breathing.
function Floor({still,card,accent}:{still:boolean;card:string;accent:string}){
 const ring=useRef<THREE.Mesh>(null),mat=useRef<THREE.MeshBasicMaterial>(null);
 useFrame(({clock})=>{if(still||!ring.current||!mat.current)return;ring.current.rotation.z=clock.elapsedTime*.06;mat.current.opacity=.8+.2*Math.sin(clock.elapsedTime*1.1)});
 return <group rotation={[-Math.PI/2,0,0]}>
  <mesh position={[0,0,-.02]}><circleGeometry args={[1.25,64]}/><meshStandardMaterial color={card} roughness={.95}/></mesh>
  <mesh ref={ring} scale={2.6} raycast={()=>null}><planeGeometry/><meshBasicMaterial ref={mat} map={sacredRingTexture()} color={ringTint(accent)} transparent opacity={.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></mesh>
 </group>
}

// The Avatar System's stage: one character, the stock humans to choose from and the 13 movements.
export function AvatarStage(){
 const {model,loading,error,importStock,clear,previewAction,setPreviewAction}=useHumanAvatar();
 const {value}=useHigherSelf();const {theme,ambient}=useInterfaceTheme();const still=!ambient;
 const clips=model?higherSelfClipNames.filter(n=>model.animations.includes(n)):[];
 return <section className="grid gap-4 rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_30%,transparent)] bg-[radial-gradient(ellipse_at_35%_20%,var(--pg-glow),var(--pg-card)_55%,var(--pg-bg))] p-3 text-[var(--pg-text)] shadow-[0_20px_60px_-20px_color-mix(in_srgb,var(--pg-bg)_80%,transparent)] sm:p-4 lg:grid-cols-[2fr_1fr]" aria-label="Avatar System">
  <div className="sticky top-16 z-10 h-[46dvh] min-h-[300px] overflow-hidden lg:relative lg:top-0 lg:h-[58dvh] lg:min-h-[340px] rounded-2xl border border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] bg-[radial-gradient(ellipse_at_50%_35%,var(--pg-glow),var(--pg-card)_60%,var(--pg-bg))]" data-testid="avatar-stage">
   <Canvas dpr={[1,1.5]} camera={{position:[0,1.35,4.7],fov:32}} gl={{antialias:true,alpha:true}}>
    <hemisphereLight args={['#fff1d6','#1e2742',1.35]}/>
    <directionalLight position={[2.5,4.5,3]} intensity={2.3} color="#fff3dc"/>
    <directionalLight position={[-3,2.5,-2.5]} intensity={1.4} color="#8fa8ff"/>
    <pointLight position={[0,.35,.9]} intensity={2.2} distance={3.5} color={theme.accent}/>
    <Floor still={still} card={theme.card} accent={theme.accent}/>
    <Suspense fallback={null}><Character appearance={value}/></Suspense>
    <OrbitControls target={[0,.95,0]} enablePan={false} minDistance={2} maxDistance={7} minPolarAngle={.6} maxPolarAngle={1.62} enableDamping/>
   </Canvas>
   <p className="pointer-events-none absolute left-4 top-3 text-[11px] uppercase tracking-[.22em] text-[color-mix(in_srgb,var(--pg-accent)_80%,transparent)]">Avatar System</p>
   <p className="pointer-events-none absolute bottom-3 left-4 text-xs text-[color-mix(in_srgb,var(--pg-text)_75%,transparent)]">{model?model.name.replace(/-pilot\.glb$/i,''):value.name||'Built-in character'}{previewAction!=='Idle'&&model?' · '+previewAction:''} · drag to turn</p>
   {loading&&<p role="status" className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-[var(--pg-accent)] motion-safe:animate-pulse">Summoning your character…</p>}
  </div>
  <aside className="space-y-4 p-1">
   <fieldset className="space-y-2">
    <legend className="mb-2 text-[11px] uppercase tracking-[.22em] text-[var(--pg-accent)]">Character</legend>
    <button type="button" className={GOLD_BTN+'w-full text-left '+(!model?ON:OFF)} aria-pressed={!model} disabled={loading} onClick={clear}>Built-in · your Higher Self colours</button>
    {stockAvatars.map(a=><button type="button" key={a.id} className={GOLD_BTN+'w-full text-left '+(model?.stockId===a.id?ON:OFF)} aria-pressed={model?.stockId===a.id} disabled={loading} onClick={()=>void importStock(a.id)}>{a.label} · realistic human</button>)}
    <p className="text-xs text-[color-mix(in_srgb,var(--pg-text)_70%,transparent)]">{error||'A realistic human is a 4–5 MB download from a pinned public repository, checked by its hash. Nothing about you is sent.'}</p>
   </fieldset>
   <fieldset>
    <legend className="mb-2 text-[11px] uppercase tracking-[.22em] text-[var(--pg-accent)]">Movement</legend>
    {clips.length?<div role="group" aria-label="Character movements" className="flex flex-wrap gap-2">{clips.map(n=><button type="button" key={n} className={GOLD_BTN+(previewAction===n?ON:OFF)} aria-pressed={previewAction===n} onClick={()=>setPreviewAction(n)}>{n}</button>)}</div>
     :<p className="text-sm text-[color-mix(in_srgb,var(--pg-text)_80%,transparent)]">Choose a realistic human to try its {higherSelfClipNames.length} movements. The built-in character stands still.</p>}
   </fieldset>
   <p className="border-t border-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)] pt-3 text-xs text-[color-mix(in_srgb,var(--pg-text)_65%,transparent)]">Generic characters, not a likeness of anyone. Body, face and rig: <a className="underline" href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noreferrer">Microsoft Rocketbox (MIT)</a>. Motion is made on this device and not certified for foot contact yet.</p>
  </aside>
 </section>
}

// Home: your own small walkable space, with your phone. (The globe stays the "/" page.)
// Kept light for machines without a graphics card: few low-poly shapes, no shadows, a pixel budget.
import {Suspense,useState} from 'react';
import {SceneSafe} from '../components/kit/SceneSafe';
import {Canvas} from '@react-three/fiber';
import {Link} from 'react-router-dom';
import * as THREE from 'three';
import {Character,useHumanAvatar} from '../character';
import {FollowCamera,circleBounds,useWalk} from '../character/walk';
import {BodyChoice,StandIns} from '../components/avatar/CharacterStudio';
import {Joystick} from '../components/home/Joystick';
import {PlaygroundPhone,type PhoneApp} from '../components/phone/PlaygroundPhone';
import {ringTint,sacredRingTexture} from '../components/globe/sacredRing';
import {Glyph} from '../components/theme/Glyph';
import {useInterfaceTheme} from '../components/theme/InterfaceTheme';
import {useSettings} from '../contexts/SettingsContext';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {useVerifiedProgress} from '../hooks/useVerifiedProgress';
import type {Theme} from '../lib/playground/theme/theme';

const walkArea=circleBounds(2.5);
// Software rendering pays per pixel, so a large screen draws at most this many (phones stay at 1x).
// shortcut: also softens large screens with a graphics card; make it a setting if that is noticed.
const PIXELS=800_000;
const around=(count:number,radius:number)=>Array.from({length:count},(_,i)=>{const a=i/count*Math.PI*2+Math.PI/count;return [Math.cos(a)*radius,Math.sin(a)*radius] as const});

// Everything stands outside the walking circle, so nothing needs collision.
// Every colour is mixed from the person's theme.
const mix=(a:string,b:string,t:number)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
// A few fixed motes of light in the evening air.
const motes=new Float32Array(Array.from({length:40},(_,i)=>[Math.sin(i*12.9)*3.4,.9+Math.abs(Math.sin(i*4.7))*2,-Math.abs(Math.cos(i*7.3))*3.2]).flat());

function Room({theme,effects}:{theme:Theme;effects:boolean}){
 const tint=ringTint(theme.accent),rug=sacredRingTexture();
 const floor=mix(theme.card,theme.accent,.1),wood=mix(theme.glow,theme.accent,.35),leaf=mix(theme.glow,theme.accent,.55),soft=mix(theme.accent,theme.card,.3);
 const glowing=(size:number,opacity:number)=><mesh scale={size}><planeGeometry/><meshBasicMaterial map={rug} color={tint} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></mesh>;
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,0]}><circleGeometry args={[3.7,48]}/><meshLambertMaterial color={floor}/></mesh>
  <group rotation={[-Math.PI/2,0,0]}>{glowing(3.4,.85)}</group>
  <mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[3.55,3.7,48]}/><meshBasicMaterial color={theme.accent}/></mesh>
  {/* a ring of lantern posts */}
  {around(8,3.5).map(([x,z],i)=>z<2&&<group key={i} position={[x,0,z]}><mesh position={[0,.6,0]}><cylinderGeometry args={[.035,.055,1.2,6]}/><meshLambertMaterial color={wood}/></mesh><mesh position={[0,1.3,0]}><sphereGeometry args={[.12,12,10]}/><meshBasicMaterial color={mix(theme.accent,theme.text,.5)}/></mesh><group position={[0,1.3,0]}>{glowing(.62,.55)}</group></group>)}
  {/* the doorway to the community worlds, with the seed of life rising behind it */}
  <group position={[0,0,-3.35]}><group position={[0,.75,-.1]}>{glowing(2.5,.7)}</group>{[1.05,.88].map((r,i)=><mesh key={r} position={[0,.05,0]}><torusGeometry args={[r,.045-i*.015,6,32,Math.PI]}/><meshBasicMaterial color={theme.accent}/></mesh>)}<mesh position={[0,.05,-.04]}><circleGeometry args={[.86,24,0,Math.PI]}/><meshBasicMaterial color={theme.glow} transparent opacity={.55}/></mesh></group>
  {/* floor cushions and a low tea table */}
  {([[-2.7,-1.1,soft],[-2.95,-.2,leaf],[-2.75,.75,soft]] as const).map(([x,z,c])=><mesh key={z} position={[x,.12,z]} scale={[.36,.14,.36]}><sphereGeometry args={[1,14,8]}/><meshLambertMaterial color={c}/></mesh>)}
  <group position={[2.8,0,-.4]}><mesh position={[0,.32,0]}><cylinderGeometry args={[.45,.42,.07,20]}/><meshLambertMaterial color={wood}/></mesh><mesh position={[0,.16,0]}><cylinderGeometry args={[.08,.12,.32,8]}/><meshLambertMaterial color={wood}/></mesh><mesh position={[0,.46,0]}><sphereGeometry args={[.09,10,8]}/><meshBasicMaterial color={theme.text}/></mesh><group position={[0,.5,0]}>{glowing(.7,.5)}</group></group>
  {/* two young trees in pots */}
  {[-2.1,2.1].map(x=><group key={x} position={[x,0,-2.7]}><mesh position={[0,.16,0]}><cylinderGeometry args={[.22,.16,.32,10]}/><meshLambertMaterial color={soft}/></mesh><mesh position={[0,.6,0]}><cylinderGeometry args={[.035,.05,.6,6]}/><meshLambertMaterial color={wood}/></mesh>{([[0,1.12,0,.36],[-.25,.9,.05,.23],[.24,.95,-.04,.25]] as const).map(([lx,y,z,r])=><mesh key={lx} position={[lx,y,z]}><icosahedronGeometry args={[r,1]}/><meshLambertMaterial color={leaf} flatShading/></mesh>)}</group>)}
  {effects&&<points><bufferGeometry><bufferAttribute attach="attributes-position" args={[motes,3]}/></bufferGeometry><pointsMaterial color={theme.text} size={.035} transparent opacity={.8}/></points>}
 </group>;
}

export default function MyHome(){
 const {theme,ambient}=useInterfaceTheme();const {settings}=useSettings();const {model,loading,error,body}=useHumanAvatar();
 const {value}=useHigherSelf();const {data:progress}=useVerifiedProgress();
 const [phone,setPhone]=useState<PhoneApp|null>(null);
 const picking=body===null&&!model;
 const walk=useWalk({bounds:walkArea,enabled:!picking&&!phone});
 // A phone-sized screen is covered by the phone, so the room stops drawing behind it.
 const covered=phone!==null&&window.matchMedia('(max-width: 639px)').matches;
 const pill='flex min-h-11 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] bg-[color-mix(in_srgb,var(--pg-card)_85%,transparent)] px-4 text-sm font-medium text-[var(--pg-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';
 return <main className="relative bg-background">
  <div data-testid="home-room" className={(picking?'h-[44dvh] min-h-[320px] lg:mr-[26rem] lg:h-[calc(100dvh-3.5rem)]':'h-[calc(100dvh-10.35rem-env(safe-area-inset-bottom))] min-h-[480px] sm:h-[calc(100dvh-3.5rem)]')+' relative overflow-hidden bg-[radial-gradient(ellipse_90%_60%_at_50%_42%,color-mix(in_srgb,var(--pg-accent)_16%,var(--pg-glow)),var(--pg-card)_55%,var(--pg-bg))]'}>
   {/* Everything in the room moves over when the phone is out, so the phone covers none of it. */}
   <div className={'absolute inset-0'+(phone?' sm:right-[min(390px,60%)]':'')}>
   <div className="absolute inset-0" aria-label="Your home in 3D">
    <SceneSafe what="Your room"><Canvas dpr={Math.min(1,Math.sqrt(PIXELS/(window.innerWidth*window.innerHeight)))} frameloop={covered?'demand':'always'} camera={{position:[0,2.3,5],fov:42}} gl={{antialias:false,alpha:true,powerPreference:'low-power'}}>
     <hemisphereLight args={[theme.text,theme.glow,1.5]}/>
     <directionalLight position={[2.5,4.5,3]} intensity={1.8} color={theme.text}/>
     <Room theme={theme} effects={settings.backgroundEffects}/>
     {!picking&&<Suspense fallback={null}><Character appearance={value} position={walk.position} animated alive={ambient} evolution={progress?.verifiedXp??0}/></Suspense>}
     <FollowCamera target={walk.position} offset={[0,2.3,4.8]} height={.85}/>
    </Canvas></SceneSafe>
   </div>
   <header className={'pointer-events-none absolute inset-x-4 '+(picking?'top-4 sm:top-6':'top-20 sm:top-24')}>
    <p className="text-xs uppercase tracking-[.2em] text-primary"><span aria-hidden><Glyph e="🏠"/> </span>Playground · My room</p>
    <h2 className="text-3xl font-semibold" style={{fontFamily:'var(--pg-heading-font)'}}>{value.name?value.name+"'s room":'Your room'}</h2>
    <p className={'max-w-xs text-sm text-muted-foreground [text-shadow:0_1px_6px_var(--pg-bg),0_0_14px_var(--pg-bg)]'+(picking?' max-sm:hidden':'')}>Walk around. Your phone is in your pocket.</p>
   </header>
   {picking?<StandIns/>
    :<>
     <div className="absolute bottom-5 left-4"><Joystick onStep={walk.step}/></div>
     <div className="absolute bottom-5 right-4 flex flex-col items-stretch gap-2">
      <Link to="/enter/lemuria" className={pill}><span aria-hidden><Glyph e="🌎"/></span>Walk into Lemuria</Link>
      <Link to="/avatar" className={pill}><span aria-hidden><Glyph e="👤"/></span>My character</Link>
      <button type="button" onClick={()=>setPhone('evolve')} className={pill}><span aria-hidden><Glyph e="✨"/></span>Evolve</button>
      <button type="button" onClick={()=>setPhone('today')} className={pill+' !border-[var(--pg-accent)] !bg-[var(--pg-fill)] !text-[var(--pg-on-accent)]'}><span aria-hidden><Glyph e="📱"/></span>Phone <kbd className="hidden text-xs opacity-70 sm:inline">P</kbd></button>
     </div>
    </>}
   {loading&&<p role="status" className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-sm text-[var(--pg-accent)]">Summoning your character…</p>}
   </div>
   <PlaygroundPhone app={phone} onApp={setPhone}/>
  </div>
  {/* The choice has its own space: under the room on a phone, beside it on a wide screen. */}
  {picking&&<section aria-label="Choose your character" className="mx-auto max-w-xl space-y-3 p-4 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[26rem] lg:overflow-y-auto lg:p-6">
   <h3 className="text-xl" style={{fontFamily:'var(--pg-heading-font)'}}>Who will you be?</h3>
   <BodyChoice big/>
   <p className="text-xs text-muted-foreground">{error?'Your character could not load. You can still explore a world.':'Choose a character now, or explore without setting one up.'}</p>
   <Link to="/enter/lemuria" className={pill}>Explore a world as a guest</Link>
   <Link to="/progress" className={pill}>Evolve — choose your path</Link>
  </section>}
 </main>;
}

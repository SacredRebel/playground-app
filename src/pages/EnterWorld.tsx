// A community's world, full screen inside Playground, with the Playground bar on top (C-03 builds on this).
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {useHumanAvatar} from '../character';
import {characterCard,withCard} from '../character/card';
import {EmptyState,Page} from '../components/kit/Page';
import {PlaygroundPhone,type PhoneApp} from '../components/phone/PlaygroundPhone';
import {Glyph} from '../components/theme/Glyph';
import {useIdentity} from '../contexts/IdentityContext';
import {useHigherSelf} from '../hooks/useHigherSelf';
import {usePortableCard} from '../hooks/usePortableCard';
import {backend} from '../lib/playground/client';
import {FINANCE_PAGES} from '../lib/flags';
import {worldFor,WORLD_INPUT_PROTOCOL,acceptsWorldInputAck,type WorldInputRequest} from '../lib/playground/worlds';

export default function EnterWorld(){
 const {communityId=''}=useParams();const {session,loading}=useIdentity();
 const world=worldFor(communityId);
 if(!world)return <Page width="md" eyebrow="Worlds" title="No world to walk into" purpose="This community has not opened a world yet." emoji="🌎"><EmptyState emoji="🌎" title="Nothing to enter here"><Link className="underline" to="/explore">Explore communities</Link></EmptyState></Page>;
 // Wait for the account before building the card, so the world loads once, with the right colours.
 if(backend&&loading)return <p role="status" className="grid min-h-[100dvh] place-items-center">Opening your world…</p>;
 return <World key={(session?.user.id??'guest')+world.id} {...world}/>;
}

function World({id,name,url}:{id:string;name:string;url:string}){
 const {body}=useHumanAvatar();const {value,loading,signedIn,accountCharacter}=useHigherSelf();const navigate=useNavigate();
 // With consent, the world gets the account's own card (server-built, owner-only); otherwise this device's card.
 const wantsAccountCard=signedIn&&accountCharacter.consent&&accountCharacter.state==='available';
 const accountCard=usePortableCard(!loading&&wantsAccountCard);
 const cardReady=!loading&&(!wantsAccountCard||accountCard.done);
 const [phone,setPhone]=useState<PhoneApp|null>(null);
 // Pin the entry card for this visit; account changes remount World via the parent key.
 // Opening a phone or changing account preferences must not reload the running scene.
 const entrySrc=useRef<string|null>(null);
 if(cardReady&&!entrySrc.current)entrySrc.current=withCard(url,accountCard.card??characterCard({body,look:value}));
 const src=entrySrc.current??url;
 const ready=entrySrc.current!==null;
 const frame=useRef<HTMLIFrameElement>(null);
 const paused=phone!==null;
 const desired=useRef(paused);desired.current=paused;
 const requestPause=useRef<(()=>void)|null>(null);
 const [inputStatus,setInputStatus]=useState<'checking'|'paused'|'resumed'|'unconfirmed'>('checking');
 useEffect(()=>{
  if(!ready)return;
  const element=frame.current;if(!element)return;
  const origin=new URL(url).origin;
  let session=crypto.randomUUID(),seq=0,current:WorldInputRequest|null=null;
  let timeout:number|undefined;
  const clear=()=>{if(timeout!==undefined)window.clearTimeout(timeout);timeout=undefined};
  const send=()=>{
   clear();
   current={protocol:WORLD_INPUT_PROTOCOL,kind:'set',session,seq:++seq,paused:desired.current};
   setInputStatus('checking');
   element.contentWindow?.postMessage(current,origin);
   timeout=window.setTimeout(()=>setInputStatus('unconfirmed'),2500);
  };
  const receive=(event:MessageEvent)=>{
   if(!current||!acceptsWorldInputAck(event,origin,element.contentWindow,current))return;
   clear();setInputStatus(current.paused?'paused':'resumed');
  };
  const load=()=>{session=crypto.randomUUID();seq=0;send()};
  window.addEventListener('message',receive);element.addEventListener('load',load);
  requestPause.current=send;send();
  return()=>{clear();requestPause.current=null;window.removeEventListener('message',receive);element.removeEventListener('load',load)};
 },[ready,url]);
 useEffect(()=>{
  const element=frame.current;
  if(element){element.inert=paused;if(paused)element.blur()}
  requestPause.current?.();
 },[paused,ready]);
 const item='flex min-h-12 min-w-0 flex-col items-center justify-center rounded-2xl text-xs font-medium hover:bg-[color-mix(in_srgb,var(--pg-accent)_14%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';
 const label=(emoji:string,text:string)=><><span aria-hidden className="text-lg leading-none"><Glyph e={emoji}/></span>{text}</>;
 const title=/worlds$/i.test(name)?name:name+' Worlds';
 return <main className="fixed inset-0 flex flex-col bg-background text-foreground">
  <h1 className="sr-only">{title} inside Playground</h1>
  <nav aria-label="Playground bar" className="grid grid-cols-5 gap-1 border-b border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] bg-[radial-gradient(120%_200%_at_50%_0%,var(--pg-glow),var(--pg-card))] p-1 sm:mx-auto sm:mt-2 sm:w-[560px] sm:rounded-3xl sm:border">
   <Link to="/home" className={item}>{label('🏠','Home')}</Link>
   <button type="button" className={item} onClick={()=>setPhone('today')}>{label('📱','Phone')}</button>
   {FINANCE_PAGES&&<button type="button" className={item} onClick={()=>setPhone('wallet')}>{label('👛','Wallet')}</button>}
   <button type="button" className={item} onClick={()=>setPhone('missions')}>{label('🌱','Missions')}</button>
   <button type="button" className={item} onClick={()=>navigate('/node/'+id)}>{label('🚪','Leave')}</button>
  </nav>
  {/* Browsers do not tell a page that a frame was refused, so the way out is always on screen. */}
  <p className="text-center text-xs text-muted-foreground">{entrySrc.current&&accountCard.card?'Your account character came with you; your name and account stay in Playground.':'Character body handoff is a preview; sign-in and full appearance are separate.'} World not showing? <a className="inline-flex min-h-11 items-center underline" href={src} target="_blank" rel="noreferrer">Open {title} in a new tab</a></p>
  {!ready?<p role="status" className="grid flex-1 place-items-center">Opening your world…</p>
   :<iframe ref={frame} title={title} src={src} tabIndex={phone===null?0:-1} aria-hidden={phone!==null} className={'min-h-0 w-full flex-1 border-0 '+(phone!==null?'pointer-events-none':'')} referrerPolicy="no-referrer" allow="fullscreen"
     sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads"/>}
  <PlaygroundPhone app={phone} onApp={setPhone} inWorld worldInputNotice={inputStatus==='paused'?'Game confirmed movement is paused.':inputStatus==='unconfirmed'?'The game has not confirmed movement pause. Phone controls are available, but pause is unverified.':'Waiting for the game to confirm movement pause…'}/>
 </main>;
}

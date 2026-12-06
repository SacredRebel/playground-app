import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Box3,Mesh,MeshStandardMaterial,Vector3,LoadingManager,type Texture} from 'three';
import {defaultStockPreset,parseStockPreset,type StockPreset} from './stock-preset.mjs';
import type {PilotClip} from './avatar-pilot.mjs';
import {downloadStockAvatar} from './stock-avatars';
import {inspectAvatarGlb,MAX_AVATAR_BYTES} from './avatar-glb';
import {createDye,type Dye} from './dye';
import {fetchLook,type Look} from './outfits';
import {readCharacter,saveCharacter,isBody,type Body,type CharacterRecord} from './character-store';

type Model={gltf:GLTF;name:string;rigged:boolean;animations:string[];pilotFile?:File;stockId?:string;lookId?:string;dye?:Dye};
type State={
 model:Model|null;loading:boolean;error:string;
 // The saved choice of body: a stock human, the flat figure, or null before the first pick.
 body:Body|null;ensureBody:()=>void;chooseFigure:()=>void;
 importModel:(file:File)=>Promise<boolean>;importStock:(id:string)=>Promise<boolean>;loadLook:(look:Look)=>Promise<boolean>;clear:()=>void;
 previewAction:PilotClip;setPreviewAction:(action:PilotClip)=>void;
 stockPreset:StockPreset|null;setStockPreset:(preset:StockPreset)=>void;
 // Adopt a record from the host's account store. Ignored unless it is for the current owner.
 restore:(ownerId:string|null,record:CharacterRecord)=>void;
};
const Context=createContext<State|undefined>(undefined);
function disposeModel(m:Model|null){if(!m)return;m.dye?.dispose();const textures=new Set<Texture>();m.gltf.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){for(const value of Object.values(mat))if(value&&typeof value==='object'&&'isTexture'in value&&value.isTexture)textures.add(value as Texture);mat.dispose()}}});textures.forEach(t=>t.dispose())}

// `ownerId` is the host's account id (null = guest); a change of owner drops the loaded body.
export function HumanAvatarProvider({ownerId:uid,children}:{ownerId:string|null;children:ReactNode}){
 const [model,setModel]=useState<Model|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [stockPreset,setPreset]=useState<StockPreset|null>(null);
 const [saved,setSaved]=useState<{owner:string|null;record:CharacterRecord}>(()=>({owner:uid,record:readCharacter(uid)}));
 const record=saved.owner===uid?saved.record:readCharacter(uid);
 const [previewAction,setPreviewAction]=useState<PilotClip>('Idle');
 const generation=useRef(0),previous=useRef<Model|null>(null),owner=useRef(uid),download=useRef<AbortController|null>(null),attempted=useRef('');
 function remember(change:Partial<CharacterRecord>){const next={...readCharacter(uid),...change};saveCharacter(uid,next);setSaved({owner:uid,record:next})}
 function reset(){download.current?.abort();generation.current++;setModel(null);setPreset(null);setPreviewAction('Idle');setLoading(false);setError('')}
 useEffect(()=>{if(owner.current!==uid){owner.current=uid;attempted.current='';reset();setSaved({owner:uid,record:readCharacter(uid)})}},[uid]);
 useEffect(()=>{const old=previous.current;previous.current=model;if(old&&old!==model)disposeModel(old)},[model]);
 useEffect(()=>()=>{download.current?.abort();generation.current++;disposeModel(previous.current);previous.current=null},[]);

 // Removing a stock human goes back to the first pick; removing a private model goes back to the saved body.
 function clear(){if(model?.stockId)remember({body:null,preset:null});attempted.current='';reset()}
 function chooseFigure(){reset();remember({body:'figure'})}
 // Reserve the generation before fetching, so an older request can never replace a newer choice.
 async function fetchAndParse(get:(signal:AbortSignal)=>Promise<File>,stockId?:string,lookId?:string){
  download.current?.abort();const controller=new AbortController();download.current=controller;const request=++generation.current;setLoading(true);setError('');const timeout=setTimeout(()=>controller.abort(),30000);
  try{const file=await get(controller.signal);return request===generation.current&&await parseModel(file,request,stockId,lookId)}
  catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Stock model unavailable');return false}
  finally{clearTimeout(timeout);if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 const importStock=(id:string)=>fetchAndParse(signal=>downloadStockAvatar(id,signal),id);
 const loadLook=(look:Look)=>fetchAndParse(signal=>fetchLook(look,signal),undefined,look.id);
 async function importModel(file:File){download.current?.abort();const request=++generation.current;setLoading(true);setError('');return parseModel(file,request)}
 async function parseModel(file:File,request:number,stockId?:string,lookId?:string):Promise<boolean>{
  let candidate:Model|null=null;
  try{
   if(!file.name.toLowerCase().endsWith('.glb')||file.size>MAX_AVATAR_BYTES)throw Error('Choose a self-contained .glb file up to 20 MB.');
   const bytes=await file.arrayBuffer();inspectAvatarGlb(bytes);
   const manager=new LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('External model resources denied');return url});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
   candidate={gltf,name:file.name,rigged:false,animations:gltf.animations.map(a=>a.name),lookId,...(stockId?{pilotFile:file,stockId}:{})};
   let vertices=0,tooLarge=false;gltf.scene.traverse(o=>{if(o instanceof Mesh){vertices+=o.geometry.getAttribute('position')?.count??0;if('isSkinnedMesh'in o&&o.isSkinnedMesh)candidate!.rigged=true;for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(mat)){if(v&&typeof v==='object'&&'isTexture'in v&&v.isTexture){const t=v as Texture;const image=t.image as {width?:number;height?:number}|undefined;if((image?.width??0)>4096||(image?.height??0)>4096)tooLarge=true}}}});
   const size=new Box3().setFromObject(gltf.scene).getSize(new Vector3());
   if(tooLarge||vertices<1||vertices>250000||!Number.isFinite(size.y)||size.y<0.001)throw Error('Model is too large or has invalid geometry.');
   if(stockId){
    gltf.scene.traverse(object=>{
     if(!(object instanceof Mesh))return;
     for(const material of Array.isArray(object.material)?object.material:[object.material]){
      // Preserve PR35's nonmetallic correction on licensed stock skin/textile only.
      if(material instanceof MeshStandardMaterial)material.metalness=0;
     }
    });
    // A mask that fails to load costs the colours, never the body.
    candidate.dye=await createDye(gltf.scene).catch(()=>undefined);
   }
   if(request!==generation.current){disposeModel(candidate);return false}
   let preset=stockId?defaultStockPreset(stockId):null;
   // Persist only the accepted choice, together with the model it belongs to.
   if(stockId&&isBody(stockId)){const kept=readCharacter(uid).preset;if(kept?.stockId===stockId)preset=kept;remember({body:stockId})}
   setModel(candidate);setPreset(preset);setPreviewAction('Idle');candidate=null;return true;
  }catch(e){disposeModel(candidate);if(request===generation.current)setError(e instanceof Error?e.message:'Could not load 3D model.');return false}
  finally{if(request===generation.current)setLoading(false)}
 }
 function setStockPreset(preset:StockPreset){const next=parseStockPreset(preset);if(model?.stockId!==next.stockId||owner.current!==uid)throw Error('Load the matching stock avatar first');setPreset(next);remember({preset:next})}
 const restore=useCallback((ownerId:string|null,next:CharacterRecord)=>{
  if(ownerId!==uid||owner.current!==uid||!isBody(next.body))return;
  const cur=readCharacter(uid);
  if(cur.body===next.body&&JSON.stringify(cur.preset)===JSON.stringify(next.preset))return;
  const record:CharacterRecord={version:1,body:next.body,preset:next.preset?.stockId===next.body?next.preset:null};
  saveCharacter(uid,record);setSaved({owner:uid,record});
  // A different body reloads through ensureBody; the same body only takes the new proportions.
  const m=previous.current;
  if(m&&m.stockId===record.body){if(record.preset)setPreset(record.preset);return}
  // A private imported model on screen stays; the saved body applies when it is removed.
  if(m&&!m.stockId){attempted.current='';return}
  download.current?.abort();generation.current++;setModel(null);setPreset(null);setLoading(false);setError('');attempted.current='';
 },[uid]);
 // Called by whatever draws the character, so the 4-5 MB body downloads only where it is shown.
 function ensureBody(){
  const body=record.body,key=(uid??'')+':'+body;
  if(!body||body==='figure'||model||loading||attempted.current===key)return;
  attempted.current=key;void importStock(body);
 }
 const mine=owner.current===uid;
 return <Context.Provider value={{model:mine?model:null,loading,error,body:record.body,ensureBody,chooseFigure,importModel,importStock,loadLook,clear,previewAction,setPreviewAction,stockPreset:mine?stockPreset:null,setStockPreset,restore}}>{children}</Context.Provider>
}
export function useHumanAvatar(){const c=useContext(Context);if(!c)throw Error('HumanAvatarProvider missing');return c}

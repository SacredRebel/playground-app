import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Box3,Mesh,Vector3,LoadingManager,type Texture} from 'three';
import {useIdentity} from './IdentityContext';
import {buildHumanPilot} from '../lib/playground/human-pilot.mjs';
import {downloadStockAvatar} from '../lib/playground/stock-avatars';
import {inspectAvatarGlb,MAX_AVATAR_BYTES} from '../lib/playground/avatar-glb';
type Model={gltf:GLTF;name:string;rigged:boolean;animations:string[];pilotFile?:File};
type State={model:Model|null;loading:boolean;error:string;importModel:(file:File)=>Promise<void>;importStock:(id:string)=>Promise<void>;clear:()=>void;previewClip:string;setPreviewClip:(name:string)=>void};
const Context=createContext<State|undefined>(undefined);
function disposeModel(m:Model|null){if(!m)return;const textures=new Set<Texture>();m.gltf.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){for(const value of Object.values(mat))if(value&&typeof value==='object'&&'isTexture'in value&&value.isTexture)textures.add(value as Texture);mat.dispose()}}});textures.forEach(t=>t.dispose())}
export function HumanAvatarProvider({children}:{children:ReactNode}){
 const {session}=useIdentity();const uid=session?.user.id??null;
 const [model,setModel]=useState<Model|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [previewClip,setPreviewClip]=useState('Idle');
 const generation=useRef(0),previous=useRef<Model|null>(null),owner=useRef(uid),download=useRef<AbortController|null>(null);
 function clear(){setPreviewClip('Idle');download.current?.abort();generation.current++;setModel(null);setLoading(false);setError('')}
 useEffect(()=>{if(owner.current!==uid){owner.current=uid;clear()}},[uid]);
 useEffect(()=>{const old=previous.current;previous.current=model;if(old&&old!==model)disposeModel(old)},[model]);
 useEffect(()=>()=>{download.current?.abort();generation.current++;disposeModel(previous.current);previous.current=null},[]);
 async function importStock(id:string){
  download.current?.abort();const controller=new AbortController();download.current=controller;const request=++generation.current;setLoading(true);setError('');const timeout=setTimeout(()=>controller.abort(),30000);
  try{const pilot=id==='aarav-pilot';let file=await downloadStockAvatar(pilot?'aarav':id,controller.signal);if(pilot){const built=buildHumanPilot(new Uint8Array(await file.arrayBuffer()));file=new File([built.bytes.slice().buffer as ArrayBuffer],'higher-self-human-pilot.glb',{type:'model/gltf-binary'})}if(request===generation.current)await importModel(file,pilot)}catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Stock model unavailable')}finally{clearTimeout(timeout);if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 async function importModel(file:File,pilot=false){
  const request=++generation.current;setLoading(true);setError('');
  let candidate:Model|null=null;
  try{
   if(!file.name.toLowerCase().endsWith('.glb')||file.size>MAX_AVATAR_BYTES)throw Error('Choose a self-contained .glb file up to 20 MB.');
   const bytes=await file.arrayBuffer();inspectAvatarGlb(bytes);
   const manager=new LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('External model resources denied');return url});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
   candidate={gltf,name:file.name,rigged:false,animations:gltf.animations.map(a=>a.name),...(pilot?{pilotFile:file}:{})};
   let vertices=0,tooLarge=false;gltf.scene.traverse(o=>{if(o instanceof Mesh){vertices+=o.geometry.getAttribute('position')?.count??0;if('isSkinnedMesh'in o&&o.isSkinnedMesh)candidate!.rigged=true;for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(mat)){if(v&&typeof v==='object'&&'isTexture'in v&&v.isTexture){const t=v as Texture;const image=t.image as {width?:number;height?:number}|undefined;if((image?.width??0)>4096||(image?.height??0)>4096)tooLarge=true}}}});
   const size=new Box3().setFromObject(gltf.scene).getSize(new Vector3());
   if(tooLarge||vertices<1||vertices>250000||!Number.isFinite(size.y)||size.y<0.001)throw Error('Model is too large or has invalid geometry.');
   if(request!==generation.current){disposeModel(candidate);return}
   setPreviewClip('Idle');setModel(candidate);candidate=null;
  }catch(e){disposeModel(candidate);if(request===generation.current)setError(e instanceof Error?e.message:'Could not load 3D model.')}
  finally{if(request===generation.current)setLoading(false)}
 }
 return <Context.Provider value={{model:owner.current===uid?model:null,loading,error,importModel,importStock,clear,previewClip,setPreviewClip}}>{children}</Context.Provider>
}
export function useHumanAvatar(){const c=useContext(Context);if(!c)throw Error('HumanAvatarProvider missing');return c}

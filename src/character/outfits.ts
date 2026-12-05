// Generic looks: whole-body GLB outfits a community registers (Lemuria's linen lives in its own repo).
// Mechanism from lemuria-worlds avatar-pack/wardrobe.ts; no community assets here.
import {MAX_AVATAR_BYTES} from './avatar-glb';

export type Look={id:string;label:string;url:string};
export function readLook(storageKey:string,looks:readonly Look[]):Look|null{
 try{return looks.find(l=>l.id===localStorage.getItem(storageKey))??null}catch{return null}
}
export function saveLook(storageKey:string,id:string){
 try{localStorage.setItem(storageKey,id)}catch{/* storage unavailable: choice lasts for this visit */}
}
export async function fetchLook(look:Look,signal?:AbortSignal):Promise<File>{
 const res=await fetch(look.url,{signal,credentials:'omit'});
 if(!res.ok)throw Error('Avatar model unavailable');
 const bytes=await res.arrayBuffer();
 if(bytes.byteLength>MAX_AVATAR_BYTES)throw Error('Avatar model is larger than 20 MB');
 if(bytes.byteLength<4||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Avatar file is not a GLB (is Git LFS enabled on this deployment?)');
 return new File([bytes],look.url.split('/').pop()!,{type:'model/gltf-binary'});
}

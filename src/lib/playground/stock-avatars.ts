import {buildHumanPilot} from './avatar-pilot.mjs';
import manifest from '../../data/stock-human-avatars.v1.json';
import higherSelf from '../../data/higher-self-avatars.v1.json';
export const stockAvatars=manifest.assets;
// Prebuilt Higher Self bodies (linen wardrobe, jewellery, 13 clips) served same-origin; same integrity checks, no pilot rebuild.
export const higherSelfAvatars=higherSelf.assets;
const hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
async function readExact(r:Response,size:number){if(!r.ok||!r.body)throw Error('Stock model is unavailable.');const reader=r.body.getReader(),bytes=new Uint8Array(size);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>size){await reader.cancel();throw Error('Model size mismatch.')}bytes.set(value,offset);offset+=value.length}}finally{reader.releaseLock()}
 if(offset!==size)throw Error('Model size mismatch.');return bytes}
async function verify(bytes:Uint8Array,gitBlobSha:string,sha256:string){const prefix=new TextEncoder().encode('blob '+bytes.length+'\0'),blob=new Uint8Array(prefix.length+bytes.length);blob.set(prefix);blob.set(bytes,prefix.length);
 if(hex(await crypto.subtle.digest('SHA-1',blob))!==gitBlobSha)throw Error('Stock model integrity verification failed.');if(hex(await crypto.subtle.digest('SHA-256',bytes.buffer as ArrayBuffer))!==sha256)throw Error('Stock model SHA256 mismatch.')}
export async function downloadStockAvatar(id:string,signal?:AbortSignal):Promise<File>{
 const h=higherSelfAvatars.find(x=>x.id===id);
 if(h){const bytes=await readExact(await fetch(h.path,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal}),h.size);await verify(bytes,h.gitBlobSha,h.sha256);return new File([bytes.buffer as ArrayBuffer],h.name,{type:'model/gltf-binary'})}
 const a=stockAvatars.find(x=>x.id===id);if(!a)throw Error('Unknown stock character.');
 const r=await fetch(a.url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});if(!r.ok||!r.body)throw Error('Stock model is unavailable.');
 const reader=r.body.getReader(),bytes=new Uint8Array(a.size);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>a.size){await reader.cancel();throw Error('Model size mismatch.')}bytes.set(value,offset);offset+=value.length}}finally{reader.releaseLock()}
 if(offset!==a.size)throw Error('Model size mismatch.');
 const prefix=new TextEncoder().encode('blob '+a.size+'\0'),blob=new Uint8Array(prefix.length+bytes.length);blob.set(prefix);blob.set(bytes,prefix.length);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',blob))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==a.gitBlobSha)throw Error('Stock model integrity verification failed.');
 const strong=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');if(strong!==a.sha256)throw Error('Stock model SHA256 mismatch.');
 const pilot=buildHumanPilot(bytes);
 return new File([pilot.buffer as ArrayBuffer],a.name.replace(/\.glb$/i,'-pilot.glb'),{type:'model/gltf-binary'});
}

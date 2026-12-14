import {buildHumanPilot} from './avatar-pilot.mjs';
import manifest from './data/stock-human-avatars.v1.json';
export const stockAvatars=manifest.assets;
type StockAsset=(typeof stockAvatars)[number];
// Same-origin copy first (public/assets/stock-humans, same pinned bytes); the pinned upstream URL is the fallback.
export const localStockUrl=(a:StockAsset)=>import.meta.env.BASE_URL+'assets/stock-humans/'+a.name;
export async function downloadStockAvatar(id:string,signal?:AbortSignal):Promise<File>{
 const a=stockAvatars.find(x=>x.id===id);if(!a)throw Error('Unknown stock character.');
 let bytes:Uint8Array;
 try{bytes=await fetchVerified(a,localStockUrl(a),signal)}
 catch(e){if(signal?.aborted)throw e;bytes=await fetchVerified(a,a.url,signal)}
 const pilot=buildHumanPilot(bytes);
 return new File([pilot.buffer as ArrayBuffer],a.name.replace(/\.glb$/i,'-pilot.glb'),{type:'model/gltf-binary'});
}
async function fetchVerified(a:StockAsset,url:string,signal?:AbortSignal):Promise<Uint8Array>{
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});if(!r.ok||!r.body)throw Error('Stock model is unavailable.');
 const reader=r.body.getReader(),bytes=new Uint8Array(a.size);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>a.size){await reader.cancel();throw Error('Model size mismatch.')}bytes.set(value,offset);offset+=value.length}}finally{reader.releaseLock()}
 if(offset!==a.size)throw Error('Model size mismatch.');
 const prefix=new TextEncoder().encode('blob '+a.size+'\0'),blob=new Uint8Array(prefix.length+bytes.length);blob.set(prefix);blob.set(bytes,prefix.length);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',blob))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==a.gitBlobSha)throw Error('Stock model integrity verification failed.');
 const strong=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');if(strong!==a.sha256)throw Error('Stock model SHA256 mismatch.');
 return bytes;
}

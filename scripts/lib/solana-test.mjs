// Throwaway keys and transactions for tests. Written separately from the app's own builder on purpose.
import {createPrivateKey,createPublicKey,generateKeyPairSync,sign} from 'node:crypto';
import {encode58,decode58} from '../../supabase/functions/_shared/contribution-receipt.mjs';
const MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Pass a base64 PKCS#8 key only for a devnet test wallet that has never held anything of value.
export function newWallet(pkcs8){const key=pkcs8?createPrivateKey({key:Buffer.from(pkcs8,'base64'),type:'pkcs8',format:'der'}):generateKeyPairSync('ed25519').privateKey;return {address:encode58(createPublicKey(key).export({type:'spki',format:'der'}).subarray(-32)),sign:b=>sign(null,Buffer.from(b),key),secret:()=>key.export({type:'pkcs8',format:'der'}).toString('base64')}}
export async function rpc(url,method,params=[]){
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 const j=await r.json().catch(()=>({error:{message:'HTTP '+r.status}}));if(j.error)throw Error(method+': '+j.error.message);return j.result;
}
export async function fund(url,address,lamports){
 let last;for(let i=0;i<4;i++){try{const s=await rpc(url,'requestAirdrop',[address,lamports]);for(let n=0;n<40;n++){const v=(await rpc(url,'getBalance',[address,{commitment:'confirmed'}])).value;if(v>=lamports)return s;await sleep(1000)}}catch(e){last=e;await sleep(5000*(i+1))}}
 throw Error('FAUCET_REFUSED '+(last?.message??'no balance arrived'));
}
export async function sendMemo(url,wallet,memo){
 const {value}=await rpc(url,'getLatestBlockhash',[{commitment:'confirmed'}]),data=Buffer.from(memo),len=data.length<128?[data.length]:[data.length&127|128,data.length>>7];
 const msg=Buffer.concat([Buffer.from([1,0,1,2]),decode58(wallet.address),decode58(MEMO),decode58(value.blockhash),Buffer.from([1,1,1,0,...len]),data]);
 return rpc(url,'sendTransaction',[Buffer.concat([Buffer.from([1]),wallet.sign(msg),msg]).toString('base64'),{encoding:'base64',preflightCommitment:'confirmed'}]);
}
export async function finalized(url,signature){for(let i=0;i<90;i++){const s=(await rpc(url,'getSignatureStatuses',[[signature]])).value[0];if(s?.confirmationStatus==='finalized')return s;await sleep(1000)}throw Error('Not finalized in 90 s')}

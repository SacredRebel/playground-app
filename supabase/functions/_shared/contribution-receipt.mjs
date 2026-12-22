// Contribution receipt v1: the format, the issuer signature and the on-chain check.
// Pure WebCrypto + fetch, so the edge function, the tests and scripts/verify-contribution-receipt.mjs run the same code.
const MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const GENESIS={devnet:'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',mainnet:'5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'};
export const DEVNET_RPC='https://api.devnet.solana.com';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export const ADDRESS=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/,SIGNATURE=/^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
const utf8=s=>new TextEncoder().encode(s);
export function encode58(bytes){let n=0n,s='';for(const b of bytes)n=n*256n+BigInt(b);while(n){s=alphabet[Number(n%58n)]+s;n/=58n}for(const b of bytes){if(b)break;s='1'+s}return s}
export function decode58(s){let n=0n;const out=[];for(const c of s){const i=alphabet.indexOf(c);if(i<0)throw Error('Invalid base58');n=n*58n+BigInt(i)}while(n){out.unshift(Number(n&255n));n>>=8n}for(const c of s){if(c!=='1')break;out.unshift(0)}return new Uint8Array(out)}
const key32=s=>{const b=decode58(s);if(b.length!==32)throw Error('Invalid address');return b};
const toBase64Url=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromBase64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const newSalt=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');

// What the fingerprint seals. The chain only ever sees the hash; the member may share these fields to prove what it stands for.
export async function commitmentOf(p){
 if(!['devnet','localnet'].includes(p.network)||!ADDRESS.test(p.address)||!/^[a-f0-9]{64}$/.test(p.salt)||!/^[a-f0-9]{64}$/.test(p.evidenceDigest)||!/^[\w.-]{1,80}$/.test(p.missionId)||!Number.isInteger(p.version)||!Number.isInteger(p.xp))throw Error('Invalid receipt fields');
 const text=['playground-receipt:v1','network:'+p.network,'holder:'+p.address,'mission:'+p.missionId,'version:'+p.version,'xp:'+p.xp,'evidence:'+p.evidenceDigest,'verified:'+new Date(p.verifiedAt).toISOString(),'salt:'+p.salt].join('\n');
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',utf8(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
const issuerMessage=(network,address,commitment)=>utf8(['playground-receipt-issuer:v1',network,address,commitment].join('\n'));
export async function loadIssuer(pkcs8){
 const key=await crypto.subtle.importKey('pkcs8',fromBase64(pkcs8),{name:'Ed25519'},true,['sign']);
 return {key,address:encode58(fromBase64((await crypto.subtle.exportKey('jwk',key)).x))};
}
export async function issueMemo(issuer,network,address,commitment){
 const sig=new Uint8Array(await crypto.subtle.sign({name:'Ed25519'},issuer.key,issuerMessage(network,address,commitment)));
 return 'playground-receipt:v1:'+commitment+':'+toBase64Url(sig);
}
export async function memoIsFromIssuer(memo,issuerAddress,network,address){
 const m=/^playground-receipt:v1:([a-f0-9]{64}):([\w-]{86})$/.exec(memo);if(!m)return false;
 const key=await crypto.subtle.importKey('raw',key32(issuerAddress),{name:'Ed25519'},false,['verify']);
 return crypto.subtle.verify({name:'Ed25519'},key,fromBase64(m[2]),issuerMessage(network,address,m[1]));
}

async function rpc(url,method,params,fetcher){
 const r=await fetcher(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Solana RPC unavailable');const j=await r.json();if(j.error||!('result' in j))throw Error('Solana RPC unavailable');return j.result;
}
// The network is what the chain says it is, not what the URL is called.
export async function assertNetwork(url,network,fetcher=fetch){
 const g=await rpc(url,'getGenesisHash',[],fetcher);
 if(network==='devnet'?g!==GENESIS.devnet:network!=='localnet'||Object.values(GENESIS).includes(g))throw Error('Wrong Solana network');
}
// Finalized, successful, paid and signed by the holder, and carrying exactly this memo once.
export function checkTransaction(tx,signature,address,memo){
 const m=tx?.transaction?.message,keys=m?.accountKeys;
 if(!tx?.meta||tx.meta.err!==null)throw Error('Transaction failed on chain');
 if(tx.transaction.signatures?.[0]!==signature||!Number.isSafeInteger(tx.slot))throw Error('Transaction does not match');
 if(keys?.[0]?.pubkey!==address||keys[0].signer!==true)throw Error('Signed by a different wallet');
 const memos=(m.instructions??[]).filter(i=>i.programId===MEMO);
 if(memos.length!==1||memos[0].parsed!==memo)throw Error('Receipt memo does not match');
 return {signature,slot:tx.slot,blockTime:Number.isSafeInteger(tx.blockTime)?new Date(tx.blockTime*1000).toISOString():null};
}
// null means "not finalized yet". Without a signature it looks through the wallet's recent history, so a closed tab loses nothing.
export async function findReceipt({url,network,address,memo,signature},fetcher=fetch){
 await assertNetwork(url,network,fetcher);
 if(!signature){
  const recent=await rpc(url,'getSignaturesForAddress',[address,{limit:200,commitment:'finalized'}],fetcher);
  signature=recent.find(x=>x.err===null&&typeof x.memo==='string'&&x.memo.includes(memo))?.signature;if(!signature)return null;
 }
 if(!SIGNATURE.test(signature))throw Error('Invalid signature');
 const tx=await rpc(url,'getTransaction',[signature,{commitment:'finalized',encoding:'jsonParsed',maxSupportedTransactionVersion:0}],fetcher);
 return tx?checkTransaction(tx,signature,address,memo):null;
}

// Solana wallets through the Wallet Standard (Phantom, Solflare, Backpack and others announce themselves).
// Devnet only: the app builds the transaction with a devnet blockhash and sends it to devnet itself, so it cannot run on mainnet.
import {decodeBase58} from './devnet';
type Account={address:string;publicKey:Uint8Array;chains:readonly string[]};
type Feature=Record<string,(...a:unknown[])=>Promise<unknown>>;
export type SolanaWallet={name:string;chains:readonly string[];accounts:readonly Account[];features:Record<string,Feature>};
const MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const LOCAL=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/;
// A loopback validator is allowed for tests; anything else is the public devnet.
const override=import.meta.env.VITE_SOLANA_LOCAL_RPC||'';
const RPC=LOCAL.test(override)?override:'https://api.devnet.solana.com';

const found=new Map<string,SolanaWallet>(),listeners=new Set<()=>void>();let listening=false,snapshot:SolanaWallet[]=[];
function register(...wallets:SolanaWallet[]){
 for(const w of wallets)if(w?.features?.['standard:connect']&&w.features['solana:signMessage']&&w.chains?.some(c=>c.startsWith('solana:')))found.set(w.name,w);
 snapshot=[...found.values()];listeners.forEach(f=>f());
}
export const wallets=()=>snapshot;
export function subscribeWallets(f:()=>void){
 listeners.add(f);
 if(!listening){
  listening=true;const api=Object.freeze({register:(...w:SolanaWallet[])=>{register(...w);return()=>{}}});
  window.addEventListener('wallet-standard:register-wallet',e=>(e as CustomEvent<(a:typeof api)=>void>).detail(api));
  window.dispatchEvent(new CustomEvent('wallet-standard:app-ready',{detail:api}));
 }
 return()=>{listeners.delete(f)};
}
export async function connectWallet(w:SolanaWallet){
 const r=await w.features['standard:connect'].connect() as {accounts:readonly Account[]};
 const account=(r?.accounts??w.accounts).find(a=>a.chains.some(c=>c.startsWith('solana:')));
 if(!account)throw Error('No Solana account was shared');return account;
}
export async function signText(w:SolanaWallet,account:Account,message:Uint8Array){
 const [out]=await w.features['solana:signMessage'].signMessage({account,message}) as {signature:Uint8Array}[];return out.signature;
}

function encodeBase58(bytes:Uint8Array){const a='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let n=0n,s='';for(const b of bytes)n=n*256n+BigInt(b);while(n){s=a[Number(n%58n)]+s;n/=58n}for(const b of bytes){if(b)break;s='1'+s}return s}
const compact=(n:number)=>{const out:number[]=[];do{const b=n&127;n>>=7;out.push(n?b|128:b)}while(n);return out};
// One Memo instruction, signed and paid by the holder. No transfer and no other program.
export function memoTransaction(holder:string,blockhash:string,memo:string){
 const key=decodeBase58(holder),hash=decodeBase58(blockhash),data=new TextEncoder().encode(memo);
 if(key.length!==32||hash.length!==32)throw Error('Invalid address or blockhash');
 return Uint8Array.from([1,...new Uint8Array(64), 1,0,1, 2,...key,...decodeBase58(MEMO), ...hash, 1, 1, 1,0, ...compact(data.length),...data]);
}
async function rpc(method:string,params:unknown[]){
 const r=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
 const j=await r.json().catch(()=>null);
 if(!r.ok||!j||j.error){const m=String(j?.error?.message??'');throw Error(/debit an account|insufficient/i.test(m)?'This wallet needs a little devnet SOL for the network fee. It is free and has no value.':'Solana devnet did not accept this. Please try again.')}
 return j.result;
}
export async function sendMemo(w:SolanaWallet,account:Account,memo:string){
 const sign=w.features['solana:signTransaction'];if(!sign)throw Error(w.name+' cannot sign this kind of record.');
 const {value}=await rpc('getLatestBlockhash',[{commitment:'confirmed'}]);
 const [out]=await sign.signTransaction({account,transaction:memoTransaction(account.address,value.blockhash,memo),chain:'solana:devnet'}) as {signedTransaction:Uint8Array}[];
 const tx=out.signedTransaction;if(!tx||tx[0]<1||tx[0]>8||tx.length>1232)throw Error('The wallet returned an invalid transaction');
 await rpc('sendTransaction',[btoa(String.fromCharCode(...tx)),{encoding:'base64',preflightCommitment:'confirmed'}]);
 return encodeBase58(tx.slice(1,65));
}

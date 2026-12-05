// Devnet-only read adapter. No transaction, signing, private key or client-selected RPC.
const rpcUrl='https://api.devnet.solana.com';
async function rpc(method,params,fetcher){
 const res=await fetcher(rpcUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('RPC unavailable');const j=await res.json();
 if(j?.error||j?.id!==1||!j?.result||!Number.isSafeInteger(j.result.context?.slot)||j.result.context.slot<0)throw Error('RPC unavailable');
 return j.result;
}
const unavailable=()=>({status:'unavailable',source:'solana-devnet-rpc'});
export async function readDevnetHoldings(address,mint,fetcher=fetch){
 const sol=(async()=>{try{
  const r=await rpc('getBalance',[address,{commitment:'finalized'}],fetcher);
  if(!Number.isSafeInteger(r.value)||r.value<0)throw Error('Invalid balance');
  return {status:'read',source:'solana-devnet-rpc',baseUnits:String(r.value),decimals:9,slot:r.context.slot};
 }catch{return unavailable()}})();
 const token=(async()=>{if(!mint)return {status:'not_configured'};try{
  const r=await rpc('getTokenAccountsByOwner',[address,{mint},{encoding:'jsonParsed',commitment:'finalized'}],fetcher);
  if(!Array.isArray(r.value)||r.value.length>10000)throw Error('Invalid accounts');
  let amount=0n,decimals=null;const accounts=new Set();
  for(const a of r.value){
   const info=a?.account?.data?.parsed?.info,t=info?.tokenAmount;
   if(typeof a?.pubkey!=='string'||accounts.has(a.pubkey)||info?.owner!==address||info?.mint!==mint||typeof t?.amount!=='string'||!/^\d{1,20}$/.test(t.amount)||BigInt(t.amount)>18446744073709551615n||!Number.isInteger(t.decimals)||t.decimals<0||t.decimals>18||(decimals!==null&&decimals!==t.decimals))throw Error('Invalid accounts');
   accounts.add(a.pubkey);decimals=t.decimals;amount+=BigInt(t.amount);
  }
  return {status:'read',source:'solana-devnet-rpc',mint,baseUnits:amount.toString(),decimals,slot:r.context.slot};
 }catch{return {...unavailable(),mint}}})();
 const [s,t]=await Promise.all([sol,token]);
 return {sol:s,token:t,observedAt:new Date().toISOString()};
}

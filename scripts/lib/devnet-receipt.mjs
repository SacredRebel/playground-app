// Operator-only read-side verifier. It cannot sign, broadcast, settle a database record, or release a reservation.
export const DEVNET='https://api.devnet.solana.com';
const TOKEN='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const b58=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const amount=s=>{if(typeof s!=='string'||!/^([1-9][0-9]*|0)$/.test(s)||s.length>20)throw Error('Invalid base units');return BigInt(s)};
export function validatePlan(p){if(!p||p.network!=='devnet'||!['mint','signer','source','destination','recipient','blockhash'].every(k=>typeof p[k]==='string'&&b58.test(p[k]))||p.source===p.destination||p.signer===p.recipient||amount(p.amount)<=0n||!Number.isInteger(p.decimals)||p.decimals<0||p.decimals>9||typeof p.memo!=='string'||!/^playground-qa:[a-f0-9-]{36}$/.test(p.memo))throw Error('Invalid devnet transfer plan');return p}
export function verifyReceipt(plan,signature,status,tx){
 const p=validatePlan(plan);if(!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature))throw Error('Invalid signature');
 if(!status||status.confirmationStatus!=='finalized')return {state:'unknown',releaseAllowed:false};
 if(status.err!==null)return {state:'failed-needs-review',releaseAllowed:false};
 if(!tx||tx.meta?.err!==null||!Number.isSafeInteger(tx.slot)||tx.slot!==status.slot) return {state:'unknown',releaseAllowed:false};
 const m=tx.transaction?.message,keys=m?.accountKeys,ins=m?.instructions;
 if(tx.transaction?.signatures?.length!==1||tx.transaction.signatures[0]!==signature||m.recentBlockhash!==p.blockhash||!Array.isArray(keys)||keys[0]?.pubkey!==p.signer||keys.filter(k=>k.signer).length!==1||!keys[0].signer||!Array.isArray(ins)||ins.length!==2||!Array.isArray(tx.meta.innerInstructions)||tx.meta.innerInstructions.some(x=>x.instructions?.length))throw Error('Transaction differs from approved plan');
 const [transfer,memo]=ins,info=transfer.parsed?.info;
 if(transfer.programId!==TOKEN||transfer.parsed?.type!=='transferChecked'||info?.source!==p.source||info?.destination!==p.destination||info?.mint!==p.mint||info?.authority!==p.signer||info?.tokenAmount?.amount!==p.amount||info?.tokenAmount?.decimals!==p.decimals||memo.programId!==MEMO||memo.parsed!==p.memo)throw Error('Mint, recipient, amount or intent memo mismatch');
 const sourceIndex=keys.findIndex(k=>k.pubkey===p.source),destIndex=keys.findIndex(k=>k.pubkey===p.destination);
 const balance=(list,index,owner)=>{const entries=list?.filter(x=>x.accountIndex===index);if(index<0||entries?.length!==1||entries[0].mint!==p.mint||entries[0].owner!==owner||entries[0].uiTokenAmount?.decimals!==p.decimals)throw Error('Token account ownership or mint mismatch');return amount(entries[0].uiTokenAmount.amount)};
 if(balance(tx.meta.preTokenBalances,sourceIndex,p.signer)-balance(tx.meta.postTokenBalances,sourceIndex,p.signer)!==amount(p.amount)||balance(tx.meta.postTokenBalances,destIndex,p.recipient)-balance(tx.meta.preTokenBalances,destIndex,p.recipient)!==amount(p.amount))throw Error('Final balance changes do not match');
 return {state:'verified-finalized',signature,slot:tx.slot,releaseAllowed:false};
}
export async function readFinalizedReceipt(plan,signature,request=fetch){validatePlan(plan);if(!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature))throw Error('Invalid signature');async function rpc(method,params){const r=await request(DEVNET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Devnet RPC unavailable');const j=await r.json();if(j.error)throw Error('Devnet RPC rejected request');return j.result}const s=await rpc('getSignatureStatuses',[[signature],{searchTransactionHistory:true}]);const status=s?.value?.[0];if(!status||status.confirmationStatus!=='finalized'||status.err!==null)return verifyReceipt(plan,signature,status,null);const tx=await rpc('getTransaction',[signature,{commitment:'finalized',encoding:'jsonParsed',maxSupportedTransactionVersion:0}]);return verifyReceipt(plan,signature,status,tx)}

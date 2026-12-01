export const DEVNET_RPC='https://api.devnet.solana.com';
export function isSolanaAddress(value:string){return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)}
export async function getDevnetLamports(address:string):Promise<number>{
 if(!isSolanaAddress(address))throw Error('Invalid Solana public address');
 const r=await fetch(DEVNET_RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getBalance',params:[address,{commitment:'finalized'}]})});
 if(!r.ok)throw Error('Devnet RPC unavailable');const j=await r.json();if(j.error||!Number.isSafeInteger(j.result?.value)||j.result.value<0)throw Error('Balance unavailable');return j.result.value;
}
export function formatLamports(value:number){if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid balance');return (BigInt(value)/1000000000n).toString()+'.'+(BigInt(value)%1000000000n).toString().padStart(9,'0')}

// Independent check of a contribution receipt. Needs Node 22 and a Solana RPC: no Playground account, server or database.
// node scripts/verify-contribution-receipt.mjs <proof.json> --issuer <address> [--rpc <url>]
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {DEVNET_RPC,commitmentOf,findReceipt,memoIsFromIssuer} from '../supabase/functions/_shared/contribution-receipt.mjs';
const {values,positionals}=parseArgs({allowPositionals:true,options:{issuer:{type:'string'},rpc:{type:'string',default:DEVNET_RPC}}});
if(positionals.length!==1||!values.issuer){console.error('Usage: node scripts/verify-contribution-receipt.mjs <proof.json> --issuer <address> [--rpc <url>]');process.exit(64)}
try{
 const p=JSON.parse(await readFile(positionals[0],'utf8'));
 if(p.schema!=='playground-receipt:v1')throw Error('Not a Playground receipt proof');
 if(p.memo.split(':')[2]!==await commitmentOf(p))throw Error('The details do not match the sealed fingerprint');
 if(!await memoIsFromIssuer(p.memo,values.issuer,p.network,p.address))throw Error('Not issued by this Playground issuer');
 const found=await findReceipt({url:values.rpc,network:p.network,address:p.address,memo:p.memo,signature:p.signature});
 if(!found)throw Error('No finalized transaction found');
 console.log(JSON.stringify({valid:true,network:p.network,holder:p.address,mission:p.missionId,xp:p.xp,verifiedAt:p.verifiedAt,...found},null,1));
}catch(e){console.log(JSON.stringify({valid:false,reason:e.message}));process.exit(1)}

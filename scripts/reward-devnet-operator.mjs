// Dedicated operator only. No seed or private key input. No mainnet RPC. No automatic retries or broadcast.
import {readFile,writeFile} from 'node:fs/promises';import {createClient} from '@supabase/supabase-js';import {DEVNET,readFinalizedReceipt} from './lib/devnet-receipt.mjs';import {buildMessage,unsignedTransaction,checkSignedTransaction,messageHash,decode58} from './lib/devnet-message.mjs';
const [action,id,arg]=process.argv.slice(2),url=process.env.PLAYGROUND_QA_SUPABASE_URL,secret=process.env.PLAYGROUND_QA_SERVICE_ROLE_KEY;
if(!['prepare','register-signed','reconcile'].includes(action)||!id||!/^[0-9a-f-]{36}$/i.test(id))throw Error('Usage: reward-devnet-operator.mjs prepare|register-signed|reconcile <intent UUID> [file]');
if(!url||!secret||url!==process.env.CONFIRM_PLAYGROUND_QA_URL||!(url==='http://127.0.0.1:54321'||/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)))throw Error('Confirm dedicated Playground QA project; never Lemuria');
if(process.env.PLAYGROUND_QA_APPROVED!=='true')throw Error('Explicit operator QA approval required');
const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}}),check=r=>{if(r.error)throw Error('QA database operation rejected');return r.data};
const i=check(await db.from('reward_qa_intents').select('*').eq('id',id).single());if(i.mint!==process.env.PLAYGROUND_APPROVED_DEVNET_MINT)throw Error('Intent mint differs from approved devnet mint');
async function rpc(method,params){const r=await fetch(DEVNET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Devnet RPC unavailable');const j=await r.json();if(j.error)throw Error('Devnet RPC failed');return j.result}
const TOKEN='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
async function account(address){if(!address||decode58(address).length!==32)throw Error('Invalid public address');const r=await rpc('getAccountInfo',[address,{encoding:'jsonParsed',commitment:'finalized'}]);if(!r.value||r.value.owner!==TOKEN)throw Error('Expected classic SPL token account or mint');return r.value.data.parsed}
if(action==='prepare'){
 if(!arg)throw Error('Specify output JSON path; never overwrite an existing plan file');let plan=i.plan;
 if(i.state==='reserved'){const signer=process.env.PLAYGROUND_APPROVED_DEVNET_SIGNER,source=process.env.PLAYGROUND_DEVNET_SOURCE_TOKEN_ACCOUNT,destination=process.env.PLAYGROUND_DEVNET_DESTINATION_TOKEN_ACCOUNT;
 if(!signer||!source||!destination)throw Error('Approved signer and pre-existing token accounts required');
 const [mint,s,d]=await Promise.all([account(i.mint),account(source),account(destination)]);if(mint.type!=='mint'||s.type!=='account'||d.type!=='account'||s.info.mint!==i.mint||d.info.mint!==i.mint||s.info.owner!==signer||d.info.owner!==i.address||s.info.state!=='initialized'||d.info.state!=='initialized'||BigInt(s.info.tokenAmount.amount)<BigInt(i.amount))throw Error('Test token account ownership/funding mismatch');
 const block=await rpc('getLatestBlockhash',[{commitment:'finalized'}]);plan={network:'devnet',mint:i.mint,signer,source,destination,recipient:i.address,amount:String(i.amount),decimals:mint.info.decimals,blockhash:block.value.blockhash,lastValidBlockHeight:block.value.lastValidBlockHeight,memo:'playground-qa:'+id};
 const hash=messageHash(buildMessage(plan));check(await db.rpc('prepare_reward_qa',{p_intent:id,p_plan:plan,p_hash:hash}));
 }else if(i.state!=='prepared')throw Error('Intent not preparable');
 const hash=messageHash(buildMessage(plan));if(i.state==='prepared'&&hash!==i.message_hash)throw Error('Stored plan hash mismatch');
 await writeFile(arg,JSON.stringify({plan,messageHash:hash,unsignedTransactionBase64:unsignedTransaction(plan).toString('base64')},null,2),{flag:'wx',mode:0o600});
 console.log('Exact unsigned devnet plan written. External designated signer required. No broadcast.');
}else if(action==='register-signed'){
 if(!arg||!i.plan||!['prepared','submitted'].includes(i.state))throw Error('Prepared intent and externally signed base64 file required');
 if(i.plan.signer!==process.env.PLAYGROUND_APPROVED_DEVNET_SIGNER)throw Error('Wrong approved signer');
 const signed=Buffer.from((await readFile(arg,'utf8')).trim(),'base64'),proof=checkSignedTransaction(i.plan,signed);
 if(proof.hash!==i.message_hash)throw Error('Wrong approved message');
 check(await db.rpc('submit_reward_qa',{p_intent:id,p_hash:proof.hash,p_signature:proof.signature}));
 console.log(JSON.stringify({state:'registered-before-broadcast',signature:proof.signature,notice:'No broadcast performed. External authorized devnet signer may submit these exact bytes only.'}));
}else{
 if(!i.plan||!i.signature||!['submitted','finalized'].includes(i.state))throw Error('No registered signature; do not release or resend');
 const r=await readFinalizedReceipt(i.plan,i.signature);if(r.state==='verified-finalized')check(await db.rpc('finalize_reward_qa',{p_intent:id,p_signature:r.signature,p_slot:r.slot}));else process.exitCode=2;
 console.log(JSON.stringify(r));
}

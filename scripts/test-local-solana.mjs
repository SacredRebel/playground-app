// TEST ONLY: never use an external RPC, existing wallet, mint, funds or secrets.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {buildMessage,unsignedTransaction,checkSignedTransaction} from './lib/devnet-message.mjs';
import {verifyReceipt} from './lib/devnet-receipt.mjs';
assert.equal(process.env.PLAYGROUND_LOCAL_SOLANA_TEST,'1');
const rpc='http://127.0.0.1:8899';
const require=createRequire(resolve(process.env.PLAYGROUND_SOLANA_TEST_TOOLS,'package.json'));
const {Connection,Keypair,Transaction,LAMPORTS_PER_SOL}=require('@solana/web3.js');
const {createMint,createAccount,mintTo,getAccount}=require('@solana/spl-token');
const c=new Connection(rpc,'confirmed'),signer=Keypair.generate(),recipient=Keypair.generate();
const sig=await c.requestAirdrop(signer.publicKey,2*LAMPORTS_PER_SOL);
await c.confirmTransaction(sig,'confirmed');
const mint=await createMint(c,signer,signer.publicKey,null,6);
const source=await createAccount(c,signer,mint,signer.publicKey);
const destination=await createAccount(c,signer,mint,recipient.publicKey);
await mintTo(c,signer,mint,source,signer,100n);
const block=await c.getLatestBlockhash('confirmed');
const plan={network:'devnet',mint:mint.toBase58(),signer:signer.publicKey.toBase58(),source:source.toBase58(),destination:destination.toBase58(),recipient:recipient.publicKey.toBase58(),blockhash:block.blockhash,amount:'60',decimals:6,memo:'playground-qa:'+crypto.randomUUID()};
const tx=Transaction.from(unsignedTransaction(plan));
// Sign the exact constructor bytes, never let an SDK change the account order.
const {createPrivateKey,sign}=await import('node:crypto');
const msg=buildMessage(plan);
const privateKey=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(signer.secretKey.subarray(0,32))]),format:'der',type:'pkcs8'});
const signed=Buffer.concat([Buffer.from([1]),sign(null,msg,privateKey),msg]);
assert.ok(tx.instructions.length===2);
const proof=checkSignedTransaction(plan,signed);
assert.throws(()=>checkSignedTransaction({...plan,amount:'61'},signed));
const broken=Buffer.from(signed);broken[1]^=1;
assert.throws(()=>checkSignedTransaction(plan,broken));
const id=await c.sendRawTransaction(signed,{skipPreflight:false,maxRetries:0});
assert.equal(id,proof.signature);
const result=await c.confirmTransaction({...block,signature:id},'finalized');assert.equal(result.value.err,null);
const s=(await c.getSignatureStatuses([id],{searchTransactionHistory:true})).value[0];
const receipt=await c.getParsedTransaction(id,{commitment:'finalized',maxSupportedTransactionVersion:0});
// SDK returns PublicKey objects; normalize to the JSON-RPC shape used by the production verifier.
const actual=JSON.parse(JSON.stringify(receipt));
assert.equal(verifyReceipt(plan,id,s,actual).state,'verified-finalized');
assert.equal(verifyReceipt(plan,id,null,null).releaseAllowed,false);
assert.throws(()=>verifyReceipt({...plan,amount:'61'},id,s,actual));
assert.equal((await getAccount(c,source,'finalized')).amount,40n);
assert.equal((await getAccount(c,destination,'finalized')).amount,60n);
// Re-submitting identical bytes cannot create a new transfer. Reject or same signature are both acceptable.
try{assert.equal(await c.sendRawTransaction(signed,{skipPreflight:false,maxRetries:0}),id)}catch(e){if(e instanceof assert.AssertionError)throw e;}
assert.equal((await getAccount(c,destination,'finalized')).amount,60n);
console.log('PASS isolated Solana validator: exact signed bytes, classic SPL test mint, finalized receipt and balances, tamper rejection and identical-signature replay. NOT public devnet.');

// Contribution receipts end to end: disposable Supabase, the real edge function and a real Solana validator.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createClient} from '@supabase/supabase-js';
import {newWallet,fund,sendMemo,finalized} from './lib/solana-test.mjs';
const url=process.env.API_URL,chain=process.env.SOLANA_TEST_RPC,network=process.env.PLAYGROUND_RECEIPT_NETWORK;
assert.equal(url,'http://127.0.0.1:54321','disposable only');assert.ok(chain==='http://127.0.0.1:8899'&&network==='localnet');
const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),origin='http://127.0.0.1:8080';
const check=r=>{if(r.error)throw Error(r.error.message);return r.data},passed=[],ok=s=>{passed.push(s);console.log('PASS '+s)};
async function user(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user,l=check(await service.auth.admin.generateLink({type:'magiclink',email})),c=createClient(url,process.env.ANON_KEY,opts),s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return {c,id:u.id,token:s.access_token}}
const post=(fn,u,body,o=origin)=>fetch(url+'/functions/v1/'+fn,{method:'POST',headers:{...(u?{authorization:'Bearer '+u.token}:{authorization:'Bearer '+process.env.ANON_KEY}),apikey:process.env.ANON_KEY,origin:o,'content-type':'application/json'},body:JSON.stringify(body)}).then(async r=>({status:r.status,body:await r.json().catch(()=>null)}));
const receipt=(u,b,o)=>post('contribution-receipt',u,b,o);
async function link(u,w){const c=await post('wallet-proof',u,{action:'challenge',address:w.address});assert.equal(c.status,200);assert.equal((await post('wallet-proof',u,{action:'confirm',id:c.body.id,address:w.address,signature:w.sign(Buffer.from(c.body.message)).toString('base64')})).status,200)}
const steward=await user(),a=await user(),b=await user(),wa=newWallet(),wb=newWallet();
async function verified(u,mission){const i=check(await service.from('mission_instances').insert({mission_id:mission,version:1,participant:u.id,state:'verified',revision:1}).select('id').single());check(await service.from('verified_contributions').insert({instance_id:i.id,participant:u.id,mission_id:mission,version:1,reviewer:steward.id,evidence_digest:'e'.repeat(64),xp_award:10}));return i.id}
const ia=await verified(a,'energy-04'),ia2=await verified(a,'education-03'),ib=await verified(b,'energy-04');
await Promise.all([fund(chain,wa.address,1e9),fund(chain,wb.address,1e9)]);

assert.equal((await receipt(null,{action:'list'})).status,401);assert.equal((await receipt(a,{action:'list'},'https://evil.example')).status,403);ok('no session and foreign origin denied');
assert.equal((await receipt(a,{action:'prepare',instanceId:ia})).status,409);ok('no receipt without a linked wallet');
await link(a,wa);await link(b,wb);
assert.equal((await receipt(a,{action:'prepare',instanceId:ib})).status,404);assert.equal((await receipt(a,{action:'prepare',instanceId:crypto.randomUUID()})).status,404);ok('another member’s contribution and unknown work refused');
const [p1,p2]=await Promise.all([receipt(a,{action:'prepare',instanceId:ia}),receipt(a,{action:'prepare',instanceId:ia})]);assert.equal(p1.status,200,JSON.stringify(p1.body));assert.equal(p1.body.receipt.memo,p2.body.receipt.memo);const memo=p1.body.receipt.memo;ok('concurrent prepares return one receipt');
assert.equal((await receipt(a,{action:'confirm',instanceId:ia})).status,202);ok('nothing on chain stays pending');
const other=await sendMemo(chain,wb,memo),wrong=await sendMemo(chain,wa,'not the receipt');await Promise.all([finalized(chain,other),finalized(chain,wrong)]);
assert.equal((await receipt(a,{action:'confirm',instanceId:ia,signature:other})).status,422);assert.equal((await receipt(a,{action:'confirm',instanceId:ia,signature:wrong})).status,422);assert.equal((await receipt(a,{action:'confirm',instanceId:ia,signature:'1'.repeat(70)+'!'})).status,422);ok('copied memo from another wallet, wrong memo and malformed signature refused');
const sent=await sendMemo(chain,wa,memo);await finalized(chain,sent);
assert.equal((await receipt(b,{action:'confirm',instanceId:ia,signature:sent})).status,404);
const done=await receipt(a,{action:'confirm',instanceId:ia});assert.equal(done.status,200,JSON.stringify(done.body));assert.equal(done.body.receipt.state,'finalized');assert.equal(done.body.receipt.signature,sent);ok('lost signature recovered from chain history and finalized');
assert.deepEqual((await receipt(a,{action:'confirm',instanceId:ia,signature:other})).body.receipt.signature,sent);assert.equal((await receipt(a,{action:'prepare',instanceId:ia})).body.receipt.signature,sent);ok('a finalized receipt cannot be replaced');
const r2=(await receipt(a,{action:'prepare',instanceId:ia2})).body.receipt;assert.notEqual(r2.commitment,done.body.receipt.commitment);assert.equal((await receipt(a,{action:'confirm',instanceId:ia2,signature:sent})).status,422);ok('one transaction cannot prove two contributions');
const wa2=newWallet();await link(a,wa2);const moved=(await receipt(a,{action:'prepare',instanceId:ia2})).body.receipt;assert.equal(moved.address,wa2.address);assert.notEqual(moved.memo,r2.memo);assert.equal((await receipt(a,{action:'prepare',instanceId:ia})).body.receipt.address,wa.address);ok('changing wallet reissues only unfinished receipts');
assert.equal(check(await b.c.from('contribution_receipts').select('*').eq('instance_id',ia)).length,0);assert.ok((await a.c.from('contribution_receipts').update({state:'finalized'}).eq('instance_id',ia2)).error);assert.ok((await a.c.from('contribution_receipts').delete().eq('instance_id',ia)).error);
assert.ok((await a.c.rpc('finalize_contribution_receipt',{p_user:a.id,p_instance:ia2,p_commitment:moved.commitment,p_signature:sent,p_slot:1,p_block_time:null})).error);ok('members cannot read others’ receipts, write rows or call the server functions');
const before=check(await a.c.rpc('get_progress'));assert.equal(before.verifiedXp,20,JSON.stringify(before));ok('receipts add no XP');

const list=(await receipt(a,{action:'list'})).body,item=list.items.find(x=>x.instanceId===ia),r=item.receipt;
const proof={schema:'playground-receipt:v1',network:r.network,address:r.address,missionId:item.missionId,version:item.version,xp:item.xp,evidenceDigest:item.evidenceDigest,verifiedAt:item.verifiedAt,salt:r.salt,memo:r.memo,signature:r.signature,issuer:r.issuer};
mkdirSync('artifacts/eternal',{recursive:true});
function verify(p,issuer=list.issuer){writeFileSync('artifacts/eternal/proof.json',JSON.stringify(p));try{return JSON.parse(execFileSync('node',['scripts/verify-contribution-receipt.mjs','artifacts/eternal/proof.json','--issuer',issuer,'--rpc',chain],{encoding:'utf8'}))}catch(e){return JSON.parse(e.stdout)}}
assert.equal(verify({...proof,xp:9999}).valid,false);assert.equal(verify(proof,wb.address).valid,false);assert.equal(verify({...proof,signature:other}).valid,false);
const good=verify(proof);assert.equal(good.valid,true,JSON.stringify(good));ok('independent verifier accepts the proof and rejects changed XP, another issuer and another transaction');
check(await service.auth.admin.deleteUser(a.id));assert.equal(check(await service.from('contribution_receipts').select('instance_id').eq('user_id',a.id)).length,0);ok('account deletion removes the server record');
writeFileSync('artifacts/eternal/acceptance.json',JSON.stringify({commit:process.env.GITHUB_SHA,network,passed,verifier:good},null,1));
console.log('PASS contribution receipts: '+passed.length+' groups');

import assert from 'node:assert/strict';
import {readDevnetHoldings} from '../supabase/functions/_shared/devnet-holdings.mjs';
// Transport fixtures only; this test does NOT prove a real chain balance.
const address='fixture-owner',mint='fixture-mint',seen=[];
const fetcher=async(url,opts)=>{
 assert.equal(url,'https://api.devnet.solana.com');const q=JSON.parse(opts.body);seen.push(q);
 const result=q.method==='getBalance'?{context:{slot:123},value:42}:{context:{slot:124},value:[{pubkey:'a',account:{data:{parsed:{info:{owner:address,mint,tokenAmount:{amount:'9007199254740993',decimals:9}}}}}}]};
 return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result}));
};
const h=await readDevnetHoldings(address,mint,fetcher);
assert.equal(h.sol.baseUnits,'42');assert.equal(h.sol.slot,123);assert.equal(h.token.baseUnits,'9007199254740993');assert.equal(h.token.decimals,9);
assert.deepEqual(seen.map(x=>x.method).sort(),['getBalance','getTokenAccountsByOwner']);
assert.ok(seen.every(x=>x.params.at(-1).commitment==='finalized'));
const failed=await readDevnetHoldings(address,mint,async()=>{throw Error('offline')});
assert.equal(failed.sol.status,'unavailable');assert.equal(failed.token.status,'unavailable');assert.ok(!('baseUnits' in failed.sol));
const empty=await readDevnetHoldings(address,mint,async()=>new Response(JSON.stringify({id:1,result:{context:{slot:5},value:[]}})));
assert.equal(empty.sol.status,'unavailable');assert.equal(empty.token.baseUnits,'0');assert.equal(empty.token.decimals,null);
const disabled=await readDevnetHoldings(address,'',fetcher);assert.equal(disabled.token.status,'not_configured');
console.log('PASS devnet transport fixtures: finalized reads, exact units, unavailable vs zero and optional mint');


 // Additional malformed-response regressions: transport fixtures, never real balance evidence.
 const fixtureAccount=(overrides={})=>({pubkey:'fixture-account',account:{data:{parsed:{info:{owner:address,mint,tokenAmount:{amount:'7',decimals:9},...overrides}}}}});
 const validSol={context:{slot:5},value:42};
 const validToken={context:{slot:6},value:[fixtureAccount()]};
 const envelope=(result)=>({jsonrpc:'2.0',id:1,result});
 const scenarios=[
  ['HTTP failure','getBalance',null,503,'sol'],
  ['RPC error','getBalance',{jsonrpc:'2.0',id:1,error:{code:-1}},200,'sol'],
  ['mismatched request id','getBalance',{...envelope(validSol),id:2},200,'sol'],
  ['unsafe SOL integer','getBalance',envelope({...validSol,value:Number.MAX_SAFE_INTEGER+1}),200,'sol'],
  ['negative SOL','getBalance',envelope({...validSol,value:-1}),200,'sol'],
  ['invalid slot','getBalance',envelope({...validSol,context:{slot:-1}}),200,'sol'],
  ['duplicate token account','getTokenAccountsByOwner',envelope({...validToken,value:[fixtureAccount(),fixtureAccount()]}),200,'token'],
  ['wrong token owner','getTokenAccountsByOwner',envelope({...validToken,value:[fixtureAccount({owner:'outsider'})]}),200,'token'],
  ['wrong token mint','getTokenAccountsByOwner',envelope({...validToken,value:[fixtureAccount({mint:'other-mint'})]}),200,'token'],
  ['amount exceeds uint64','getTokenAccountsByOwner',envelope({...validToken,value:[fixtureAccount({tokenAmount:{amount:'18446744073709551616',decimals:9}})]}),200,'token'],
 ];
 for(const [name,method,payload,status,side] of scenarios){
  const result=await readDevnetHoldings(address,mint,async(_url,opts)=>{
   const request=JSON.parse(opts.body);
   return request.method===method?new Response(JSON.stringify(payload),{status}):new Response(JSON.stringify(envelope(request.method==='getBalance'?validSol:validToken)));
  });
  assert.equal(result[side].status,'unavailable',name);
  assert.ok(!('baseUnits' in result[side]),name+' must not fabricate zero');
  assert.equal(result[side==='sol'?'token':'sol'].status,'read',name+' must preserve the independent valid read');
 }
 console.log('PASS 10 malformed devnet response regressions: independent partial reads and no fabricated zero');

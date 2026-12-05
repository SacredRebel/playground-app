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

// MB-06: test the actual pinned Worlds event consumer, without changing its source.
// Node 22.16+; source path supplied by the caller. Only the two external imports are stubbed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {test} from 'node:test';

const pin='c33d3e48dca1d418dc6a1a600444a762e4a07fd2';
const file=process.env.MB06_WORLDS_CONSUMER;
assert.ok(file,'Set MB06_WORLDS_CONSUMER to the pinned community-card.ts source');
const bytes=await readFile(file);
assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),pin,'Unexpected Worlds source; review and pin a new revision before testing');
const source=bytes.toString('utf8');
const imports=["import card from '../../../community/lemuria.card.json';","import {playground} from './playground-auth';"];
for(const line of imports) assert.equal(source.split(line).length,2,'Expected exactly one import to stub');
let seq=0;
async function consumer(playground) {
  const key=`mb06-worlds-test-${++seq}`;
  globalThis[key]=playground;
  try {
    const code=stripTypeScriptTypes(source.replace(imports[0],'const card = {};').replace(imports[1],`const playground = globalThis[${JSON.stringify(key)}];`));
    return await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  } finally {delete globalThis[key];}
}
const now=Date.parse('2030-01-01T00:00:00Z');
const row=(over={})=>({id:'fixture-a',title:'Synthetic fixture only',summary:'',status:'published',startsAt:'2029-12-31T23:00:00Z',endsAt:'2030-01-01T01:00:00Z',format:'online',locationLabel:'Online',url:null,...over});
const {parsePublishedEvents:parse}=await consumer(null);
const strict=process.argv.includes('--strict');
if(strict) {
  // These assertions intentionally expose existing consumer defects. Do not mark them as pass/skip.
  test('reject zero-duration event',()=>assert.equal(parse([row({endsAt:'2030-01-01T01:00:00Z',startsAt:'2030-01-01T01:00:00Z'})],now).length,0));
  test('reject invalid stable identifier',()=>assert.equal(parse([row({id:'../other'})],now).length,0));
  test('reject duplicate identifiers',()=>assert.equal(new Set(parse([row(),row()],now).map(e=>e.id)).size,parse([row(),row()],now).length));
  test('reject event link for different ID',()=>assert.equal(parse([row({url:'/events/other'})],now)[0].url,null));
  test('reject timezone-free timestamp',()=>assert.equal(parse([row({startsAt:'2029-12-31T23:00:00'})],now).length,0));
  test('deterministic ID ordering on equal start',()=>assert.deepEqual(parse([row({id:'fixture-z'}),row()],now).map(e=>e.id),['fixture-a','fixture-z']));
} else {
  test('exact published active record',()=>assert.equal(parse([row()],now)[0].id,'fixture-a'));
  test('upcoming event remains discoverable',()=>assert.equal(parse([row({startsAt:'2030-01-01T00:30:00Z'})],now).length,1));
  test('expired boundary excluded',()=>assert.deepEqual(parse([row({endsAt:'2030-01-01T00:00:00Z'})],now),[]));
  test('draft excluded',()=>assert.deepEqual(parse([row({status:'draft'})],now),[]));
  test('cancelled excluded',()=>assert.deepEqual(parse([row({status:'cancelled'})],now),[]));
  test('reversed schedule excluded',()=>assert.deepEqual(parse([row({startsAt:'2030-01-02T00:00:00Z'})],now),[]));
  test('invalid date and format excluded',()=>assert.deepEqual(parse([row({startsAt:'invalid'}),row({format:'unknown'})],now),[]));
  test('empty result distinct from invalid response',()=>{assert.deepEqual(parse([],now),[]);assert.throws(()=>parse({},now),/Unexpected events response/);});
  test('all supported formats survive',()=>assert.deepEqual(parse(['online','in_world','in_person'].map((format,i)=>row({format,id:`format-${i}`})),now).map(e=>e.format),['online','in_world','in_person']));
  test('approved same-ID path and null path survive',()=>{assert.equal(parse([row({url:'/events/fixture-a'})],now)[0].url,'/events/fixture-a');assert.equal(parse([row()],now)[0].url,null);});
  test('external and traversal paths removed',()=>{for(const url of ['https://example.test/events/fixture-a','//example.test/events/fixture-a','/events/../other','/events/fixture-a?x=y']) assert.equal(parse([row({url})],now)[0].url,null);});
  test('private fields not copied into consumer output',()=>{const e=parse([row({attendeeCount:999,email:'synthetic@example.test'})],now)[0];assert.equal('attendeeCount' in e,false);assert.equal('email' in e,false);});
  test('server-sorted ties retain order and page bounded',()=>{const rows=Array.from({length:25},(_,i)=>row({id:`fixture-${String(i).padStart(2,'0')}`}));assert.deepEqual(parse(rows,now).map(e=>e.id),rows.slice(0,20).map(e=>e.id));});
  test('unconfigured client has honest state',async()=>assert.deepEqual(await (await consumer(null)).fetchPublishedEvents(),{state:'unconfigured'}));
  test('RPC uses exact existing name and argument',async()=>{const c=await consumer({rpc:async(name,args)=>{assert.equal(name,'community_events');assert.deepEqual(args,{p_node:'lemuria'});return {data:[],error:null};}});assert.deepEqual(await c.fetchPublishedEvents(),{state:'ready',events:[]});});
  test('custom node forwarded without changing contract',async()=>{const c=await consumer({rpc:async(name,args)=>{assert.deepEqual(args,{p_node:'fixture-other'});return {data:[],error:null};}});await c.fetchPublishedEvents('fixture-other');});
  test('missing RPC is unavailable, not successful empty',async()=>{for(const code of ['PGRST202','42883']) {const c=await consumer({rpc:async()=>({data:null,error:{code}})});assert.deepEqual(await c.fetchPublishedEvents(),{state:'unavailable'});}});
  test('permission failure not disguised as empty',async()=>{const c=await consumer({rpc:async()=>({data:null,error:{code:'42501'}})});await assert.rejects(c.fetchPublishedEvents(),/unavailable right now/);});
  test('malformed successful response raises error',async()=>{const c=await consumer({rpc:async()=>({data:{events:[]},error:null})});await assert.rejects(c.fetchPublishedEvents(),/Unexpected events response/);});
  test('transport exception propagates',async()=>{const c=await consumer({rpc:async()=>{throw Error('synthetic network error');}});await assert.rejects(c.fetchPublishedEvents(),/synthetic network error/);});
}

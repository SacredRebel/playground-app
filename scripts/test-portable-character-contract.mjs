// Read-only compatibility tests against the existing C-01 and Worlds parsers.
// Node 22: node --experimental-strip-types --test scripts/test-portable-character-contract.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {defaultStockPreset,parseStockPreset,stockIds,presetLimits} from '../src/character/stock-preset.mjs';
import {characterEntryLook as look} from './fixtures/mb03/character-entry.ts';
const body={v:1,body:'aarav',colors:{skin:'#b97a57',hair:'#33251d',outfit:'#176b5b',eyes:'#493525'},outfit:null,items:[]};
const fragment=v=>'#character='+Buffer.from(JSON.stringify(v)).toString('base64url');
const blob=async(path)=>{const bytes=await readFile(new URL(path,import.meta.url));return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
test('exact upstream sources',async()=>{
 assert.equal(await blob('../src/character/stock-preset.mjs'),'39dbb00a1f3b4d50fe63d2623a98b5c52945134d');
 assert.equal(await blob('./fixtures/mb03/character-entry.ts'),'7621fb6013425e177143004407e91ec089be8802');
});
for(const id of stockIds)test('roundtrip '+id,()=>assert.deepEqual(parseStockPreset(defaultStockPreset(id)),defaultStockPreset(id)));
for(const [k,[min,max]] of Object.entries(presetLimits))test('bounded '+k,()=>{
 const p=defaultStockPreset('aarav');for(const v of [min,max])assert.equal(parseStockPreset({...p,[k]:v})[k],v);
 for(const v of [min-.01,max+.01,String(min),null,NaN,Infinity,-Infinity,{},[]])assert.throws(()=>parseStockPreset({...p,[k]:v}));
});
test('preset version and private fields rejected',()=>{
 for(const v of [{version:2},{version:null},{stockId:'unknown'},{stockId:'figure'},{private_glb:'x'},{photo:'x'},{goals:['x']}])assert.throws(()=>parseStockPreset({...defaultStockPreset('aarav'),...v}));
});
test('missing and nested preset fields rejected',()=>{
 for(const k of Object.keys(defaultStockPreset('aarav'))){const p=defaultStockPreset('aarav');delete p[k];assert.throws(()=>parseStockPreset(p))}
 for(const p of [null,[],{},true,1,'x'])assert.throws(()=>parseStockPreset(p));
});
test('both stock bodies map to existing world looks',()=>{assert.equal(look(fragment(body)),'masculine');assert.equal(look(fragment({...body,body:'ananya'})),'feminine')});
test('legacy, unknown and future body/version fallback',()=>{
 for(const p of [{body:'figure'},{body:null},{body:'unknown'},{body:[]},{v:0},{v:2},{v:'1'}])assert.equal(look(fragment({...body,...p})),null);
});
test('invalid root shapes and fragments',()=>{
 for(const v of [null,[],true,1,'x',{}, {...body,items:null}])assert.equal(look(fragment(v)),null);
 for(const h of ['', '#character=', '#character=%%%', '#character='+ 'A'.repeat(4097), '#other='+fragment(body).slice(11),fragment(body)+'='])assert.equal(look(h),null);
});
test('exact nested color allowlist',()=>{
 for(const key of ['skin','hair','outfit','eyes']){const c={...body.colors};delete c[key];assert.equal(look(fragment({...body,colors:c})),null)}
 for(const color of ['x','#000','#00000000','javascript:1','#abcdef\n',{},[]])assert.equal(look(fragment({...body,colors:{...body.colors,skin:color}})),null);
 assert.equal(look(fragment({...body,colors:{...body.colors,eyes:null}})),'masculine');
 assert.equal(look(fragment({...body,colors:{...body.colors,eyes:'#ABCDEF'}})),'masculine'); // syntax only; backend palette narrower
 assert.equal(look(fragment({...body,colors:{...body.colors,photo:'x'}})),null);
});
test('no private top-level fields in portable fragment',()=>{
 for(const k of ['owner','user_id','character_id','name','email','access_token','refresh_token','photo','private_glb','goals','wallet_secret','stock_preset'])assert.equal(look(fragment({...body,[k]:'x'})),null);
});
test('equipment wire bounds and alphabet',()=>{
 for(const id of ['', 'a_b','a.b','A','a b','a\n','é','😀','x'.repeat(65),{},null]){
  assert.equal(look(fragment({...body,items:[id]})),null);
  if(id!==null)assert.equal(look(fragment({...body,outfit:id})),null);
 }
 assert.equal(look(fragment({...body,outfit:'x',items:['y']})),'masculine');
 assert.equal(look(fragment({...body,items:Array(33).fill('x')})),null);
});
test('maximum v1 portable packet stays within fragment budget',()=>{
 const card={...body,outfit:'a'.repeat(64),items:Array.from({length:32},(_,i)=>String(i).padStart(2,'0')+'b'.repeat(62))};
 assert.ok(fragment(card).length-11<=4096);assert.equal(look(fragment(card)),'masculine');
});
test('consumer is not entitlement or identity authority',()=>{
 // Deliberately record existing consumer behavior, not a new permission rule.
 assert.equal(look(fragment({...body,items:['unapproved-fixture']})),'masculine');
 assert.equal(look(fragment({...body,items:['duplicate','duplicate']})),'masculine');
 assert.equal(look(fragment({...body,outfit:'same',items:['same']})),'masculine');
});
test('repeat entry has no account or storage dependency',()=>{
 // Parser is pure; distinct cards resolve independently of prior entry.
 for(let i=0;i<50;i++){assert.equal(look(fragment(body)),'masculine');assert.equal(look(fragment({...body,body:'ananya'})),'feminine');assert.equal(look('#character=bad'),null)}
});

// Static regression for the dollar-quote corruption introduced by replacement-string escaping.
// This is deliberately not a substitute for parsing/executing the migration in PostgreSQL.
test('SQL function delimiters are balanced',async()=>{
 const sql=await readFile(new URL('../supabase/schema-drafts/portable-character.sql',import.meta.url),'utf8');
 const starts=sql.match(/\bas \$\$\s*$/gm)??[];
 const ends=sql.match(/^(?:end )?\$\$;\s*$/gm)??[];
 assert.equal(starts.length,4);assert.equal(ends.length,4);
 assert.equal((sql.match(/\$\$/g)??[]).length,8);
 assert.doesNotMatch(sql,/\bas \$\s*$|^(?:end )?\$;\s*$/m);
});

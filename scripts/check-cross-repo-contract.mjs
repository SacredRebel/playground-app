// Independent integration QA. Run: PG_ROOT=/path/to/playground WORLDS_ROOT=/path/to/worlds node --test scripts/check-cross-repo-contract.mjs
// Node 22.16+; no npm install, secrets, network or hosted writes. Source modules are stripped of TS only.
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
const pg=resolve(process.env.PG_ROOT??'playground'),world=resolve(process.env.WORLDS_ROOT??'worlds');
const temp=mkdtempSync(join(tmpdir(),'lemuria-contract-'));
after(()=>rmSync(temp,{recursive:true,force:true}));
function source(root,path){const b=readFileSync(join(root,path));console.log(path,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'));return b.toString('utf8')}
function moduleFile(name,s){writeFileSync(join(temp,name),s);return pathToFileURL(join(temp,name)).href}
const strip=s=>stripTypeScriptTypes(s,{mode:'strip'});
moduleFile('stock-preset.mjs',source(pg,'src/character/stock-preset.mjs'));
moduleFile('character-store.mjs',strip(source(pg,'src/character/character-store.ts')));
moduleFile('types.mjs',strip(source(pg,'src/character/types.ts')));
const producer=await import(moduleFile('card.mjs',strip(source(pg,'src/character/card.ts')).replace("'./character-store'","'./character-store.mjs'").replace("'./types'","'./types.mjs'")));
const consumer=await import(moduleFile('character-entry.mjs',strip(source(world,'app/src/plugs/character-entry.ts'))));
// Only the registry constant is injected; the acknowledgment functions are unchanged.
const registry=process.env.PG_WORLDS_URL??'https://lemuria-worlds.vercel.app';
const protocol=await import(moduleFile('worlds.mjs',strip(source(pg,'src/lib/playground/worlds.ts')).replace("import {LEMURIA_WORLDS_URL} from '../../data/communities';",'const LEMURIA_WORLDS_URL='+JSON.stringify(registry)+';')));
const {characterCard,encodeCard,withCard}=producer,{characterEntryLook}=consumer;
const look={skin:'#B57A55',hair:'#33251d',outfit:'#176b5b',style:{eyeColor:'#224466'}};
const card=characterCard({body:'aarav',look});
const fragment=v=>'#character='+Buffer.from(JSON.stringify(v)).toString('base64url');
const decode=v=>JSON.parse(Buffer.from(v,'base64url').toString());
const cases=[
 ['masculine producer → consumer',()=>assert.equal(characterEntryLook('#character='+encodeCard(card)),'masculine')],
 ['feminine producer → consumer',()=>assert.equal(characterEntryLook('#character='+encodeCard(characterCard({body:'ananya',look}))),'feminine')],
 ['figure fallback',()=>assert.equal(characterEntryLook(fragment(characterCard({body:'figure',look}))),null)],
 ['private filename does not travel',()=>assert.equal(characterCard({body:'private-face.glb',look}).body,null)],
 ['personal fields excluded',()=>assert.deepEqual(decode(encodeCard(characterCard({body:'aarav',look:{...look,email:'private@example.invalid',name:'Private',file:'private.glb'}}))),card)],
 ['invalid colors use defaults',()=>assert.deepEqual(characterCard({body:'aarav',look:{skin:'red',hair:'#xyzxyz',outfit:'url()',style:{eyeColor:'bad'}}}).colors,{skin:'#b97a57',hair:'#33251d',outfit:'#176b5b',eyes:null})],
 ['maximum item payload accepted by both',()=>{const c=characterCard({body:'aarav',look,itemIds:Array.from({length:40},(_,i)=>String(i).padStart(64,'a'))});assert.equal(c.items.length,32);assert.ok(encodeCard(c).length<=4096);assert.equal(characterEntryLook(fragment(c)),'masculine')}],
 ['unsafe item path stripped',()=>assert.deepEqual(characterCard({body:'aarav',look,itemIds:['../x','valid-id']}).items,['valid-id'])],
 ['extra receiver field rejected',()=>assert.equal(characterEntryLook(fragment({...card,email:'private@example.invalid'})),null)],
 ['unknown version rejected',()=>assert.equal(characterEntryLook(fragment({...card,v:2})),null)],
 ['extra nested color rejected',()=>assert.equal(characterEntryLook(fragment({...card,colors:{...card.colors,extra:'x'}})),null)],
 ['oversized fragment rejected',()=>assert.equal(characterEntryLook('#character='+'a'.repeat(4097)),null)],
 ['malformed JSON rejected',()=>assert.equal(characterEntryLook('#character=eA'),null)],
 ['wrong body rejected',()=>assert.equal(characterEntryLook(fragment({...card,body:'unknown'})),null)],
 ['portal card origin retained',()=>assert.equal(new URL(withCard(registry+'/portal',card)).origin,new URL(registry).origin)],
 ['portal pathname retained exactly',()=>assert.equal(new URL(withCard(registry+'/portal',card)).pathname,'/portal')],
 ['query values preserved',()=>assert.equal(new URL(withCard(registry+'/portal?chapter=7',card)).searchParams.get('chapter'),'7')],
 ['prior fragment replaced',()=>assert.equal(characterEntryLook(new URL(withCard(registry+'/portal#old',card)).hash),'masculine')],
 ['unknown world not framed',()=>assert.equal(protocol.worldFor('unknown'),null)],
 ['canonical portal selected',()=>assert.equal(protocol.worldFor('lemuria').url,registry.replace(/\/$/,'')+'/portal')],
];
const origin=new URL(registry).origin,frame={},req={protocol:protocol.WORLD_INPUT_PROTOCOL,kind:'set',session:'visit-1',seq:2,paused:true},ack={...req,kind:'ack'};
const accepts=(data,source=frame,from=origin,request=req)=>protocol.acceptsWorldInputAck({data,source,origin:from},origin,frame,request);
cases.push(
 ['correct pause ACK accepted',()=>assert.equal(accepts(ack),true)],
 ['different frame rejected',()=>assert.equal(accepts(ack,{}),false)],
 ['different origin rejected',()=>assert.equal(accepts(ack,frame,'https://untrusted.example'),false)],
 ['stale session rejected',()=>assert.equal(accepts({...ack,session:'old'}),false)],
 ['stale sequence rejected',()=>assert.equal(accepts({...ack,seq:1}),false)],
 ['wrong paused value rejected',()=>assert.equal(accepts({...ack,paused:false}),false)],
 ['extra token field rejected',()=>assert.equal(accepts({...ack,token:'unexpected'}),false)],
 ['old pause cannot confirm resume',()=>assert.equal(accepts(ack,frame,origin,{...req,seq:3,paused:false}),false)],
 ['current resume confirmed',()=>assert.equal(accepts({...ack,seq:3,paused:false},frame,origin,{...req,seq:3,paused:false}),true)]);
for(const [name,run] of cases)test(name,run);

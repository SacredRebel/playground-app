// Lemuria game saves on the disposable stack: real Auth sessions, real RLS, and the shipped client engine.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import {createGameSync,newGame,parseResume,parseRooms} from '../src/lib/playground/game-save.ts';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321','disposable only');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),client=()=>createClient(url,process.env.ANON_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data},id=()=>crypto.randomUUID(),users=[];
const sql=q=>execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-Atc',q],{encoding:'utf8'}).trim();
async function session(email){const c=client(),l=ok(await service.auth.admin.generateLink({type:'magiclink',email}));const s=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return {c,s,id:s.user.id}}
async function account(){const email='saves-'+id()+'@example.com',u=ok(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);return {...await session(email),email}}
const at=(x,rooms=[])=>{const g=newGame('village');g.position={x,y:0.5,z:-3.25};g.orientation={heading:270,pitch:-5};if(rooms.length)g.progress.places['farm-stand']={entered:true,rooms};return g};
const dev1=id(),dev2=id();
const put=(u,o={})=>u.c.rpc('lemuria_save_game_v1',{p_owner:u.id,p_slot:'auto',p_write:id(),p_expected:-1,p_save:at(1),p_device:dev1,...o});
const code=async(p,want,why)=>{const r=await p;assert.equal(r.error?.code,want,why+': '+JSON.stringify(r.error??r.data));return r};
const heads=async u=>ok(await u.c.from('lemuria_game_saves_v1').select('slot,revision,save').order('slot'));
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,v),removeItem:k=>void m.delete(k)}};
const sync=(u,storage,deviceId,rpc)=>createGameSync({owner:u.id,storage,deviceId,rpc:rpc??((n,a)=>u.c.rpc(n,a)),currentUser:async()=>(await u.c.auth.getSession()).data.session?.user.id??null,quietMs:1e6,maxMs:1e6});
try{
 const a=await account(),b=await account(),guest=client();
 // --- contract, idempotency, concurrency
 const w=id(),first=ok(await put(a,{p_write:w}));assert.equal(first.status,'saved');assert.equal(first.current.revision,0);assert.deepEqual(first.current.save,at(1));
 const again=ok(await put(a,{p_write:w}));assert.equal(again.replayed,true);assert.equal(again.current.revision,0,'retry does not save twice');
 await code(put(a,{p_write:w,p_save:at(2)}),'22023','an id cannot carry a different save');
 const race=(await Promise.all([10,11,12,13].map(x=>put(a,{p_expected:0,p_save:at(x),p_device:x%2?dev2:dev1})))).map(ok);
 assert.equal(race.filter(r=>r.status==='saved').length,1,'exactly one of four simultaneous writers wins');
 const winner=race.find(r=>r.status==='saved').current;assert.equal(winner.revision,1);
 for(const r of race.filter(r=>r.status==='conflict'))assert.deepEqual(r.current,winner,'losers receive the winning save');
 assert.deepEqual((await heads(a)).map(h=>[h.slot,h.revision,h.save.position.x]),[['auto',1,winner.save.position.x]]);
 console.log('PASS save contract, exact retry, one winner under concurrency, stale writers get the current save');

 // --- malformed requests change nothing
 const g=at(1),bad=[null,{},[],'x',{...g,version:2},{...g,xp:100},{...g,destination:'moon'},{...g,world:'../../etc'},{...g,position:null},{...g,position:{x:'1',y:0,z:0}},{...g,position:{x:1e9,y:0,z:0}},{...g,orientation:{heading:-1,pitch:0}},
  {...g,progress:{...g.progress,tokens:5}},{...g,progress:{...g.progress,stewardship:-1}},{...g,progress:{...g.progress,garden:{north:3,middle:0,south:0}}},{...g,progress:{...g.progress,activities:{garden:{round:5,attempts:1}}}},
  {...g,progress:{...g.progress,activities:null}},{...g,progress:{...g.progress,places:{'farm-stand':{entered:true,rooms:['<script>']}}}},{...g,progress:{...g.progress,journey:{...g.progress.journey,worlds:Array.from({length:33},(_,i)=>'w'+i)}}},
  {...g,progress:{...g.progress,places:Object.fromEntries(Array.from({length:60},(_,i)=>['p'+i,{entered:true,rooms:Array.from({length:32},(_,j)=>'Room '+j+' '+'x'.repeat(40))}]))}}];
 for(const p_save of bad)await code(put(a,{p_expected:1,p_save}),'22023','malformed '+JSON.stringify(p_save).slice(0,80));
 for(const o of [{p_slot:'manual-4'},{p_slot:null},{p_write:null},{p_device:null},{p_expected:null},{p_expected:-2}])await code(put(a,{p_expected:1,...o}),'22023','bad argument '+JSON.stringify(o));
 assert.ok((await put(a,{p_write:'not-a-uuid'})).error);assert.equal((await heads(a))[0].revision,1);
 console.log('PASS '+(bad.length+7)+' malformed requests refused without a write');

 // --- isolation and unauthorized access
 for(const fn of ['lemuria_resume_v1','lemuria_rooms_v1'])assert.ok((await guest.rpc(fn)).error,'guest '+fn);
 assert.ok((await guest.rpc('lemuria_save_game_v1',{p_owner:a.id,p_slot:'auto',p_write:id(),p_expected:1,p_save:at(9),p_device:dev1})).error);
 for(const t of ['lemuria_game_saves_v1','lemuria_game_save_history_v1']){
  assert.ok((await guest.from(t).select('*')).error,'guest read '+t);assert.deepEqual(ok(await b.c.from(t).select('*').eq('owner_id',a.id)),[]);
  assert.ok((await a.c.from(t).delete().eq('owner_id',a.id)).error,'no direct delete '+t);
 }
 assert.ok((await a.c.from('lemuria_game_saves_v1').update({revision:99}).eq('owner_id',a.id)).error,'no direct update');
 assert.ok((await b.c.from('lemuria_game_saves_v1').insert({owner_id:b.id,slot:'auto',revision:0,save:at(1),write_id:id(),device_id:dev1})).error,'no direct insert');
 await code(b.c.rpc('lemuria_save_game_v1',{p_owner:a.id,p_slot:'auto',p_write:id(),p_expected:1,p_save:at(66),p_device:dev2}),'42501','B cannot save for A');
 await code(b.c.rpc('lemuria_clear_game_v1',{p_owner:a.id,p_slot:'auto',p_write:id(),p_expected:1,p_device:dev2}),'42501','B cannot clear A');
 await code(b.c.rpc('lemuria_restore_game_v1',{p_owner:a.id,p_slot:'auto',p_revision:0,p_write:id(),p_expected:1,p_device:dev2}),'22023','B cannot see A recovery points');
 assert.equal((await heads(a))[0].save.position.x,winner.save.position.x);
 console.log('PASS guests, other accounts and direct table writes denied; A unchanged');

 // --- manual slots, recovery point, start over
 const m1=ok(await put(a,{p_slot:'manual-1',p_save:at(20,['Living hall'])}));ok(await put(a,{p_slot:'manual-1',p_expected:0,p_save:at(21)}));
 const history=ok(await a.c.from('lemuria_game_save_history_v1').select('slot,revision,save').eq('slot','manual-1'));assert.deepEqual(history,[{slot:'manual-1',revision:0,save:m1.current.save}]);
 const rw=id(),restore=()=>a.c.rpc('lemuria_restore_game_v1',{p_owner:a.id,p_slot:'manual-1',p_revision:0,p_write:rw,p_expected:1,p_device:dev1});
 const restored=ok(await restore());assert.equal(restored.current.revision,2,'restoring is a new save, not a rewind');assert.deepEqual(restored.current.save,m1.current.save);assert.equal(ok(await restore()).replayed,true);
 const cleared=ok(await a.c.rpc('lemuria_clear_game_v1',{p_owner:a.id,p_slot:'manual-1',p_write:id(),p_expected:2,p_device:dev1}));assert.equal(cleared.current.save,null);assert.equal(cleared.current.revision,3);
 assert.deepEqual(ok(await a.c.from('lemuria_game_save_history_v1').select('revision').eq('slot','manual-1')),[],'clearing removes recovery points');
 assert.equal(ok(await put(a,{p_slot:'manual-1'})).status,'conflict','a cleared slot never reuses revision numbers');
 console.log('PASS manual slots, recovery points, restore and start over');

 // --- the shipped engine on two devices, with an interrupted answer
 const c=await account(),phone={...await session(c.email)},desk=memory(),pocket=memory();
 let lose=true;const flaky=async(n,p)=>{const r=await c.c.rpc(n,p);if(n==='lemuria_save_game_v1'&&lose){lose=false;throw Error('connection dropped after the server saved')}return r};
 const one=sync(c,desk,dev1,flaky);await one.open();assert.ok(one.update(at(3,['Kitchen'])));await one.flush();assert.equal(one.status.state,'offline');one.stop();
 const one2=sync(c,desk,dev1);const r1=await one2.open();assert.equal(r1.saves[0].revision,0,'interrupted write landed once');assert.deepEqual(r1.saves[0].save,at(3,['Kitchen']));
 const two=sync(phone,pocket,dev2);assert.deepEqual((await two.open()).saves[0].save,at(3,['Kitchen']),'second device continues');
 two.update(at(4,['Kitchen','Loft']));await two.flush();one2.update(at(5,['Kitchen','Porch']));await one2.flush();
 const merged=(await heads(c))[0].save;assert.equal(merged.position.x,5);assert.deepEqual(merged.progress.places['farm-stand'].rooms.toSorted(),['Kitchen','Loft','Porch']);assert.equal(one2.status.merged,true);
 console.log('PASS engine: interrupted write recovered once, second device continues, stale save merged');

 // --- save → logout → login → resume, with profile, avatar and membership; no XP from play
 ok(await c.c.from('profiles').upsert({id:c.id,display_name:'Fixture traveller'}));
 ok(await c.c.from('higher_selves').insert({user_id:c.id,name:'Fixture',path:'earth',skin:'#b97a57',hair:'#33251d',outfit:'#176b5b',stock_body:'ananya'}));
 ok(await c.c.rpc('join_community',{p_node:'lemuria'}));
 const last=at(6,['Kitchen','Loft','Porch']);last.progress.garden={north:2,middle:1,south:0};last.progress.activities.water={round:3,attempts:4};last.progress.stewardship=2;
 one2.update(last);assert.equal(await one2.close(),true);const oldToken=c.s.access_token;ok(await c.c.auth.signOut({scope:'global'}));
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+oldToken}}});
 await code(stale.rpc('lemuria_resume_v1'),'42501','signed-out token cannot resume');assert.deepEqual(ok(await stale.from('lemuria_game_saves_v1').select('*')),[]);
 await code(stale.rpc('lemuria_save_game_v1',{p_owner:c.id,p_slot:'auto',p_write:id(),p_expected:0,p_save:at(1),p_device:dev1}),'42501','signed-out token cannot save');
 const back=await session(c.email),resumed=await sync({...back},memory(),id()).open();
 assert.deepEqual(resumed.saves.find(s=>s.slot==='auto').save,last);assert.equal(resumed.displayName,'Fixture traveller');assert.equal(resumed.member,true);assert.equal(resumed.character.body,'ananya');
 assert.deepEqual(resumed.missions,{accepted:0,verified:0});assert.equal(ok(await back.c.rpc('get_progress')).verifiedXp,0,'play never awards XP');
 console.log('PASS save, logout, login, resume with profile, avatar, membership and full progress; zero XP');

 // --- L09: room grants are read-only, private, and follow revocation
 assert.deepEqual(resumed.rooms,[]);const room='l63:'+id().slice(0,8);assert.match(b.id,/^[0-9a-f-]{36}$/);
 sql(`insert into playground_private.world_room_members(room,user_id,alias) values('${room}','${b.id}','Fixture B')`);
 try{
  const rooms=async u=>parseRooms(ok(await u.c.rpc('lemuria_rooms_v1')));
  assert.deepEqual(await rooms(b),[{room,alias:'Fixture B',activeElsewhere:false}]);assert.deepEqual(await rooms(a),[]);
  assert.ok((await a.c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}})).error,'no grant, no room');
  ok(await b.c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}}));assert.equal((await rooms(b))[0].activeElsewhere,false,'own session');
  const b2=await session(b.email);assert.equal((await rooms(b2))[0].activeElsewhere,true);
  assert.ok((await b2.c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}})).error,'one live presence per account');
  ok(await b.c.auth.signOut({scope:'local'}));assert.equal((await rooms(b2))[0].activeElsewhere,false,'logout ends presence');ok(await b2.c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}}));
  sql(`update playground_private.world_room_members set active=false where room='${room}'`);assert.deepEqual(await rooms(b2),[]);assert.ok((await b2.c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}})).error);
 }finally{sql(`delete from playground_private.world_room_members where room='${room}'`)}
 console.log('PASS room grants, single live presence, logout and revocation');

 // --- rate limit per account, then deletion
 const d=await account(),e=await account();let limited=null,n=0;
 for(let i=0;i<40&&!limited;i++){const r=await put(d,{p_expected:i-1,p_save:at(i)});if(r.error)limited=r;else n++}
 assert.equal(limited?.error.code,'PT429');assert.equal(limited.status,429);assert.equal(n,30);assert.equal((await heads(d))[0].revision,29);
 assert.equal(ok(await put(e)).status,'saved','another account is not slowed down');
 assert.ok(ok(await d.c.from('lemuria_game_save_history_v1').select('revision')).length<=10);
 ok(await d.c.rpc('delete_my_account'));users.splice(users.indexOf(d.id),1);
 for(const t of ['lemuria_game_saves_v1','lemuria_game_save_history_v1'])assert.deepEqual(ok(await service.from(t).select('owner_id').eq('owner_id',d.id)),[]);
 assert.equal((await heads(e)).length,1);
 console.log('PASS 30 saves a minute per account (HTTP 429), bounded history, account deletion removes saves');
}finally{for(const u of users)await service.auth.admin.deleteUser(u)}

import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return{id:u.id,c,s,email}}
const a=await account(),b=await account(),outsider=await account(),revoked=await account(),room='lemuria-sanctuary',id=crypto.randomUUID();
function sql(query){execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-c',query],{stdio:'pipe'})}
try{for(const x of [a,b])assert.match(x.id,/^[0-9a-f-]{36}$/i);sql("insert into playground_private.world_room_members(room,user_id,alias) values('lemuria-sanctuary','"+a.id+"','Fixture A'),('lemuria-sanctuary','"+b.id+"','Fixture B')");
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const call=(c,action,data={},targetRoom=room)=>c.rpc('playground_world_action',{p_room:targetRoom,p_action:action,p_data:data});
 const step=async(c,x,z)=>{await pause(260);return check(await call(c,'poll',{x,z}))};
 const advance=(stage)=>({p_room:room,p_challenge:'food-garden',p_expected:stage});
 assert.ok((await call(guest,'poll',{x:0,z:0})).error);assert.ok((await call(outsider.c,'poll',{x:0,z:0})).error);
 assert.ok((await outsider.c.rpc('coop_read',{p_room:room})).error);assert.ok((await guest.rpc('coop_read',{p_room:room})).error);assert.ok((await a.c.rpc('coop_advance',advance(0))).error);
 // Walk through the unified authority, not directly seeded positions.
 for(const c of [a.c,b.c]){for(let i=0;i<8;i++){const s=await step(c,-5,-4);if(s.position.x===-5&&s.position.z===-4)break;} }
 assert.equal(check(await a.c.rpc('coop_advance',advance(0))).find(x=>x.id==='food-garden').stage,1);
 assert.ok((await a.c.rpc('coop_advance',advance(1))).error);assert.ok((await b.c.rpc('coop_advance',advance(0))).error);
 assert.equal(check(await b.c.rpc('coop_advance',advance(1))).find(x=>x.id==='food-garden').stage,2);
 assert.equal(check(await a.c.rpc('coop_advance',advance(2))).find(x=>x.id==='food-garden').stage,3);
 assert.ok((await a.c.rpc('coop_advance',advance(3))).error);
 sql("delete from playground_private.social_room_members; update playground_private.coop_projects set stage=0,last_actor=null;");
 assert.ok((await call(a.c,'poll',{x:99,z:0})).error);
 const first=await step(a.c,0,-1);assert.deepEqual(first.peers,[]);
 const peer=(await step(b.c,1,0)).peers[0];assert.equal(peer.name,'Fixture A');assert.equal(peer.z,-1);assert.notEqual(peer.id,a.id);assert.ok(!JSON.stringify(peer).includes(a.id));
 const seen=await step(a.c,0,-1);assert.equal(seen.peers[0].x,1);assert.equal(seen.peers[0].name,'Fixture B');
 check(await call(b.c,'leave'));assert.deepEqual((await step(a.c,0,-1)).peers,[]);await step(b.c,1,0);
 // Retired entry points must be denied to every client, including approved users.
 const msg={p_room:room,p_id:id,p_body:'Fixture text only'};
 for(const c of [guest,a.c,b.c,outsider.c]){for(const [rpc,args] of [['world_room_read',{p_room:room}],['world_room_send',msg],['world_room_step',{p_room:room,p_x:0,p_z:0}],['world_room_leave',{p_room:room}]])assert.ok((await c.rpc(rpc,args)).error);}
 const payload={id,text:'Fixture text only',scope:'room'};
 await pause(260);
 assert.ok((await call(a.c,'chat',{text:payload.text,scope:payload.scope})).error,'missing stable retry ID denied');
 assert.ok((await call(a.c,'chat',{...payload,id:'not-a-uuid'})).error,'invalid retry ID denied');
 for(const blank of ['   ','\t\n',' \r\n\t ']){
   assert.equal((await call(a.c,'chat',{id:crypto.randomUUID(),text:blank,scope:'room'})).error?.message,'Invalid or rate-limited chat');
 }
 check(await call(a.c,'chat',payload));await pause(260);check(await call(a.c,'chat',payload));
 await pause(260);assert.ok((await call(a.c,'chat',{...payload,text:'Changed retry body'})).error,'same sender cannot reuse ID with changed body');
 assert.ok((await call(a.c,'chat',{...payload,scope:'nearby'})).error,'same sender cannot reuse ID with changed scope');
 assert.ok((await call(a.c,'chat',{...payload,id:crypto.randomUUID()})).error);
 await pause(260);assert.ok((await call(b.c,'chat',{...payload,text:'Spoof'})).error);
 assert.ok((await call(b.c,'chat',payload)).error,'another account cannot replay the identical payload and ID');
 const lines=(await step(b.c,1,0)).lines;assert.equal(lines.filter(l=>l.text===payload.text).length,1);assert.equal(lines.find(l=>l.text===payload.text).name,'Fixture A');assert.ok(!JSON.stringify(lines).includes(a.id));
 // A fourth authenticated account was genuinely admitted and then revoked.
 sql("insert into playground_private.world_room_members(room,user_id,alias) values ('lemuria-sanctuary','"+revoked.id+"','Fixture Revoked'),('b11:fixture','"+a.id+"','Fixture A other room')");
 const admitted=check(await call(revoked.c,'poll',{x:0,z:0}));
 assert.equal(admitted.alias,'Fixture Revoked');
 sql("update playground_private.world_room_members set active=false where user_id='"+revoked.id+"'");
 for(const [action,data] of [['poll',{x:0,z:0}],['chat',{id:crypto.randomUUID(),text:'forged',scope:'room'}],['leave',{}],['block',{target:peer.id}],['report',{target:peer.id,reason:'forged'}]]) {
   assert.ok((await call(revoked.c,action,data)).error,'revoked '+action);
   assert.ok((await call(outsider.c,action,data)).error,'outsider '+action);
 }
 assert.ok((await outsider.c.rpc('coop_read',{p_room:room})).error);
 assert.ok((await revoked.c.rpc('coop_read',{p_room:room})).error);
 assert.ok((await call(a.c,'poll',{x:0,z:0},'b11:fixture')).error,'cannot occupy two rooms');
 assert.ok((await call(b.c,'poll',{x:0,z:0},'b11:fixture')).error,'second room grant required');
 const beforeSwitch=await step(a.c,0,-1);
 assert.ok(!beforeSwitch.peers.some(p=>p.name==='Fixture Revoked'));
 assert.equal(beforeSwitch.lines.find(l=>l.text===payload.text).messageId,payload.id);
 await pause(260);
 for(const bad of [{id:null,text:'bad',scope:'room'},{id:12,text:'bad',scope:'room'},{id:crypto.randomUUID(),text:{bad:1},scope:'room'},{id:crypto.randomUUID(),text:'x'.repeat(281),scope:'room'}]) {
   assert.ok((await call(a.c,'chat',bad)).error,'malformed payload');
 }
 assert.ok((await call(a.c,'voice_invite',{target:peer.id})).error,'online voice must stay unavailable');
 check(await call(a.c,'leave'));
 const other=check(await call(a.c,'poll',{x:0,z:0},'b11:fixture'));
 assert.equal(other.alias,'Fixture A other room');
 assert.deepEqual(other.peers,[]);assert.deepEqual(other.lines,[]);
 await pause(260);assert.ok((await call(a.c,'chat',payload,'b11:fixture')).error,'same account cannot reuse message ID in another room');
 assert.deepEqual((await step(b.c,1,0)).peers,[]);
 check(await call(a.c,'leave',{},'b11:fixture'));
 await step(a.c,0,0);
 // Deterministically expire the peer heartbeat (no wall-clock sleep or direct client writes).
 sql("update playground_private.social_room_members set seen=clock_timestamp()-interval '16 seconds' where room='lemuria-sanctuary' and uid='"+b.id+"'");
 assert.ok(!(await step(a.c,0,0)).peers.some(p=>p.name==='Fixture B'));
 assert.ok((await call(b.c,'chat',{id:crypto.randomUUID(),text:'expired',scope:'room'})).error);
 const reconnected=await step(b.c,8,7);
 assert.ok(Math.hypot(reconnected.position.x,reconnected.position.z)<=1.000001,'expired presence restarts at origin');
 // Distinct sessions for the same account must never control the same active presence.
 const second= createClient(url,process.env.ANON_KEY,opts);
 const secondLink=check(await service.auth.admin.generateLink({type:'magiclink',email:b.email}));
 const secondSession=check(await second.auth.verifyOtp({type:'email',token_hash:secondLink.properties.hashed_token})).session;
 assert.equal(secondSession.user.id,b.id);
 assert.notEqual(secondSession.access_token,b.s.access_token);
 await pause(260);
 assert.ok((await call(second,'poll',{x:0,z:0})).error,'second session cannot seize live presence');
 check(await call(second,'leave')); // valid account, wrong originating session: must be a no-op.
 assert.ok((await step(a.c,0,0)).peers.some(p=>p.name==='Fixture B'),'other session leave cannot erase active presence');
 // Expire only the old heartbeat, then let the second session become authoritative.
 sql("update playground_private.social_room_members set seen=clock_timestamp()-interval '16 seconds' where room='lemuria-sanctuary' and uid='"+b.id+"'");
 const newPresence=await step(second,0,0);
 assert.equal(newPresence.alias,'Fixture B');
 assert.ok((await call(b.c,'poll',{x:0,z:0})).error,'previous session cannot seize new presence');
 assert.ok((await call(b.c,'chat',{id:crypto.randomUUID(),text:'Old session message',scope:'room'})).error);
 check(await call(b.c,'leave'));
 assert.ok((await step(a.c,0,0)).peers.some(p=>p.name==='Fixture B'),'old cleanup cannot erase new presence');
 // Restore original session for all existing moderation/revocation tests.
 check(await call(second,'leave'));
 await pause(260);
 await step(b.c,0,0);
 check(await second.auth.signOut({scope:'local'}));
 // Moderation is room-scoped and the authenticated sender never supplies the actor.
 const bAlias=(await step(a.c,0,0)).peers.find(p=>p.name==='Fixture B').id;
 await pause(260);
 assert.ok((await call(a.c,'report',{target:b.id,reason:'invalid raw identity'})).error);
 for(const blank of ['   ','\t\n',' \r\n\t ']){
   assert.equal((await call(a.c,'report',{target:bAlias,reason:blank})).error?.message,'Invalid or rate-limited report');
 }
 check(await call(a.c,'report',{target:bAlias,reason:'Fixture report'}));
 await pause(260);assert.ok((await call(a.c,'report',{target:bAlias,reason:'repeated'})).error);
 // Leave the existing logout/revocation/relogin test intact.
 sql("update playground_private.world_room_members set active=false where user_id='"+b.id+"'");
 assert.ok((await call(b.c,'poll',{x:1,z:0})).error);assert.deepEqual((await step(a.c,0,-1)).peers,[]);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.s.access_token}}});check(await a.c.auth.signOut({scope:'global'}));assert.ok((await call(stale,'poll',{x:0,z:0})).error);assert.ok((await stale.rpc('playground_connect_action',{p_action:'list',p_data:{}})).error);assert.ok((await stale.rpc('playground_shared_world_action',{p_action:'list',p_data:{}})).error);assert.ok((await stale.rpc('coop_advance',advance(0))).error);
 sql("update playground_private.world_room_members set active=true where user_id='"+b.id+"'");await pause(300);const afterLogout=check(await call(b.c,'poll',{x:0,z:0}));assert.equal(afterLogout.peers.length,0,'revoked session disappears immediately');
 const login=check(await service.auth.admin.generateLink({type:'magiclink',email:a.email}));check(await a.c.auth.verifyOtp({type:'email',token_hash:login.properties.hashed_token}));const rejoined=await step(a.c,0,0);assert.equal(rejoined.alias,'Fixture A');assert.ok(rejoined.peers.some(p=>p.name==='Fixture B'));assert.ok((await call(stale,'poll',{x:0,z:0})).error);
 // Block is bilateral for visibility and delivery, including previously received text.
 const currentBAlias=rejoined.peers.find(p=>p.name==='Fixture B').id;
 const visibleBeforeBlock=await step(b.c,0,0);
 assert.ok(visibleBeforeBlock.peers.some(p=>p.name==='Fixture A'),'both peers visible before block');
 assert.ok(visibleBeforeBlock.lines.some(l=>l.messageId===payload.id),'historical message actually visible before block');
 await pause(260);
 check(await call(a.c,'block',{target:currentBAlias}));
 const hiddenFromA=await step(a.c,0,0),hiddenFromB=await step(b.c,0,0);
 assert.ok(!hiddenFromA.peers.some(p=>p.name==='Fixture B'),'block hides target presence');
 assert.ok(!hiddenFromB.peers.some(p=>p.name==='Fixture A'),'block hides blocker presence');
 assert.ok(!hiddenFromB.lines.some(l=>l.messageId===payload.id),'block hides previously delivered messages');
 const fromA={id:crypto.randomUUID(),text:'Blocked sender fixture A',scope:'room'};
 const fromB={id:crypto.randomUUID(),text:'Blocked sender fixture B',scope:'room'};
 await pause(260);
 check(await call(a.c,'chat',fromA));
 check(await call(b.c,'chat',fromB));
 const viewA=await step(a.c,0,0),viewB=await step(b.c,0,0);
 assert.ok(viewA.lines.some(l=>l.messageId===fromA.id),'sender retains own message');
 assert.ok(viewB.lines.some(l=>l.messageId===fromB.id),'sender retains own message');
 assert.ok(!viewA.lines.some(l=>l.messageId===fromB.id),'blocked target cannot deliver text to blocker');
 assert.ok(!viewB.lines.some(l=>l.messageId===fromA.id),'blocker cannot deliver text to blocked target');
 // Exercise the existing account-before-room lock under actual concurrent RPCs.
 check(await call(a.c,'leave'));
 await pause(300);
 for(let attempt=0;attempt<3;attempt++){
   const destinations=[room,'b11:fixture'];
   const race=await Promise.all(destinations.map(target=>call(a.c,'poll',{x:0,z:0},target)));
   assert.equal(race.filter(r=>!r.error).length,1,'simultaneous cross-room join must admit exactly one room');
   const winner=race.findIndex(r=>!r.error),loser=1-winner;
   assert.match(race[loser].error.message,/Leave the previous world first/,'loser denied by account room authority');
   check(await call(a.c,'leave',{},destinations[loser]));
   await pause(260);
   assert.ok((await call(a.c,'poll',{x:0,z:0},destinations[loser])).error,'losing-room leave is not a switch');
   check(await call(a.c,'leave',{},destinations[winner]));
   await pause(260);
   const switched=check(await call(a.c,'poll',{x:0,z:0},destinations[loser]));
   assert.equal(switched.alias,destinations[loser]===room?'Fixture A':'Fixture A other room');
   check(await call(a.c,'leave',{},destinations[loser]));
   await pause(260);
 }
 console.log('PASS B-11 concurrent cross-room admission and originating-room leave');
 // Two genuinely separate accounts in different rooms submit the same UUID.
 check(await call(a.c,'poll',{x:0,z:0},'b11:fixture'));
 await step(b.c,0,0);
 await pause(1100);
 const collisionId=crypto.randomUUID();
 const collisionPayloads=[{id:collisionId,text:'First room collision fixture',scope:'room'},{id:collisionId,text:'Second room collision fixture',scope:'room'}];
 const collision=await Promise.all([call(a.c,'chat',collisionPayloads[0],'b11:fixture'),call(b.c,'chat',collisionPayloads[1],room)]);
 assert.equal(collision.filter(x=>!x.error).length,1,'global retry UUID may be accepted once only');
 const collisionWinner=collision.findIndex(x=>!x.error),collisionLoser=1-collisionWinner;
 assert.equal(collision[collisionLoser].error.message,'Message unavailable','collision denial cannot reveal another room or DB constraint');
 await pause(260);
 const collisionA=check(await call(a.c,'poll',{x:0,z:0},'b11:fixture')),collisionB=await step(b.c,0,0);
 const collisionViews=[collisionA,collisionB];
 assert.equal(collisionViews[collisionWinner].lines.filter(l=>l.messageId===collisionId).length,1);
 assert.ok(!collisionViews[collisionLoser].lines.some(l=>l.messageId===collisionId),'other room never sees winning payload');
 check(await call(a.c,'leave',{},'b11:fixture'));
 console.log('PASS B-11 concurrent cross-account cross-room retry UUID collision');
 console.log('PASS four independent Auth accounts, bounded movement, scoped exact-once message IDs, malformed payload denial, cross-room isolation, expired presence, scoped reports, bilateral block privacy, coop, logout and rejoin');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

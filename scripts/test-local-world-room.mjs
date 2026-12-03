import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return{id:u.id,c,s,email}}
const a=await account(),b=await account(),outsider=await account(),room='lemuria-sanctuary',id=crypto.randomUUID();
function sql(query){execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-c',query],{stdio:'pipe'})}
try{for(const x of [a,b])assert.match(x.id,/^[0-9a-f-]{36}$/i);sql("insert into playground_private.world_room_members(room,user_id,alias) values('lemuria-sanctuary','"+a.id+"','Fixture A'),('lemuria-sanctuary','"+b.id+"','Fixture B')");
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const call=(c,action,data={})=>c.rpc('playground_world_action',{p_room:room,p_action:action,p_data:data});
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
 await pause(260);check(await call(a.c,'chat',payload));await pause(260);check(await call(a.c,'chat',payload));
 assert.ok((await call(a.c,'chat',{...payload,id:crypto.randomUUID()})).error);
 await pause(260);assert.ok((await call(b.c,'chat',{...payload,text:'Spoof'})).error);
 const lines=(await step(b.c,1,0)).lines;assert.equal(lines.filter(l=>l.text===payload.text).length,1);assert.equal(lines.find(l=>l.text===payload.text).name,'Fixture A');assert.ok(!JSON.stringify(lines).includes(a.id));
 sql("update playground_private.world_room_members set active=false where user_id='"+b.id+"'");
 assert.ok((await call(b.c,'poll',{x:1,z:0})).error);assert.deepEqual((await step(a.c,0,-1)).peers,[]);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.s.access_token}}});check(await a.c.auth.signOut({scope:'global'}));assert.ok((await call(stale,'poll',{x:0,z:0})).error);assert.ok((await stale.rpc('playground_connect_action',{p_action:'list',p_data:{}})).error);assert.ok((await stale.rpc('playground_shared_world_action',{p_action:'list',p_data:{}})).error);assert.ok((await stale.rpc('coop_advance',advance(0))).error);
 sql("update playground_private.world_room_members set active=true where user_id='"+b.id+"'");await pause(300);const afterLogout=check(await call(b.c,'poll',{x:0,z:0}));assert.equal(afterLogout.peers.length,0,'revoked session disappears immediately');
 const login=check(await service.auth.admin.generateLink({type:'magiclink',email:a.email}));check(await a.c.auth.verifyOtp({type:'email',token_hash:login.properties.hashed_token}));const rejoined=await step(a.c,0,0);assert.equal(rejoined.alias,'Fixture A');assert.ok(rejoined.peers.some(p=>p.name==='Fixture B'));assert.ok((await call(stale,'poll',{x:0,z:0})).error);
 console.log('PASS unified room authorization, movement, chat replay/spoof/rate, cooperative turns, leave and revocation');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

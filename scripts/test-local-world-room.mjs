import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return{id:u.id,c,s}}
const a=await account(),b=await account(),outsider=await account(),room='lemuria-sanctuary',id=crypto.randomUUID();
function sql(query){execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-c',query],{stdio:'pipe'})}
try{for(const x of [a,b])assert.match(x.id,/^[0-9a-f-]{36}$/i);sql("insert into playground_private.world_room_members(room,user_id,alias) values('lemuria-sanctuary','"+a.id+"','Fixture A'),('lemuria-sanctuary','"+b.id+"','Fixture B')");
 const msg={p_room:room,p_id:id,p_body:'Fixture text only'};
 const advance=(stage)=>({p_room:room,p_challenge:'food-garden',p_expected:stage});
 assert.ok((await outsider.c.rpc('coop_read',{p_room:room})).error);assert.ok((await guest.rpc('coop_read',{p_room:room})).error);assert.ok((await a.c.rpc('coop_advance',advance(0))).error);
 // Fixture positions only; production clients cannot write presence directly.
 check(await a.c.rpc('world_room_step',{p_room:room,p_x:-5,p_z:-4}));check(await b.c.rpc('world_room_step',{p_room:room,p_x:-5,p_z:-4}));
 assert.equal(check(await a.c.rpc('coop_advance',advance(0))).find(x=>x.id==='food-garden').stage,1);
 assert.ok((await a.c.rpc('coop_advance',advance(1))).error);assert.ok((await b.c.rpc('coop_advance',advance(0))).error);
 assert.equal(check(await b.c.rpc('coop_advance',advance(1))).find(x=>x.id==='food-garden').stage,2);
 assert.equal(check(await a.c.rpc('coop_advance',advance(2))).find(x=>x.id==='food-garden').stage,3);
 assert.ok((await a.c.rpc('coop_advance',advance(3))).error);
 sql("delete from playground_private.world_room_presence; update playground_private.coop_projects set stage=0,last_actor=null;");
 const step=(x,z)=>({p_room:room,p_x:x,p_z:z});
 assert.ok((await guest.rpc('world_room_step',step(0,0))).error);assert.ok((await outsider.c.rpc('world_room_step',step(0,0))).error);assert.ok((await a.c.rpc('world_room_step',step(99,0))).error);
 assert.deepEqual(check(await a.c.rpc('world_room_step',step(0,-1))),[]);const peer=check(await b.c.rpc('world_room_step',step(2,0)))[0];assert.equal(peer.name,'Fixture A');assert.equal(peer.z,-1);assert.notEqual(peer.id,a.id);assert.ok(!JSON.stringify(peer).includes(a.id));
 const seen=check(await a.c.rpc('world_room_step',step(0,-1)));assert.equal(seen[0].x,2);assert.equal(seen[0].name,'Fixture B');
 check(await b.c.rpc('world_room_leave',{p_room:room}));assert.deepEqual(check(await a.c.rpc('world_room_step',step(0,-1))),[]);check(await b.c.rpc('world_room_step',step(2,0)));
 assert.ok((await guest.rpc('world_room_read',{p_room:room})).error);assert.ok((await outsider.c.rpc('world_room_read',{p_room:room})).error);assert.ok((await outsider.c.rpc('world_room_send',msg)).error);
 assert.equal(check(await a.c.rpc('world_room_send',msg)),id);assert.equal(check(await a.c.rpc('world_room_send',msg)),id);
 assert.ok((await a.c.rpc('world_room_send',{...msg,p_id:crypto.randomUUID()})).error);
 assert.ok((await b.c.rpc('world_room_send',{...msg,p_body:'Spoof'})).error);
 const lines=check(await b.c.rpc('world_room_read',{p_room:room}));assert.equal(lines.length,1);assert.equal(lines[0].alias,'Fixture A');assert.equal(lines[0].body,msg.p_body);assert.equal(lines[0].mine,false);assert.ok(!JSON.stringify(lines).includes(a.id));
 sql("update playground_private.world_room_members set active=false where user_id='"+b.id+"'");assert.ok((await b.c.rpc('world_room_read',{p_room:room})).error);assert.ok((await b.c.rpc('world_room_step',step(2,0))).error);assert.deepEqual(check(await a.c.rpc('world_room_step',step(0,-1))),[]);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.s.access_token}}});check(await a.c.auth.signOut({scope:'global'}));assert.ok((await stale.rpc('world_room_read',{p_room:room})).error);
 console.log('PASS approved text room, server alias, anonymous/nonmember denial, idempotency, rate limit, membership and session revocation');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

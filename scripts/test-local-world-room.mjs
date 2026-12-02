import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return{id:u.id,c,s}}
const a=await account(),b=await account(),outsider=await account(),room='lemuria-sanctuary',id=crypto.randomUUID();
function sql(query){execFileSync('docker',['exec','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-c',query],{stdio:'pipe'})}
try{for(const x of [a,b])assert.match(x.id,/^[0-9a-f-]{36}$/i);sql("insert into playground_private.world_room_members(room,user_id,alias) values('lemuria-sanctuary','"+a.id+"','Fixture A'),('lemuria-sanctuary','"+b.id+"','Fixture B')");
 const msg={p_room:room,p_id:id,p_body:'Retired text-only fixture'};
 for(const c of [guest,a.c,b.c,outsider.c]){assert.ok((await c.rpc('world_room_read',{p_room:room})).error);assert.ok((await c.rpc('world_room_send',msg)).error)}
 const poll=c=>c.rpc('playground_world_action',{p_room:room,p_action:'poll',p_data:{x:0,z:0}});
 check(await poll(a.c));check(await poll(b.c));assert.ok((await poll(outsider.c)).error);
 const pause=()=>new Promise(r=>setTimeout(r,300));await pause();
 const chat=await b.c.rpc('playground_world_action',{p_room:room,p_action:'chat',p_data:{text:'Revocation fixture',scope:'room'}});check(chat);
 const visible=check(await poll(a.c));assert.equal(visible.peers.length,1);assert.ok(visible.lines.some(l=>l.text==='Revocation fixture'));
 sql("update playground_private.world_room_members set active=false where user_id='"+b.id+"'");assert.ok((await poll(b.c)).error);
 await pause();const revoked=check(await poll(a.c));assert.equal(revoked.peers.length,0);assert.ok(!revoked.lines.some(l=>l.text==='Revocation fixture'));
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.s.access_token}}});check(await a.c.auth.signOut({scope:'global'}));assert.ok((await poll(stale)).error);
 sql("update playground_private.world_room_members set active=true where user_id='"+b.id+"'");await pause();const afterLogout=check(await poll(b.c));assert.equal(afterLogout.peers.length,0,'revoked session disappears immediately');
 console.log('PASS legacy RPC retirement, canonical room authorization, membership and session revocation');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

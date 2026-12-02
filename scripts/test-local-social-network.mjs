import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);assert.match(u.id,/^[a-f0-9-]{36}$/);const l=check(await service.auth.admin.generateLink({type:'magiclink',email})),c=createClient(url,process.env.ANON_KEY,opts);check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));return {id:u.id,c}}
const world=(c,act,data={},room='lemuria-sanctuary')=>c.rpc('playground_world_action',{p_room:room,p_action:act,p_data:data});
const connect=(c,act,data={})=>c.rpc('playground_connect_action',{p_action:act,p_data:data});
const sql=s=>execFileSync('docker',['exec','-i','supabase_db_playground-app','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:s});
try{
 const a=await account(),b=await account(),outsider=await account();
 sql("insert into playground_private.world_room_members(room,user_id,alias) values ('lemuria-sanctuary','"+a.id+"','Fixture A'),('lemuria-sanctuary','"+b.id+"','Fixture B');");
 assert.ok((await world(guest,'poll',{x:0,z:0})).error);assert.ok((await world(outsider.c,'poll',{x:0,z:0})).error);
 assert.ok((await world(a.c,'poll',{x:0,z:0},'africa:world')).error);
 check(await world(a.c,'poll',{x:0,z:0}));const b0=check(await world(b.c,'poll',{x:0,z:0}));assert.equal(b0.peers.length,1);assert.notEqual(b0.peers[0].id,a.id);
 await pause(300);assert.ok((await world(a.c,'poll',{x:999,z:0})).error);
 const a0=check(await world(a.c,'poll',{x:8,z:7}));assert.ok(Math.hypot(a0.position.x,a0.position.z)<5);
 await pause(300);check(await world(a.c,'poll',{x:0,z:0}));await pause(300);
 check(await world(a.c,'chat',{text:'Regenerate Earth',scope:'nearby'}));const b1=check(await world(b.c,'poll',{x:0,z:0}));assert.ok(b1.lines.some(l=>l.text==='Regenerate Earth'));
 assert.ok((await world(a.c,'chat',{text:'rate limited',scope:'room'})).error);
 assert.ok((await connect(guest,'list')).error);const aDir=check(await connect(a.c,'list')),bDir=check(await connect(b.c,'list'));check(await connect(outsider.c,'list'));
 const req=check(await connect(a.c,'request',{code:bDir.code}));const contact=req.contacts[0].id;
 await pause(650);assert.ok((await connect(a.c,'accept',{contact})).error);assert.ok((await connect(a.c,'dm',{contact})).error);assert.ok((await connect(outsider.c,'accept',{contact})).error);
 check(await connect(b.c,'accept',{contact}));const direct=check(await connect(a.c,'dm',{contact})).thread;
 await pause(650);const sent=check(await connect(a.c,'send',{thread:direct,text:'Private mission planning'}));assert.ok(sent.messages.some(m=>m.mine));const bRead=check(await connect(b.c,'list',{thread:direct}));assert.ok(bRead.messages.some(m=>m.text==='Private mission planning'));
 assert.equal(check(await connect(outsider.c,'list',{thread:direct})).messages.length,0);assert.ok((await connect(outsider.c,'send',{thread:direct,text:'forged'})).error);
 const message=sent.messages[0].id;assert.ok((await connect(b.c,'delete_message',{thread:direct,message})).error);await pause(650);check(await connect(a.c,'delete_message',{thread:direct,message}));assert.equal(check(await connect(b.c,'list',{thread:direct})).messages.length,0);
 await pause(650);const group=check(await connect(a.c,'group',{title:'Garden stewards'})).thread;await pause(650);check(await connect(a.c,'invite',{thread:group,contact}));assert.equal(check(await connect(b.c,'list',{thread:group})).messages.length,0);assert.ok((await connect(b.c,'send',{thread:group,text:'not yet a member'})).error);
 check(await connect(b.c,'join',{thread:group}));await pause(650);check(await connect(a.c,'send',{thread:group,text:'Group mission'}));assert.ok(check(await connect(b.c,'list',{thread:group})).messages.some(m=>m.text==='Group mission'));assert.equal(check(await connect(outsider.c,'list',{thread:group})).messages.length,0);
 await pause(650);check(await connect(b.c,'block',{contact}));assert.equal(check(await connect(b.c,'list',{thread:direct})).messages.length,0);assert.equal(check(await world(b.c,'poll',{x:0,z:0})).peers.length,0);
 await pause(650);const blocks=check(await connect(b.c,'list')).blocks;assert.equal(blocks.length,1);assert.ok((await connect(outsider.c,'unblock',{block:blocks[0].id})).error);check(await connect(b.c,'unblock',{block:blocks[0].id}));assert.equal(check(await connect(b.c,'list')).blocks.length,0);
 await pause(650);check(await connect(b.c,'preferences',{allowRequests:false,showOnline:false,notifyInApp:false}));assert.ok((await connect(outsider.c,'request',{code:bDir.code})).error);
 await pause(650);assert.ok((await connect(b.c,'close_group',{thread:group})).error);await pause(650);check(await connect(a.c,'close_group',{thread:group}));assert.equal(check(await connect(b.c,'list',{thread:group})).messages.length,0);
 await pause(650);const channel=check(await connect(a.c,'channel',{title:'Water workshop',scheduledAt:new Date(Date.now()+3600000).toISOString()})).thread;assert.ok(check(await connect(a.c,'list')).threads.some(t=>t.id===channel&&t.kind==='channel'&&t.scheduledAt));assert.ok(!check(await connect(outsider.c,'list')).threads.some(t=>t.id===channel));
 sql("update playground_private.connect_messages set created_at=clock_timestamp()-interval '31 days'; select playground_private.purge_social_history();");assert.equal(sql("select count(*) from playground_private.connect_messages where created_at<clock_timestamp()-interval '30 days'").toString().trim().match(/\b0\b/)?.[0],'0');
 check(await world(a.c,'leave'));console.log('PASS authenticated world membership, movement, recipient chat, consented contacts, DM/group access, deletion and cross-service block');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

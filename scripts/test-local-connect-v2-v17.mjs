// Run only after applying the reviewed V2 draft to a disposable local database.
// Not part of accepted CI until owner approves migration and workflow wiring.
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {parseConnectSnapshot} from '../src/lib/playground/connect-snapshot.ts';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','Disposable local Supabase only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY,'Local credentials required');
const opts={auth:{persistSession:false,autoRefreshToken:false}};
const service=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const guest=createClient(url,process.env.ANON_KEY,opts);
const users=[];
const sleep=()=>new Promise(r=>setTimeout(r,700));
function checked(r){assert.ok(!r.error,'RPC or Auth operation failed');return r.data;}
async function account(){
 const email=crypto.randomUUID()+'@example.com';
 const u=checked(await service.auth.admin.createUser({email,email_confirm:true})).user;
 users.push(u.id);
 const c=createClient(url,process.env.ANON_KEY,opts);
 const l=checked(await service.auth.admin.generateLink({type:'magiclink',email}));
 const session=checked(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 return {id:u.id,c,session};
}
const rpc=(c,p_action,p_data={})=>c.rpc('playground_connect_action',{p_action,p_data});
const call=async(c,a,d={})=>parseConnectSnapshot(checked(await rpc(c,a,d)));
async function write(c,a,d={}){await sleep();return call(c,a,d);}
async function deny(c,a,d={}){await sleep();assert.ok((await rpc(c,a,d)).error,'Expected denied operation');}
try{
 const a=await account(),b=await account(),c=await account();
 assert.equal(new Set([a.id,b.id,c.id]).size,3);
 assert.ok((await rpc(guest,'list')).error);
 const first=await call(a.c,'list'), second=await call(b.c,'list');await call(c.c,'list');
 assert.equal(first.preferences.showOnline,false);assert.equal(second.preferences.showOnline,false);
 await write(b.c,'preferences',{...second.preferences,allowRequests:false});
 await deny(a.c,'request',{code:second.code});
 await write(b.c,'preferences',{...second.preferences,allowRequests:true,showOnline:true});
 const request=await write(a.c,'request',{code:second.code}),contact=request.contacts[0].id;
 await deny(a.c,'accept',{contact});await deny(c.c,'accept',{contact});
 await write(b.c,'accept',{contact});
 assert.equal((await call(a.c,'list')).contacts.find(x=>x.id===contact)?.online,true);
 await write(b.c,'preferences',{...second.preferences,showOnline:false});
 assert.equal((await call(a.c,'list')).contacts.find(x=>x.id===contact)?.online,false);
 const dm=(await write(a.c,'dm',{contact})).thread;assert.ok(dm);
 const msg={thread:dm,id:crypto.randomUUID(),text:'Disposable test only'};
 await write(a.c,'send',msg);await write(a.c,'send',msg);
 assert.equal((await call(b.c,'list',{thread:dm})).messages.filter(m=>m.id===msg.id).length,1);
 assert.equal((await call(c.c,'list',{thread:dm})).messages.length,0);
 await deny(c.c,'send',{thread:dm,id:crypto.randomUUID(),text:'No access'});
 await write(b.c,'report_message',{thread:dm,message:msg.id,reason:'Disposable moderation test'});
 await deny(c.c,'report_message',{thread:dm,message:msg.id,reason:'Unauthorized'});
 const group=(await write(a.c,'channel',{title:'Disposable collaboration'})).thread;assert.ok(group);
 await write(a.c,'invite',{thread:group,contact});
 await deny(b.c,'send',{thread:group,id:crypto.randomUUID(),text:'Not yet a member'});
 await write(b.c,'join',{thread:group});
 await write(a.c,'send',{thread:group,id:crypto.randomUUID(),text:'Test group idea'});
 assert.equal((await call(b.c,'list',{thread:group})).messages.length,1);
 assert.equal((await call(c.c,'list',{thread:group})).messages.length,0);
 await write(a.c,'remove_member',{thread:group,contact});
 assert.equal((await call(b.c,'list',{thread:group})).messages.length,0);
 await deny(b.c,'join',{thread:group});
 await write(a.c,'invite',{thread:group,contact});await write(b.c,'join',{thread:group});
 await write(b.c,'leave',{thread:group});
 assert.equal((await call(b.c,'list',{thread:group})).messages.length,0);
 const block=await write(b.c,'block',{contact});assert.equal(block.blocks.length,1);
 assert.equal((await call(a.c,'list',{thread:dm})).messages.length,0);
 await deny(a.c,'send',{...msg,id:crypto.randomUUID()});
 await deny(c.c,'unblock',{block:block.blocks[0].id});
 await write(b.c,'unblock',{block:block.blocks[0].id});
 assert.equal((await call(b.c,'list')).blocks.length,0);
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+b.session.access_token}}});
 checked(await b.c.auth.signOut({scope:'global'}));
 assert.ok((await rpc(stale,'list')).error);
 await write(a.c,'close_group',{thread:group});
 assert.equal((await call(a.c,'list')).threads.some(t=>t.id===group),false);
 console.log('PASS V2 disposable independent Auth, opt-in status, contacts, private messages, idempotent send, report, channel invite/revoke/leave, block ownership, stale JWT denial and closure');
}finally{
 for(const id of users)checked(await service.auth.admin.deleteUser(id));
}

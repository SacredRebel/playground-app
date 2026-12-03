import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);const users=[];const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const pause=()=>new Promise(r=>setTimeout(r,650));
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email})),c=createClient(url,process.env.ANON_KEY,opts);check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token}));return{id:u.id,c}}
const conn=(c,act,data={})=>c.rpc('playground_connect_action',{p_action:act,p_data:data});const share=(c,act,data={})=>c.rpc('playground_shared_world_action',{p_action:act,p_data:data});
try{
 const a=await account(),b=await account(),outsider=await account(),world=crypto.randomUUID(),layout={version:1,status:'concept_only',name:'Shared sanctuary',pieces:[]};const bDir=check(await conn(b.c,'list'));const req=check(await conn(a.c,'request',{code:bDir.code})),contact=req.contacts[0].id;check(await conn(b.c,'accept',{contact}));
 check(await a.c.from('world_drafts').insert({id:world,owner_id:a.id,layout}));assert.ok((await share(guest,'list')).error);assert.ok((await share(outsider.c,'open',{world})).error);assert.ok((await share(b.c,'open',{world})).error);
 check(await share(a.c,'invite',{world,contact}));assert.ok(check(await share(b.c,'list')).some(x=>x.id===world&&x.state==='pending'));assert.ok((await share(b.c,'save',{world,revision:1,layout})).error);check(await share(b.c,'accept',{world}));assert.equal(check(await share(b.c,'open',{world})).revision,1);
 const candidates=[{...layout,name:'Garden co-design A'},{...layout,name:'Garden co-design B'}];
 const results=(await Promise.all([share(a.c,'save',{world,revision:1,layout:candidates[0]}),share(b.c,'save',{world,revision:1,layout:candidates[1]})])).map(check);
 assert.equal(results.filter(x=>x.conflict===true).length,1);
 assert.equal(results.filter(x=>!x.conflict&&x.revision===2).length,1);
 const winner=results.findIndex(x=>!x.conflict);
 assert.deepEqual(check(await share(a.c,'open',{world})).layout,candidates[winner]);
 assert.deepEqual(check(await share(b.c,'open',{world})).layout,candidates[winner]);
 assert.equal(check(await share(a.c,'save',{world,revision:1,layout})).conflict,true);
 assert.equal(check(await a.c.from('world_drafts').update({layout}).eq('id',world).select('id')).length,0);
 assert.ok((await share(b.c,'history',{world})).error);assert.equal(check(await share(a.c,'history',{world})).length,2);assert.equal(check(await share(a.c,'history',{world,revision:1})).layout.name,layout.name);
 assert.ok((await share(outsider.c,'invite',{world,contact})).error);check(await share(a.c,'revoke',{world,contact}));assert.ok((await share(b.c,'open',{world})).error);assert.ok((await share(b.c,'save',{world,revision:2,layout})).error);
 await pause();check(await share(a.c,'invite',{world,contact}));check(await share(b.c,'accept',{world}));check(await conn(b.c,'block',{contact}));assert.ok((await share(b.c,'open',{world})).error);assert.ok(!check(await share(b.c,'list')).some(x=>x.id===world));
 console.log('PASS canonical shared world invitation, outsider denial, version conflict, owner-only history, revoke and block');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

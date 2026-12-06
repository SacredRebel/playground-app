import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;assert.equal(url,'http://127.0.0.1:54321');const opts={auth:{persistSession:false,autoRefreshToken:false}},service=createClient(url,process.env.SERVICE_ROLE_KEY,opts),guest=createClient(url,process.env.ANON_KEY,opts);
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};const users=[];
async function account(){const email=crypto.randomUUID()+'@example.com',u=check(await service.auth.admin.createUser({email,email_confirm:true})).user;users.push(u.id);const l=check(await service.auth.admin.generateLink({type:'magiclink',email}));const c=createClient(url,process.env.ANON_KEY,opts);const s=check(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;return{id:u.id,c,s}}
const a=await account(),b=await account(),id=crypto.randomUUID();const layout={version:1,status:'concept_only',name:'Fixture sanctuary',pieces:[{id:'temple',kind:'temple',x:0,z:0,rotation:0,scale:1}]};const row={id,owner_id:a.id,layout};
try{
 assert.ok((await guest.from('member_contribution_preferences').select('owner_id')).error);
 check(await a.c.from('member_contribution_preferences').upsert({owner_id:a.id,specialties:['grower','creator']}));
 assert.equal(check(await b.c.from('member_contribution_preferences').select('owner_id')).length,0);
 assert.ok((await b.c.from('member_contribution_preferences').insert({owner_id:a.id,specialties:['guardian']})).error);
 assert.ok((await a.c.from('member_contribution_preferences').update({specialties:['admin']}).eq('owner_id',a.id)).error);
 assert.ok((await guest.from('world_drafts').select('id')).error);
 check(await a.c.from('world_drafts').upsert(row).select('id').single());
 assert.equal(check(await b.c.from('world_drafts').select('id').eq('id',id)).length,0);
 assert.equal(check(await b.c.from('world_drafts').delete().eq('id',id).select('id')).length,0);
 assert.ok((await b.c.from('world_drafts').insert({...row,id:crypto.randomUUID()})).error);
 for(const bad of [{...layout,status:'built'},{...layout,status:null},{...layout,extra:'private'},{...layout,pieces:[layout.pieces[0],layout.pieces[0]]},{...layout,pieces:[{...layout.pieces[0],scale:0}]},{...layout,pieces:[{...layout.pieces[0],x:null}]}])assert.ok((await a.c.from('world_drafts').update({layout:bad}).eq('id',id)).error);
 // Race two valid writes for the last available owner slot, without affecting B.
 for(let i=1;i<19;i++)check(await a.c.from('world_drafts').insert({...row,id:crypto.randomUUID()}));
 const race=await Promise.all([a.c.from('world_drafts').insert({...row,id:crypto.randomUUID()}),a.c.from('world_drafts').insert({...row,id:crypto.randomUUID()})]);
 assert.equal(race.filter(x=>!x.error).length,1);
 assert.equal(check(await a.c.from('world_drafts').select('id')).length,20);
 const bid=crypto.randomUUID();
 check(await b.c.from('world_drafts').insert({id:bid,owner_id:b.id,layout}));
 assert.equal(check(await b.c.from('world_drafts').select('id')).length,1);
 assert.equal(check(await a.c.from('world_drafts').select('id').eq('id',bid)).length,0);
 assert.equal(check(await b.c.from('world_drafts').update({layout:{...layout,name:'Outsider edit'}}).eq('id',id).select('id')).length,0);
 assert.ok((await a.c.from('world_drafts').update({id:crypto.randomUUID()}).eq('id',id)).error);
 assert.ok((await a.c.from('world_drafts').insert({...row,id:crypto.randomUUID()})).error);
 check(await a.c.from('world_drafts').upsert({...row,layout:{...layout,name:'Edited'}}).select('id').single());
 assert.equal(check(await a.c.from('world_drafts').select('id')).length,20);
 assert.ok((await a.c.from('world_drafts').update({owner_id:b.id}).eq('id',id)).error);
 check(await a.c.from('world_drafts').delete().eq('id',id));
 check(await a.c.from('world_drafts').insert({...row,id:crypto.randomUUID()}));
 const stale=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+a.s.access_token}}});check(await a.c.auth.signOut({scope:'global'}));assert.equal(check(await stale.from('world_drafts').select('id')).length,0);
 assert.equal(check(await stale.from('world_drafts').update({layout}).eq('owner_id',a.id).select('id')).length,0);
 assert.equal(check(await stale.from('world_drafts').delete().eq('owner_id',a.id).select('id')).length,0);
 assert.ok((await stale.from('world_drafts').insert({...row,id:crypto.randomUUID()})).error);
 const link=check(await service.auth.admin.generateLink({type:'magiclink',email:a.s.user.email}));
 const fresh=check(await a.c.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token})).session;
 const deletedClient=createClient(url,process.env.ANON_KEY,{...opts,global:{headers:{Authorization:'Bearer '+fresh.access_token}}});
 check(await a.c.rpc('delete_my_account'));
 assert.equal(check(await service.from('world_drafts').select('id').eq('owner_id',a.id)).length,0);
 assert.equal(check(await deletedClient.from('world_drafts').select('id')).length,0);
 assert.deepEqual(check(await b.c.from('world_drafts').select('id')),[{id:bid}]);
 users.splice(users.indexOf(a.id),1);
 console.log('PASS world draft owner isolation, concurrent quota, immutable identity, stale writes, deletion and independent account preservation');
}finally{for(const id of users)check(await service.auth.admin.deleteUser(id))}

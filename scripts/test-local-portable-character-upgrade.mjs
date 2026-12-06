// B-09 upgrade-only acceptance, disposable local Supabase. No migration is applied by this script.
import assert from 'node:assert/strict';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
const [mode,statePath]=process.argv.slice(2);
assert.ok(['seed','verify'].includes(mode)&&statePath,'usage: node scripts/test-local-portable-character-upgrade.mjs seed|verify /tmp/fixture.json');
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable only');
assert.ok(process.env.ANON_KEY&&process.env.SERVICE_ROLE_KEY,'local keys required');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const admin=createClient(url,process.env.SERVICE_ROLE_KEY,opts);
const ok=r=>{assert.equal(r.error,null,r.error?.message);return r.data};
const client=()=>createClient(url,process.env.ANON_KEY,opts);
async function login(email){
 const c=client(), l=ok(await admin.auth.admin.generateLink({type:'magiclink',email}));
 const session=ok(await c.auth.verifyOtp({type:'email',token_hash:l.properties.hashed_token})).session;
 assert.ok(session?.user?.id); return {c,id:session.user.id};
}
const legacyColumns='user_id,name,path,skin,hair,outfit';
const newColumns=legacyColumns+',character_id,character_schema_version,stock_body,stock_preset,eye_color,equipped_outfit_id,equipped_item_ids';
if(mode==='seed'){
 const missing=await admin.from('higher_selves').select('character_id').limit(1);
 assert.ok(missing.error&&missing.error.message.includes('character_id'),'run seed before B-09 migration');
 ok(await admin.from('community_item_catalog_v1').select('item_id').limit(1)); // B-08 dependency
 const users=[];
 try{
  for(const path of ['earth','technology']){
   const email='b09-upgrade-'+crypto.randomUUID()+'@example.com';
   const user=ok(await admin.auth.admin.createUser({email,email_confirm:true})).user;
   const row={user_id:user.id,name:'Disposable legacy '+path,path,skin:'#B97A57',hair:'#33251D',outfit:'#176B5B'};
   users.push({email,row});
   const {c,id}=await login(email);assert.equal(id,user.id);
   assert.deepEqual(ok(await c.from('higher_selves').insert(row).select(legacyColumns).single()),row);
  }
  // No access/refresh tokens, passwords, private user data or keys in the fixture file.
  await writeFile(statePath,JSON.stringify({version:1,users}),{encoding:'utf8',mode:0o600,flag:'wx'});
 }catch(e){for(const u of users)await admin.auth.admin.deleteUser(u.row.user_id);throw e}
 console.log('PASS two existing legacy records seeded before B-09; apply reviewed local migration next');
}else{
 const state=JSON.parse(await readFile(statePath,'utf8'));
 assert.equal(state.version,1);assert.equal(state.users.length,2);
 // Refuse unexpected fixture identities; never operate on arbitrary IDs from a file.
 for(const u of state.users){
  assert.match(u.email,/^b09-upgrade-[0-9a-f-]{36}@example[.]com$/);
  const found=ok(await admin.auth.admin.getUserById(u.row.user_id)).user;
  assert.equal(found.email,u.email);
 }
 const characterIds=[];
 try{
  for(const u of state.users){
   const {c,id}=await login(u.email);assert.equal(id,u.row.user_id);
   const row=ok(await c.from('higher_selves').select(newColumns).eq('user_id',id).single());
   assert.deepEqual(Object.fromEntries(legacyColumns.split(',').map(k=>[k,row[k]])),u.row);
   assert.match(row.character_id,/^[0-9a-f-]{36}$/);characterIds.push(row.character_id);
   assert.equal(row.character_schema_version,1);
   for(const k of ['stock_body','stock_preset','eye_color','equipped_outfit_id'])assert.equal(row[k],null);
   assert.deepEqual(row.equipped_item_ids,[]);
   assert.equal(ok(await c.rpc('my_portable_character_card_v1')),null);
   assert.equal(ok(await c.from('higher_selves').select('user_id')).length,1);
   const after=ok(await c.from('higher_selves').upsert({...u.row,name:u.row.name+' edited'}).select('character_id,stock_body').single());
   assert.equal(after.character_id,row.character_id);assert.equal(after.stock_body,null);
  }
  assert.equal(new Set(characterIds).size,2);
  console.log('PASS B-09 upgrade preserves both legacy rows, assigns unique stable IDs, never auto-shares a body');
 }finally{
  for(const u of state.users)await admin.auth.admin.deleteUser(u.row.user_id);
  await unlink(statePath);
 }
}

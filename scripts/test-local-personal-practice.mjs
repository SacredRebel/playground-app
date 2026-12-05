import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.API_URL;
assert.equal(url,'http://127.0.0.1:54321','disposable stack only');
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const anon=process.env.ANON_KEY,service=process.env.SERVICE_ROLE_KEY;
assert.ok(anon&&service);
const admin=createClient(url,service,opts),guest=createClient(url,anon,opts);
const check=r=>{if(r.error)throw new Error(r.error.message);return r.data};
async function login(email){
 const client=createClient(url,anon,opts);
 const link=check(await admin.auth.admin.generateLink({type:'magiclink',email}));
 const session=check(await client.auth.verifyOtp({type:'email',token_hash:link.properties.hashed_token})).session;
 assert.ok(session?.access_token);
 return {client,session};
}
const emails=[crypto.randomUUID()+'@example.com',crypto.randomUUID()+'@example.com'];
for(const email of emails) check(await admin.auth.admin.createUser({email,email_confirm:true}));
const {client:a,session:sa}=await login(emails[0]),{client:b,session:sb}=await login(emails[1]);
const aid=sa.user.id,bid=sb.user.id,goal_id=crypto.randomUUID();
const goal={user_id:aid,goal_id,title:'Practice reading',status:'active'};
const date='2026-12-04',daily={user_id:aid,practice_date:date,completed:true,minutes:20,reflection:'Fixture'};
const before=check(await a.rpc('get_progress'));
for(const [table,row,key] of [['personal_goals',goal,'user_id,goal_id'],['personal_practice_checkins',daily,'user_id,practice_date']]){
 assert.ok((await guest.from(table).select('*')).error);
 check(await a.from(table).upsert(row,{onConflict:key}));
 check(await a.from(table).upsert(row,{onConflict:key}));
 assert.equal(check(await a.from(table).select('*')).length,1);
 assert.equal(check(await b.from(table).select('*')).length,0);
 assert.ok((await b.from(table).insert(row)).error);
 assert.equal(check(await b.from(table).delete().eq('user_id',aid).select()).length,0);
 assert.ok((await a.from(table).update({user_id:bid}).eq('user_id',aid)).error);
 assert.equal(check(await a.from(table).select('*')).length,1);
}
assert.ok((await a.from('personal_goals').update({title:' '}).eq('goal_id',goal_id)).error);
assert.ok((await a.from('personal_goals').update({title:'x'+' '.repeat(120)}).eq('goal_id',goal_id)).error,'padding must not bypass stored title limit');
assert.ok((await a.from('personal_goals').update({status:'invented'}).eq('goal_id',goal_id)).error);
assert.equal(check(await b.from('personal_goals').update({title:'tamper'}).eq('goal_id',goal_id).select()).length,0);
assert.ok((await a.from('personal_practice_checkins').update({reflection:'x'.repeat(1001)}).eq('practice_date',date)).error);
assert.ok((await a.from('personal_practice_checkins').insert({...daily,practice_date:'1999-12-31'})).error);
assert.equal(check(await b.from('personal_practice_checkins').update({minutes:50}).eq('practice_date',date).select()).length,0);

assert.ok((await a.from('personal_practice_checkins').update({minutes:-1}).eq('practice_date',date)).error);
assert.deepEqual(check(await a.rpc('get_progress')),before,'practice cannot affect verified progression');
const {client:reload}=await login(emails[0]);
assert.equal(check(await reload.from('personal_goals').select('title').single()).title,goal.title);
assert.equal(check(await reload.from('personal_practice_checkins').select('minutes').single()).minutes,20);
check(await b.from('personal_goals').insert({...goal,user_id:bid}));
const stale=createClient(url,anon,{...opts,global:{headers:{Authorization:'Bearer '+sa.access_token}}});
check(await a.auth.signOut({scope:'global'}));
for(const table of ['personal_goals','personal_practice_checkins']){
 assert.equal(check(await stale.from(table).select('*')).length,0);
 assert.equal(check(await stale.from(table).update(table==='personal_goals'?{title:'stale'}:{minutes:99}).eq('user_id',aid).select()).length,0);
 assert.equal(check(await stale.from(table).delete().eq('user_id',aid).select()).length,0);
 assert.ok((await stale.from(table).insert(table==='personal_goals'?goal:daily)).error);
}
const {client:again}=await login(emails[0]);
check(await again.rpc('delete_my_account'));
for(const table of ['personal_goals','personal_practice_checkins']) assert.equal(check(await admin.from(table).select('*').eq('user_id',aid)).length,0);
assert.equal(check(await b.from('personal_goals').select('*')).length,1);
check(await b.from('personal_goals').delete().eq('goal_id',goal_id));
assert.equal(check(await b.from('personal_goals').select('*')).length,0);
console.log('PASS B-06 private goals/check-ins, replay, validation, isolation, reload, revocation, deletion and unchanged contribution XP');

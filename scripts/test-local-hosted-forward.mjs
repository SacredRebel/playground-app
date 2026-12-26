// Proves the reviewed hosted path on throwaway databases: build what hosted has, apply only the forward list,
// and require the same schema as a fresh install. Never connects to a hosted project.
// CI: psql runs inside the disposable Supabase container. Locally: set PG_TEST_ARGS="-h /path -p 5499".
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const local=process.env.PG_TEST_ARGS?.split(' ');
if(!local)assert.equal(process.env.API_URL,'http://127.0.0.1:54321','disposable only');
if(local)assert.ok(!/supabase\.co|pooler/.test(process.env.PG_TEST_ARGS),'disposable only');
const psql=(db,input,extra=[])=>execFileSync(local?'psql':'docker',[...(local?local:['exec','-i','supabase_db_playground-app','psql']),'-U','postgres','-d',db,'-v','ON_ERROR_STOP=1','-qAt',...extra],{input,encoding:'utf8',maxBuffer:1<<26,stdio:['pipe','pipe','pipe']}).trim();
const plan=JSON.parse(readFileSync('supabase/hosted-forward.v1.json','utf8')),dir='supabase/migrations/';
const file=n=>readFileSync(dir+n+'.sql','utf8');
const all=readdirSync(dir).filter(x=>x.endsWith('.sql')).map(x=>x.slice(0,-4)).sort();
const older=Object.keys(plan.installed_older_revision);
assert.deepEqual([...plan.installed,...older,...plan.forward].sort(),all,'every repository migration is either installed or in the forward list');
const baseline=readFileSync(plan.installed_older_revision[older[0]]);
assert.equal(createHash('md5').update(baseline).digest('hex'),'aad6e860a3a25a362353830a324f86e8','installed social bytes');
// Only what the migrations reference from Supabase's own schemas. Roles are cluster-wide and already exist in CI.
const stub=`do $$ declare r text; begin foreach r in array array['anon','authenticated','service_role'] loop
 if not exists(select 1 from pg_roles where rolname=r) then execute format('create role %I nologin',r); end if; end loop; end $$;
create schema auth; create schema storage; create schema extensions; create extension pgcrypto with schema extensions; grant usage on schema auth,storage,public to anon,authenticated,service_role;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant all on functions to anon,authenticated,service_role;
create table auth.users(id uuid primary key,email text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id) on delete cascade,not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text);
alter table storage.objects enable row level security;`;
const tag='l63_'+process.pid,dbs=['fresh','hosted','naive'].map(x=>tag+'_'+x),[fresh,hosted,naive]=dbs;
const poll=db=>psql(db,`insert into auth.users values('00000000-0000-4000-8000-000000000001','a');insert into auth.sessions values('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-000000000001',null);
insert into playground_private.world_room_members(room,user_id,alias) values('lemuria-sanctuary','00000000-0000-4000-8000-000000000001','Fixture');
set role authenticated;set request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000001","session_id":"00000000-0000-4000-8000-0000000000a1"}';
select public.playground_world_action('lemuria-sanctuary','poll','{"x":0,"z":0}');`);
try{
 for(const db of dbs){psql('postgres','create database '+db+' template template0');psql(db,stub)}
 for(const n of all)psql(fresh,file(n));
 for(const db of [hosted,naive]){for(const n of plan.installed)psql(db,file(n));psql(db,baseline)}
 // Regression: without the reconcile step B-11 installs cleanly and rooms break at the first call.
 for(const n of plan.forward.filter(n=>!n.endsWith('social_baseline_reconcile')))psql(naive,file(n));
 assert.throws(()=>poll(naive),e=>/session_id does not exist/.test(String(e.stderr)),'unreconciled path must reproduce the defect');
 for(const n of plan.forward)psql(hosted,file(n));
 const sceneChecks=readFileSync('supabase/tests/lemuria-live-skysea-scene.sql','utf8');
 for(const db of [fresh,hosted]){
  assert.equal(psql(db,'select open from playground_private.live_switch'),'f','live switch stays closed');
  psql(db,sceneChecks);
 }
 console.log('PASS Sky Sea scene normalization on fresh and forward-path disposable databases');
 const print=readFileSync('supabase/schema-fingerprint.sql','utf8');
 const a=psql(fresh,print).split('\n'),b=psql(hosted,print).split('\n');
 assert.ok(a.length>300,'fingerprint is not empty');
 assert.deepEqual(b.filter(x=>!a.includes(x)),[],'only on the upgraded copy');assert.deepEqual(a.filter(x=>!b.includes(x)),[],'missing on the upgraded copy');
 assert.match(poll(hosted),/"alias": "Fixture"/);
 console.log('PASS hosted forward path: '+plan.forward.length+' migrations, '+a.length+' schema items identical to a fresh install; unreconciled path fails as expected');
}finally{for(const db of dbs)try{psql('postgres','drop database if exists '+db+' with (force)')}catch{/* best effort */}}

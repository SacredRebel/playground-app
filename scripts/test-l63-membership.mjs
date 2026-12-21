// Test-only Postgres in memory. No connections to hosted accounts.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
export const db=new PGlite();
export const migration=name=>readFileSync('supabase/migrations/'+name+'.sql','utf8');
const base=migration('20261201233459_community_participation');
export const owner='00000000-0000-4000-8000-000000000001', other=owner.slice(0,-1)+'2';
export const login=id=>db.exec("set role authenticated; set test.uid='"+id+"'");
await db.exec(`
create role authenticated; create role anon; create role service_role;
create schema auth; create schema playground_private;
grant usage on schema auth,playground_private to authenticated;
create table auth.users(id uuid primary key);
insert into auth.users values ('${owner}'),('${other}');
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function playground_private.active_session() returns boolean language sql as $$select auth.uid() is not null$$;
create table public.missions(id text,version integer,primary key(id,version));
${migration('20261201190557_nodes').split('\n')[1]}
${base.split('create function playground_private.community_missions')[0]}
${base.split('\n').filter(l=>/^create function public.(join_community|leave_community|list_my_communities)/.test(l)).join('\n')}
${migration('20261222010000_lemuria_online')}
insert into public.nodes(id,name,region,description,status) values ('other','Other','global','Other','concept');
`);
await login(owner);
await assert.rejects(db.exec("select public.join_community('other')"),/unavailable/);
export const join=()=>db.exec("select public.join_community('lemuria')");
await join();await join();
export const list=async()=> (await db.query('select public.list_my_communities() as data')).rows[0].data;
assert.deepEqual(await list(),[{id:'lemuria',name:'Lemuria',status:'online member'}]);
await login(other);
assert.deepEqual(await list(),[]);
assert.equal((await db.query('select * from public.community_memberships')).rows.length,0);
await join();
await db.exec("select public.leave_community('lemuria')");
assert.deepEqual(await list(),[]);
await db.exec('reset role');
console.log('Membership RPC and RLS checks passed');

-- REVIEW DRAFT ONLY, not a migration; existing dedicated Playground database only.
-- Service-role writes and reads only until explicit scoped operator RLS is reviewed.
create table playground_private.world_builder_records (
 record_key text not null check (record_key ~ '^[a-z0-9-]{1,80}$'),
 version integer not null check (version > 0),
 kind text not null check (kind in ('founder-direction','world-concept','asset-manifest','project-plan')),
 content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text)<=262144),
 source_commit text not null check (source_commit ~ '^[a-f0-9]{40}$'),
 created_at timestamptz not null default now(),
 primary key(record_key,version)
);
alter table playground_private.world_builder_records enable row level security;
revoke all on playground_private.world_builder_records from public,anon,authenticated;
grant select,insert on playground_private.world_builder_records to service_role;
-- No public RPC, no client write, no overwrite, no physical status authority.
-- Operator must inspect schema privileges, inventory, local migration/advisors and test grants.

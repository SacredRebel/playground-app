-- No precise coordinates or private participant data.
create table public.nodes(id text primary key check(id~'^[a-z0-9-]{1,80}$'),name text not null check(char_length(btrim(name)) between 1 and 120),region text not null check(region in ('global','africa','asia','europe','north-america','south-america','oceania')),url text check(url is null or url~'^https://[^[:space:]\\]+$' or (url~'^/[a-zA-Z0-9/?=&_-]*$' and left(url,2)<>'//')),source_url text check(source_url is null or source_url~'^https://[^[:space:]]+$'),node_type text not null default 'community',description text not null check(char_length(btrim(description)) between 1 and 3000),mission text not null default '',status text not null check(status in ('verified','concept','proposal','demo')),public_opt_in boolean not null default false,consent_confirmed boolean not null default false,verification_confirmed boolean not null default false,check(not public_opt_in or consent_confirmed),check(status<>'verified' or (source_url is not null and verification_confirmed and consent_confirmed and region<>'global')),check(id<>'black-mountain-ranch' or status='proposal'));
alter table public.nodes enable row level security;
revoke all on public.nodes from public,anon,authenticated;
grant select,insert,update on public.nodes to authenticated;
grant all on public.nodes to service_role;
create policy node_admin_read on public.nodes for select to authenticated using((select playground_private.is_program_admin()));
create policy node_admin_insert on public.nodes for insert to authenticated with check((select playground_private.is_program_admin()));
create policy node_admin_update on public.nodes for update to authenticated using((select playground_private.is_program_admin())) with check((select playground_private.is_program_admin()));
create function playground_private.public_nodes() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'region',region,'url',url,'source_url',source_url,'description',description,'mission',mission,'node_type',node_type,'status',status,'lat',case region when 'africa' then 0 when 'asia' then 35 when 'europe' then 50 when 'north-america' then 40 when 'south-america' then -15 when 'oceania' then -25 else 0 end,'lng',case region when 'africa' then 20 when 'asia' then 100 when 'europe' then 15 when 'north-america' then -110 when 'south-america' then -60 when 'oceania' then 140 else -150 end) order by name),'[]'::jsonb) from (select * from public.nodes where public_opt_in and consent_confirmed order by name limit 100) n
$$;
revoke all on function playground_private.public_nodes() from public,anon,authenticated;grant execute on function playground_private.public_nodes() to anon,authenticated;
create function public.public_nodes() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.public_nodes()$$;
revoke all on function public.public_nodes() from public,anon,authenticated;grant execute on function public.public_nodes() to anon,authenticated;
 and url not like '//%')),source_url text check(source_url is null or source_url~'^https://[^[:space:]]+$'),node_type text not null default 'community',description text not null check(char_length(btrim(description)) between 1 and 3000),mission text not null default '',status text not null check(status in ('verified','concept','proposal','demo')),public_opt_in boolean not null default false,consent_confirmed boolean not null default false,verification_confirmed boolean not null default false,check(not public_opt_in or consent_confirmed),check(status<>'verified' or (source_url is not null and verification_confirmed and consent_confirmed and region<>'global')),check(id<>'black-mountain-ranch' or status='proposal'));
alter table public.nodes enable row level security;
revoke all on public.nodes from public,anon,authenticated;
grant select,insert,update on public.nodes to authenticated;
grant all on public.nodes to service_role;
create policy node_admin_read on public.nodes for select to authenticated using((select playground_private.is_program_admin()));
create policy node_admin_insert on public.nodes for insert to authenticated with check((select playground_private.is_program_admin()));
create policy node_admin_update on public.nodes for update to authenticated using((select playground_private.is_program_admin())) with check((select playground_private.is_program_admin()));
create function playground_private.public_nodes() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'region',region,'url',url,'source_url',source_url,'description',description,'mission',mission,'node_type',node_type,'status',status,'lat',case region when 'africa' then 0 when 'asia' then 35 when 'europe' then 50 when 'north-america' then 40 when 'south-america' then -15 when 'oceania' then -25 else 0 end,'lng',case region when 'africa' then 20 when 'asia' then 100 when 'europe' then 15 when 'north-america' then -110 when 'south-america' then -60 when 'oceania' then 140 else -150 end) order by name),'[]'::jsonb) from (select * from public.nodes where public_opt_in and consent_confirmed order by name limit 100) n
$$;
revoke all on function playground_private.public_nodes() from public,anon,authenticated;grant execute on function playground_private.public_nodes() to anon,authenticated;
create function public.public_nodes() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.public_nodes()$$;
revoke all on function public.public_nodes() from public,anon,authenticated;grant execute on function public.public_nodes() to anon,authenticated;

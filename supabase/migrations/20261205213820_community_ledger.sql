-- B-08 candidate: read-only aggregation over existing authoritative sources.
-- No XP mutation, financial activation, mission publication or hosted migration.
create table public.community_item_catalog_v1 (
 item_id text primary key check(item_id ~ '^[a-z0-9][a-z0-9._-]{0,79}$'),
 name text not null check(char_length(btrim(name)) between 1 and 120),
 slot text not null check(slot in ('head','body','hands','feet','companion','badge')),
 approved boolean not null default false
);
create table public.community_item_grants_v1 (
 instance_id uuid not null references public.verified_contributions(instance_id) on delete cascade,
 item_id text not null references public.community_item_catalog_v1(item_id),
 granted_at timestamptz not null default now(),
 revoked_at timestamptz,
 primary key(instance_id,item_id)
);
alter table public.community_item_catalog_v1 enable row level security;
alter table public.community_item_grants_v1 enable row level security;
revoke all on public.community_item_catalog_v1,public.community_item_grants_v1 from public,anon,authenticated;
grant select on public.community_item_catalog_v1,public.community_item_grants_v1 to authenticated;
grant all on public.community_item_catalog_v1,public.community_item_grants_v1 to service_role;
-- Catalog RLS reads grants. Use a private exact-grant predicate to avoid recursive RLS.
create function playground_private.can_read_community_item_grant_v1(p_instance uuid,p_item text)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and playground_private.active_session() and exists(
  select 1 from public.community_item_grants_v1 g
  join public.verified_contributions v on v.instance_id=g.instance_id
  join public.community_item_catalog_v1 c on c.item_id=g.item_id
  where g.instance_id=p_instance and g.item_id=p_item and g.revoked_at is null
    and v.participant=auth.uid() and c.approved)
$$;
revoke all on function playground_private.can_read_community_item_grant_v1(uuid,text) from public,anon,authenticated;
grant execute on function playground_private.can_read_community_item_grant_v1(uuid,text) to authenticated;
create policy own_active_item_grants on public.community_item_grants_v1 for select to authenticated
 using (revoked_at is null and playground_private.can_read_community_item_grant_v1(instance_id,item_id));
create policy approved_owned_item on public.community_item_catalog_v1 for select to authenticated
 using (approved and (select playground_private.active_session()) and exists(
 select 1 from public.community_item_grants_v1 g where g.item_id=community_item_catalog_v1.item_id));
-- A ledger cursor is a position, not authority; each read rechecks session and owner.
-- This is a live keyset page, not a historical snapshot across requests.
create function public.community_ledger_v1(p_limit integer default 50,p_before_at timestamptz default null,p_before_key text default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if not playground_private.active_session() then raise exception 'Active account required'; end if;
 if p_limit is null or p_limit not between 1 and 100
 or (p_before_at is null) <> (p_before_key is null)
 or (p_before_at is not null and not isfinite(p_before_at))
 or (p_before_key is not null and char_length(p_before_key) not between 1 and 180)
 then raise exception 'Invalid ledger pagination'; end if;
 with membership_names as (
 select x from jsonb_array_elements(public.list_my_communities()) as t(x)
 ), entries as (
 select m.joined_at as occurred_at,'membership:'||m.node_id as entry_key,
 jsonb_build_object('kind','membership','source','community_memberships','nodeId',m.node_id,
 'role','member','name',n.x->>'name','status',n.x->>'status','verification','membership_record') as payload
 from public.community_memberships m join membership_names n on n.x->>'id'=m.node_id where m.user_id=u
 union all
 select v.verified_at,'contribution:'||v.instance_id::text,
 jsonb_build_object('kind','contribution','source','verified_contributions','instanceId',v.instance_id,
 'missionId',v.mission_id,'version',v.version,'xpAward',v.xp_award,'verification','independent_review')
 from public.verified_contributions v where v.participant=u
 union all
 select i.updated_at,'mission:'||i.id::text,
 jsonb_build_object('kind','mission','source','mission_instances','instanceId',i.id,'missionId',i.mission_id,
 'version',i.version,'state',i.state,'revision',i.revision,'verification',
 case when v.instance_id is not null and i.state='verified' then 'independent_review' else 'workflow_record' end)
 from public.mission_instances i left join public.verified_contributions v on v.instance_id=i.id and v.participant=u
 where i.participant=u
 union all
 select g.granted_at,'inventory:'||g.instance_id::text||':'||g.item_id,
 jsonb_build_object('kind','inventory','source','community_item_grants_v1','instanceId',g.instance_id,
 'itemId',c.item_id,'name',c.name,'slot',c.slot,'verification','approved_item_reference')
 from public.community_item_grants_v1 g join public.community_item_catalog_v1 c on c.item_id=g.item_id
 join public.verified_contributions v on v.instance_id=g.instance_id and v.participant=u
 where c.approved and g.revoked_at is null
 ), windowed as (
 select * from entries where p_before_at is null or (occurred_at,entry_key)<(p_before_at,p_before_key)
 order by occurred_at desc,entry_key desc limit (p_limit+1)
 ), page as (select * from windowed order by occurred_at desc,entry_key desc limit p_limit)
 select jsonb_build_object('schemaVersion',1,'platformRole',(select role from public.roles where user_id=u),
 'progress',public.get_progress(),'progressSource','get_progress',
 'items',coalesce((select jsonb_agg(payload||jsonb_build_object('key',entry_key,'occurredAt',occurred_at)
 order by occurred_at desc,entry_key desc) from page),'[]'::jsonb),
 'nextCursor',case when (select count(*) from windowed)>p_limit then
 (select jsonb_build_object('beforeAt',occurred_at,'beforeKey',entry_key) from page order by occurred_at,entry_key limit 1) else null end,
 'wallet',coalesce((select jsonb_build_object('status','linked','network','devnet','source','wallet_links',
 'address',address,'verifiedAt',verified_at,'holdingsStatus','not_read') from public.wallet_links where user_id=u),
 jsonb_build_object('status','unlinked','network','devnet','holdingsStatus','not_read')),
 'privatePractice','excluded','simulatedAchievements','excluded') into result;
 return result;
end $$;
revoke all on function public.community_ledger_v1(integer,timestamptz,text) from public,anon,authenticated;
grant execute on function public.community_ledger_v1(integer,timestamptz,text) to authenticated;

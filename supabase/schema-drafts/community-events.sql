-- B-12 read-side candidate only. Do not apply hosted, seed real events, or enable RSVP.
-- Reuse the node and membership authorities; no community-specific store.
begin;
create table public.community_events_v1 (
 id uuid primary key default gen_random_uuid(),
 node_id text not null references public.nodes(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 140 and translate(title, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF', '') <> ''),
 summary text not null default '' check(char_length(summary)<=400),
 status text not null default 'draft' check(status in ('draft','published','cancelled')),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 format text not null check(format in ('online','in_world','in_person')),
 audience text not null default 'members' check(audience in ('public','members')),
 public_copy_approved boolean not null default false,
 physical_permission_confirmed boolean not null default false,
 check(isfinite(starts_at) and isfinite(ends_at) and ends_at>starts_at
   and starts_at >= '2000-01-01 00:00:00+00'::timestamptz
   and ends_at < '10000-01-01 00:00:00+00'::timestamptz),
 check(status<>'published' or public_copy_approved),
 check(status<>'published' or format<>'in_person' or physical_permission_confirmed)
);
alter table public.community_events_v1 enable row level security;
revoke all on public.community_events_v1 from public,anon,authenticated;
grant all on public.community_events_v1 to service_role;
create index community_events_v1_published_order on public.community_events_v1(node_id,starts_at,id)
 where status='published' and public_copy_approved;
-- Explicit projection: do not return the table row, audience, approval metadata or private details.
-- Public text needs manual review; no direct participant/steward writes or publication RPC here.
create function playground_private.community_events(p_node text) returns jsonb
 language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(
  jsonb_build_object(
   'id',e.id::text,'title',e.title,'summary',e.summary,'status','published',
   'startsAt',to_char(e.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
   'endsAt',to_char(e.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
   'format',e.format,'locationLabel',case e.format when 'online' then 'Online' when 'in_world' then 'In world'
     else case e.region when 'north-america' then 'North America' when 'south-america' then 'South America'
     when 'europe' then 'Europe' when 'asia' then 'Asia' when 'africa' then 'Africa' when 'oceania' then 'Oceania'
     else 'General region' end end,'url',null)
   order by e.starts_at,e.id),'[]'::jsonb)
 from (
  select v.id,v.title,v.summary,v.starts_at,v.ends_at,v.format,n.region
  from public.community_events_v1 v join public.nodes n on n.id=v.node_id
  where n.id=p_node and n.id<>'black-mountain-ranch' and n.status='verified' and n.node_type='community'
    and n.public_opt_in and n.consent_confirmed and n.verification_confirmed
    and v.status='published' and v.public_copy_approved and v.ends_at>now()
    and (v.format<>'in_person' or v.physical_permission_confirmed)
    and (v.audience='public' or (auth.uid() is not null and playground_private.active_session()
      and exists(select 1 from public.community_memberships m where m.node_id=n.id and m.user_id=auth.uid())))
  order by v.starts_at,v.id limit 20
 ) e
 $$;
revoke all on function playground_private.community_events(text) from public,anon,authenticated;
grant execute on function playground_private.community_events(text) to anon,authenticated;
create function public.community_events(p_node text) returns jsonb
 language sql stable security invoker set search_path='' as $$select playground_private.community_events(p_node)$$;
revoke all on function public.community_events(text) from public,anon,authenticated;
grant execute on function public.community_events(text) to anon,authenticated;
commit;

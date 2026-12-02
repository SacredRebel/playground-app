-- Candidate: CLI-generated migration and disposable gate required before merge.
create table public.community_memberships (
 user_id uuid not null references auth.users(id) on delete cascade,
 node_id text not null references public.nodes(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(user_id,node_id)
);
create table public.community_mission_links (
 node_id text not null references public.nodes(id) on delete cascade,
 mission_id text not null,
 version integer not null,
 primary key(node_id,mission_id,version),
 foreign key(mission_id,version) references public.missions(id,version) on delete cascade
);
alter table public.community_memberships enable row level security;
alter table public.community_mission_links enable row level security;
revoke all on public.community_memberships,public.community_mission_links from public,anon,authenticated;
grant select on public.community_memberships to authenticated;
grant all on public.community_memberships,public.community_mission_links to service_role;
create policy membership_owner_read on public.community_memberships for select to authenticated
 using(user_id=(select auth.uid()) and (select playground_private.active_session()));
create function playground_private.join_community(p_node text) returns void
 language plpgsql security definer set search_path='' as $$
 begin
 if not playground_private.active_session() then raise exception 'Active account required'; end if;
 perform 1 from public.nodes n where n.id=p_node and n.status='verified' and n.node_type='community' and n.public_opt_in and n.consent_confirmed and n.verification_confirmed for share;
 if not found then raise exception 'Verified community unavailable'; end if;
 insert into public.community_memberships(user_id,node_id) values(auth.uid(),p_node) on conflict do nothing;
 end $$;
create function playground_private.leave_community(p_node text) returns void
 language plpgsql security definer set search_path='' as $$
 begin
 if not playground_private.active_session() then raise exception 'Active account required'; end if;
 delete from public.community_memberships where user_id=auth.uid() and node_id=p_node;
 end $$;
create function playground_private.list_my_communities() returns jsonb
 language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',n.id,'name',case when n.public_opt_in and n.consent_confirmed then n.name else 'Unavailable community' end,'status',case when n.public_opt_in and n.consent_confirmed then n.status else 'unavailable' end) order by m.joined_at desc),'[]'::jsonb)
 from public.community_memberships m join public.nodes n on n.id=m.node_id
 where playground_private.active_session() and m.user_id=auth.uid()
 $$;
create function playground_private.community_missions(p_node text) returns jsonb
 language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(public.mission_json(m) order by m.id,m.version),'[]'::jsonb)
 from (select l.mission_id,l.version from public.community_mission_links l join public.nodes n on n.id=l.node_id
 join public.missions v on v.id=l.mission_id and v.version=l.version
 where n.id=p_node and n.status='verified' and n.node_type='community' and n.public_opt_in and n.consent_confirmed and n.verification_confirmed and v.status='published' and v.ends_at>now() order by l.mission_id,l.version limit 50) l
 join public.missions m on m.id=l.mission_id and m.version=l.version
 $$;
create function playground_private.set_community_mission(p_node text,p_mission text,p_version int,p_link boolean) returns void
 language plpgsql security definer set search_path='' as $$
 begin
 if not playground_private.is_program_admin() then raise exception 'Administrator required';end if;
 if p_link then
  perform 1 from public.nodes n where n.id=p_node and n.status='verified' and n.node_type='community' and n.public_opt_in and n.consent_confirmed and n.verification_confirmed for share;
  if not found then raise exception 'Verified community unavailable';end if;
  perform 1 from public.missions m where m.id=p_mission and m.version=p_version and m.status='published' and m.ends_at>now() for share;
  if not found then raise exception 'Published mission unavailable';end if;
  insert into public.community_mission_links(node_id,mission_id,version) values(p_node,p_mission,p_version) on conflict do nothing;
 else
  delete from public.community_mission_links where node_id=p_node and mission_id=p_mission and version=p_version;
 end if;
 end $$;
revoke all on function playground_private.join_community(text),playground_private.leave_community(text),playground_private.list_my_communities(),playground_private.community_missions(text),playground_private.set_community_mission(text,text,int,boolean) from public,anon,authenticated;
grant execute on function playground_private.join_community(text),playground_private.leave_community(text),playground_private.list_my_communities(),playground_private.set_community_mission(text,text,int,boolean) to authenticated;
grant execute on function playground_private.community_missions(text) to anon,authenticated;
create function public.join_community(p_node text) returns void language sql security invoker set search_path='' as $$select playground_private.join_community(p_node)$$;
create function public.leave_community(p_node text) returns void language sql security invoker set search_path='' as $$select playground_private.leave_community(p_node)$$;
create function public.list_my_communities() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.list_my_communities()$$;
create function public.community_missions(p_node text) returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.community_missions(p_node)$$;
create function public.set_community_mission(p_node text,p_mission text,p_version int,p_link boolean) returns void language sql security invoker set search_path='' as $$select playground_private.set_community_mission(p_node,p_mission,p_version,p_link)$$;
revoke all on function public.join_community(text),public.leave_community(text),public.list_my_communities(),public.community_missions(text),public.set_community_mission(text,text,int,boolean) from public,anon,authenticated;
grant execute on function public.join_community(text),public.leave_community(text),public.list_my_communities(),public.set_community_mission(text,text,int,boolean) to authenticated;
grant execute on function public.community_missions(text) to anon,authenticated;

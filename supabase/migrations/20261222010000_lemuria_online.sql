-- Online only. Do not publish, verify or overwrite a pre-existing node.
insert into public.nodes(id,name,region,description,status)
values ('lemuria','Lemuria','global','Online membership only. No land access.','concept')
on conflict (id) do nothing;
create or replace function playground_private.join_community(p_node text) returns void
 language plpgsql security definer set search_path='' as $$
 begin
 if not playground_private.active_session() then raise exception 'Active account required'; end if;
 perform 1 from public.nodes n where n.id=p_node and n.node_type='community' and (
   (n.id='lemuria' and n.status='concept') or
   (n.status='verified' and n.public_opt_in and n.consent_confirmed and n.verification_confirmed)) for share;
 if not found then raise exception 'Verified community unavailable'; end if;
 insert into public.community_memberships(user_id,node_id) values(auth.uid(),p_node) on conflict do nothing;
 end $$;
create or replace function playground_private.list_my_communities() returns jsonb
 language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',n.id,'name',case when n.id='lemuria' then 'Lemuria' when n.public_opt_in and n.consent_confirmed then n.name else 'Unavailable community' end,'status',case when n.id='lemuria' then 'online member' when n.public_opt_in and n.consent_confirmed then n.status else 'unavailable' end) order by m.joined_at desc),'[]'::jsonb)
 from public.community_memberships m join public.nodes n on n.id=m.node_id
 where playground_private.active_session() and m.user_id=auth.uid()
 $$;
notify pgrst, 'reload schema';

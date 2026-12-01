-- Restricted land research and explicit DEVNET QA founder delegation.
-- No public publication, purchase, transfer, or production reward activation.
create table public.land_candidates(
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 1 and 120),
 region text not null check(region in ('north-america','south-america','europe','africa','asia','oceania')),
 source_url text not null check(left(source_url,8)='https://' and char_length(source_url)<=1000 and position(chr(92) in source_url)=0),
 confidential_reference text not null default '' check(char_length(confidential_reference)<=500),
 notes text not null default '' check(char_length(notes)<=4000),
 status text not null default 'research' check(status in ('research','screening','hold','declined')),
 created_at timestamptz not null default now()
);
create table public.land_candidate_checks(
 candidate_id uuid not null references public.land_candidates(id) on delete cascade,
 check_key text not null check(check_key in ('title_consent','zoning','water','soil','hazards','habitat_heritage','access_consultation','feasibility')),
 result text not null check(result in ('pending','documented','concern')),
 source_reference text not null default '' check(char_length(source_reference)<=1000),
 reviewed_by uuid not null references auth.users(id),
 reviewed_at timestamptz not null default now(),
 primary key(candidate_id,check_key),
 check(result='pending' or char_length(btrim(source_reference))>0)
);
alter table public.land_candidates enable row level security;
alter table public.land_candidate_checks enable row level security;
revoke all on public.land_candidates,public.land_candidate_checks from public,anon,authenticated;
grant select,insert,update on public.land_candidates to authenticated;
grant select on public.land_candidate_checks to authenticated;
grant all on public.land_candidates,public.land_candidate_checks to service_role;
create policy land_admin_read on public.land_candidates for select to authenticated using((select playground_private.is_program_admin()));
create policy land_admin_insert on public.land_candidates for insert to authenticated with check((select playground_private.is_program_admin()));
create policy land_admin_update on public.land_candidates for update to authenticated using((select playground_private.is_program_admin())) with check((select playground_private.is_program_admin()));
create policy land_check_admin_read on public.land_candidate_checks for select to authenticated using((select playground_private.is_program_admin()));
create function playground_private.record_land_check(p_candidate uuid,p_key text,p_result text,p_reference text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not playground_private.is_program_admin() then raise exception 'Restricted research role required';end if;
 insert into public.land_candidate_checks(candidate_id,check_key,result,source_reference,reviewed_by) values(p_candidate,p_key,p_result,p_reference,auth.uid())
 on conflict(candidate_id,check_key) do update set result=excluded.result,source_reference=excluded.source_reference,reviewed_by=excluded.reviewed_by,reviewed_at=now();
end $$;
create function public.record_land_check(p_candidate uuid,p_key text,p_result text,p_reference text) returns void language sql security invoker set search_path='' as $$select playground_private.record_land_check(p_candidate,p_key,p_result,p_reference)$$;
revoke all on function playground_private.record_land_check(uuid,text,text,text),public.record_land_check(uuid,text,text,text) from public,anon,authenticated;
grant execute on function playground_private.record_land_check(uuid,text,text,text),public.record_land_check(uuid,text,text,text) to authenticated;
-- A generic program administrator is NOT a designated founder QA approver.
create table public.reward_qa_approvers(user_id uuid primary key references auth.users(id) on delete cascade,enabled boolean not null default false);
alter table public.reward_qa_approvers enable row level security;
revoke all on public.reward_qa_approvers from public,anon,authenticated;
grant all on public.reward_qa_approvers to service_role;
create function playground_private.is_qa_approver() returns boolean language sql stable security definer set search_path='' as $$
select coalesce(playground_private.is_program_admin() and exists(select 1 from public.reward_qa_approvers where user_id=auth.uid() and enabled),false)
$$;
revoke all on function playground_private.is_qa_approver() from public,anon,authenticated;
grant execute on function playground_private.is_qa_approver() to authenticated;
create function playground_private.reward_qa_queue() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not playground_private.is_qa_approver() then raise exception 'Designated QA approver required';end if;
 return jsonb_build_object('enabled',(select enabled from public.reward_qa_control where singleton),'items',coalesce((select jsonb_agg(to_jsonb(q)) from (select v.instance_id,o.id offer_id,v.mission_id,v.version,o.amount::text base_units,o.ends_at,case when w.user_id is null then false else true end wallet_verified from public.verified_contributions v join public.reward_qa_offers o on o.mission_id=v.mission_id and o.version=v.version left join public.wallet_links w on w.user_id=v.participant where o.enabled and o.ends_at>now() and v.participant<>auth.uid() and v.reviewer<>auth.uid() and not exists(select 1 from public.reward_qa_intents i where i.instance_id=v.instance_id) order by o.ends_at,v.instance_id limit 100) q),'[]'::jsonb));
end $$;
create function public.reward_qa_queue() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.reward_qa_queue()$$;
create function playground_private.approve_reward_qa(p_instance uuid,p_offer uuid) returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not playground_private.is_qa_approver() then raise exception 'Designated QA approver required';end if;
 return public.reserve_reward_qa(p_instance,p_offer,auth.uid());
end $$;
create function public.approve_reward_qa(p_instance uuid,p_offer uuid) returns uuid language sql security invoker set search_path='' as $$select playground_private.approve_reward_qa(p_instance,p_offer)$$;
revoke all on function playground_private.reward_qa_queue(),public.reward_qa_queue(),playground_private.approve_reward_qa(uuid,uuid),public.approve_reward_qa(uuid,uuid) from public,anon,authenticated;
grant execute on function playground_private.reward_qa_queue(),public.reward_qa_queue(),playground_private.approve_reward_qa(uuid,uuid),public.approve_reward_qa(uuid,uuid) to authenticated;

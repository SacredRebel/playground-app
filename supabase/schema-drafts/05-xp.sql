-- Candidate, not deployed. Steward assignment is explicit; only assigned reviewers may act.
create table public.review_assignments(instance_id uuid references public.mission_instances(id) on delete cascade,reviewer uuid references auth.users(id),primary key(instance_id,reviewer));
create table public.xp_events(instance_id uuid primary key references public.mission_instances(id) on delete cascade,participant uuid not null references public.profiles(id) on delete cascade,xp int not null check(xp between 0 and 250),created_at timestamptz not null default now());
alter table public.review_assignments enable row level security;
alter table public.xp_events enable row level security;
revoke all on public.review_assignments,public.xp_events from anon,authenticated;
grant select on public.review_assignments,public.xp_events to authenticated;
create policy assigned_to_me on public.review_assignments for select to authenticated using(reviewer=(select auth.uid()));
create policy own_xp on public.xp_events for select to authenticated using(participant=(select auth.uid()));
create policy assigned_instance on public.mission_instances for select to authenticated using(exists(select 1 from public.review_assignments a where a.instance_id=id and a.reviewer=(select auth.uid())) and exists(select 1 from public.roles r where r.user_id=(select auth.uid()) and r.role in ('steward','admin')));
create policy assigned_evidence on public.evidence_text for select to authenticated using(exists(select 1 from public.review_assignments a where a.instance_id=evidence_text.instance_id and a.reviewer=(select auth.uid())) and exists(select 1 from public.roles r where r.user_id=(select auth.uid()) and r.role in ('steward','admin')));
create function public.review_contribution(p_instance uuid,p_revision int,p_decision text,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.mission_instances%rowtype;u uuid:=auth.uid();m public.missions%rowtype;begin
 if u is null or not exists(select 1 from public.roles where user_id=u and role in ('steward','admin')) or not exists(select 1 from public.review_assignments where instance_id=p_instance and reviewer=u) then raise exception 'Reviewer not authorized';end if;
 select * into i from public.mission_instances where id=p_instance for update;
 if not found or i.participant=u then raise exception 'Review unavailable';end if;
 if exists(select 1 from public.reviews where instance_id=i.id and revision=p_revision and reviewer=u and decision=p_decision and reason=p_reason) then return jsonb_build_object('state',i.state,'revision',i.revision);end if;
 if i.state<>'submitted' or i.revision<>p_revision or p_decision is null or p_decision not in ('verified','needs_changes','rejected') or p_reason is null or char_length(btrim(p_reason)) not between 1 and 2000 then raise exception 'Invalid review';end if;
 insert into public.reviews(instance_id,revision,reviewer,decision,reason) values(i.id,i.revision,u,p_decision,p_reason);
 update public.mission_instances set state=p_decision,updated_at=now() where id=i.id;
 if p_decision='verified' then select * into m from public.missions where id=i.mission_id and version=i.version;insert into public.xp_events(instance_id,participant,xp) values(i.id,i.participant,m.xp) on conflict(instance_id) do nothing;end if;
 return jsonb_build_object('state',p_decision,'revision',i.revision);
end $$;
revoke all on function public.review_contribution(uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.review_contribution(uuid,int,text,text) to authenticated;
create function public.get_progress() returns jsonb language sql security invoker set search_path='' as $$
 with x as (select coalesce(sum(xp),0) total,count(*) completed from public.xp_events where participant=auth.uid())
 select jsonb_build_object('verifiedXp',total,'rank',case when total>=10000 then 'Regenerative Pioneer' when total>=5000 then 'Guardian' when total>=1500 then 'Builder' when total>=500 then 'Steward' when total>=100 then 'Sprout' else 'Seed' end,'badges',case when completed>0 then jsonb_build_array('First Step') else '[]'::jsonb end,'completedCount',completed,'activeCount',(select count(*) from public.mission_instances where participant=auth.uid() and state in ('accepted','submitted','needs_changes','appealed'))) from x
$$;
revoke all on function public.get_progress() from public,anon,authenticated;
grant execute on function public.get_progress() to authenticated;
-- No public leaderboard until consent and suppression logic have been independently tested.

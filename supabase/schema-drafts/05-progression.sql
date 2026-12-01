-- Phase 5: use the unique verified_contributions record as the XP ledger. No second award table.
-- All derived values come from trusted review output; no public writes.
create table public.progression_preferences(user_id uuid primary key references auth.users(id) on delete cascade,leaderboard_opt_in boolean not null default false,region text not null default 'global' check(region in ('global','africa','asia','europe','north-america','south-america','oceania')),alias text not null unique default ('Explorer-'||replace(gen_random_uuid()::text,'-','')));
alter table public.progression_preferences enable row level security;
revoke all on public.progression_preferences from public,anon,authenticated;
grant select(user_id,leaderboard_opt_in,region),insert(user_id,leaderboard_opt_in,region),update(leaderboard_opt_in,region) on public.progression_preferences to authenticated;
grant all on public.progression_preferences to service_role;
create policy pref_read on public.progression_preferences for select to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy pref_insert on public.progression_preferences for insert to authenticated with check(user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy pref_update on public.progression_preferences for update to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session())) with check(user_id=(select auth.uid()) and (select playground_private.active_session()));
create function playground_private.progress() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();total bigint;completed bigint;skills jsonb;days int;streak int;longest int;badges jsonb:='[]'::jsonb;categories int;today date:=(now() at time zone 'UTC')::date;
begin
 if not playground_private.active_session() then raise exception 'Active session required';end if;
 select coalesce(sum(xp_award),0),count(*),count(distinct (verified_at at time zone 'UTC')::date) into total,completed,days from public.verified_contributions where participant=u;
 select coalesce(jsonb_object_agg(category,n),'{}'::jsonb),count(*) into skills,categories from (select m.category,count(distinct v.mission_id) n from public.verified_contributions v join public.missions m on m.id=v.mission_id and m.version=v.version where v.participant=u group by m.category) q;
 with d as(select distinct (verified_at at time zone 'UTC')::date as observation_date from public.verified_contributions where participant=u), numbered as(select observation_date,row_number() over(order by observation_date desc)::int n from d),latest as(select max(observation_date) as latest_date from d) select coalesce(count(*) filter(where numbered.observation_date=latest.latest_date-(n-1) and latest.latest_date>=today-1),0)::int into streak from numbered cross join latest;
 with d as(select distinct (verified_at at time zone 'UTC')::date as observation_date from public.verified_contributions where participant=u), groups as(select observation_date-row_number() over(order by observation_date)::int as grp from d),runs as(select count(*) n from groups group by grp) select coalesce(max(n),0)::int into longest from runs;
 if completed>0 then badges:=badges||jsonb_build_array('First Step');end if;
 if coalesce((skills->>'water')::int,0)>=3 then badges:=badges||jsonb_build_array('Watershed Observer');end if;
 if coalesce((skills->>'soil')::int,0)>=5 then badges:=badges||jsonb_build_array('Soil Steward');end if;
 if coalesce((skills->>'community')::int,0)+coalesce((skills->>'network')::int,0)>=5 then badges:=badges||jsonb_build_array('Community Connector');end if;
 if coalesce((skills->>'education')::int,0)>=3 then badges:=badges||jsonb_build_array('Learning Guide');end if;
 if coalesce((skills->>'technology')::int,0)>=3 then badges:=badges||jsonb_build_array('Digital Builder');end if;
 if coalesce((skills->>'media')::int,0)>=3 then badges:=badges||jsonb_build_array('Creative Storyteller');end if;
 if coalesce((skills->>'biodiversity')::int,0)>=5 then badges:=badges||jsonb_build_array('Guardian of Biodiversity');end if;
 if coalesce((skills->>'energy')::int,0)>=5 then badges:=badges||jsonb_build_array('Circular Maker');end if;
 if coalesce((skills->>'land')::int,0)>=3 then badges:=badges||jsonb_build_array('Land Planner');end if;
 if categories>=5 then badges:=badges||jsonb_build_array('Cross-Pillar Explorer');end if;
 if longest>=3 then badges:=badges||jsonb_build_array('Three-day contribution streak');end if;
 if total>=10000 and categories>=8 then badges:=badges||jsonb_build_array('Regenerative Pioneer');end if;
 return jsonb_build_object('verifiedXp',total,'rank',case when total>=10000 then 'Regenerative Pioneer' when total>=5000 then 'Guardian' when total>=1500 then 'Builder' when total>=500 then 'Steward' when total>=100 then 'Sprout' else 'Seed' end,'badges',badges,'skills',skills,'streak',streak,'distinctDays',days,'completedCount',completed,'activeCount',(select count(*) from public.mission_instances where participant=u and state in ('accepted','submitted','needs_changes','appealed')));
end $$;
revoke all on function playground_private.progress() from public,anon,authenticated;grant execute on function playground_private.progress() to authenticated;
create function public.get_progress() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.progress()$$;
revoke all on function public.get_progress() from public,anon,authenticated;grant execute on function public.get_progress() to authenticated;
create function playground_private.leaderboard(p_region text,p_category text) returns jsonb language sql stable security definer set search_path='' as $$
with totals as(select p.alias,sum(v.xp_award) xp from public.progression_preferences p join public.verified_contributions v on v.participant=p.user_id join public.missions m on m.id=v.mission_id and m.version=v.version where p.leaderboard_opt_in and (p_region='global' or p.region=p_region) and (p_category='all' or m.category=p_category) group by p.alias),top_rows as(select * from totals order by xp desc,alias limit 50)
select case when (select count(*) from totals)<10 then jsonb_build_object('suppressed',true,'entries','[]'::jsonb) else jsonb_build_object('suppressed',false,'entries',(select jsonb_agg(jsonb_build_object('alias',alias,'xp',xp) order by xp desc,alias) from top_rows)) end
$$;
grant usage on schema playground_private to anon;
revoke all on function playground_private.leaderboard(text,text) from public,anon,authenticated;grant execute on function playground_private.leaderboard(text,text) to anon,authenticated;
create function public.leaderboard(p_region text default 'global',p_category text default 'all') returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.leaderboard(p_region,p_category)$$;
revoke all on function public.leaderboard(text,text) from public,anon,authenticated;grant execute on function public.leaderboard(text,text) to anon,authenticated;
create table public.game_teams(id uuid primary key default gen_random_uuid(),title text not null check(char_length(title) between 1 and 80),region text not null default 'global',open boolean not null default false);
create table public.team_members(user_id uuid primary key references auth.users(id) on delete cascade,team_id uuid not null references public.game_teams(id),joined_at timestamptz not null default now());
create table public.team_contributions(instance_id uuid primary key references public.verified_contributions(instance_id) on delete cascade,team_id uuid not null references public.game_teams(id));
create table public.game_campaigns(id uuid primary key default gen_random_uuid(),title text not null,description text not null,region text not null default 'global',starts_at timestamptz not null,ends_at timestamptz not null,published boolean not null default false,check(ends_at>starts_at));
create table public.campaign_missions(campaign_id uuid references public.game_campaigns(id) on delete cascade,mission_id text not null,version int not null,primary key(campaign_id,mission_id,version),foreign key(mission_id,version) references public.missions(id,version));
do $$declare t text;begin foreach t in array array['game_teams','team_members','team_contributions','game_campaigns','campaign_missions'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end $$;
grant select on public.team_members to authenticated;
create policy membership_read on public.team_members for select to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session()));
create function playground_private.join_team(p_team uuid) returns void language plpgsql security definer set search_path='' as $$begin
 if not playground_private.active_session() then raise exception 'Active session required';end if;
 if p_team is null then delete from public.team_members where user_id=auth.uid();return;end if;
 if not exists(select 1 from public.game_teams where id=p_team and open) then raise exception 'Team unavailable';end if;
 insert into public.team_members(user_id,team_id) values(auth.uid(),p_team) on conflict(user_id) do update set team_id=excluded.team_id,joined_at=now();
end $$;
revoke all on function playground_private.join_team(uuid) from public,anon,authenticated;grant execute on function playground_private.join_team(uuid) to authenticated;
create function public.join_team(p_team uuid) returns void language sql security invoker set search_path='' as $$select playground_private.join_team(p_team)$$;
revoke all on function public.join_team(uuid) from public,anon,authenticated;grant execute on function public.join_team(uuid) to authenticated;
create function playground_private.record_team_credit() returns trigger language plpgsql security definer set search_path='' as $$begin
 insert into public.team_contributions(instance_id,team_id) select new.instance_id,tm.team_id from public.team_members tm join public.game_teams t on t.id=tm.team_id where tm.user_id=new.participant and t.open on conflict do nothing;return new;
end $$;
revoke all on function playground_private.record_team_credit() from public,anon,authenticated;
create trigger verified_team_credit after insert on public.verified_contributions for each row execute function playground_private.record_team_credit();
create function playground_private.game_world() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('teams',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'region',region)),'[]'::jsonb) from public.game_teams where open),'campaigns',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'description',description,'region',region,'starts_at',starts_at,'ends_at',ends_at)),'[]'::jsonb) from public.game_campaigns where published and now() between starts_at and ends_at),'verifiedContributions',(select case when count(distinct participant)>=10 then count(*) else null end from public.verified_contributions))
$$;
revoke all on function playground_private.game_world() from public,anon,authenticated;grant execute on function playground_private.game_world() to anon,authenticated;
create function public.game_world() returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.game_world()$$;
revoke all on function public.game_world() from public,anon,authenticated;grant execute on function public.game_world() to anon,authenticated;
-- Campaign mapping and team creation are service-operator-only, no public member roster.
create function playground_private.campaign_catalog(p_campaign uuid) returns jsonb language sql stable security definer set search_path='' as $$select coalesce(jsonb_agg(public.mission_json(m)),'[]'::jsonb) from public.campaign_missions cm join public.game_campaigns c on c.id=cm.campaign_id join public.missions m on m.id=cm.mission_id and m.version=cm.version where c.id=p_campaign and c.published and now() between c.starts_at and c.ends_at and m.status='published'$$;
revoke all on function playground_private.campaign_catalog(uuid) from public,anon,authenticated;grant execute on function playground_private.campaign_catalog(uuid) to anon,authenticated;
create function public.campaign_catalog(p_campaign uuid) returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.campaign_catalog(p_campaign)$$;
revoke all on function public.campaign_catalog(uuid) from public,anon,authenticated;grant execute on function public.campaign_catalog(uuid) to anon,authenticated;

-- Broad regions are discovery metadata, never precise participant locations.
alter table public.missions add column region_code text not null default 'global' check(region_code in ('global','africa','asia','europe','north-america','south-america','oceania'));
alter table public.game_teams add constraint team_region check(region in ('global','africa','asia','europe','north-america','south-america','oceania'));
alter table public.game_campaigns add constraint campaign_region check(region in ('global','africa','asia','europe','north-america','south-america','oceania'));
alter table public.game_campaigns add constraint campaign_content check(char_length(btrim(title)) between 1 and 80 and char_length(btrim(description)) between 1 and 2000);
create or replace function public.mission_json(m public.missions) returns jsonb language sql immutable set search_path='' as $$ select jsonb_build_object('id',m.id,'version',m.version,'title',m.title,'category',m.category,'difficulty',m.difficulty,'expectedMinutes',m.expected_minutes,'xp',m.xp,'status',m.status,'rewardMode','xp_only','rewardOfferId',null,'steps',m.steps,'successCriteria',m.success_criteria,'evidenceRequirements',m.evidence_requirements,'safetyNotes',m.safety_notes,'requiredPermissions',m.required_permissions,'accessibilityNotes',m.accessibility_notes,'regionScope',m.region_scope,'regionCode',m.region_code,'capacity',m.capacity,'endsAt',m.ends_at) $$;
create or replace function public.list_missions(p_filters jsonb default '{}'::jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
with f as (select greatest(0,coalesce(nullif(p_filters->>'cursor','')::int,0)) as offset_n,least(50,greatest(1,coalesce((p_filters->>'limit')::int,12))) as lim),
q as (select m.*,row_number() over(order by id,version) as n from public.missions m where status='published' and (coalesce(p_filters->>'search','')='' or title ilike '%'||(p_filters->>'search')||'%') and (coalesce(p_filters->>'category','')='' or category=p_filters->>'category') and (coalesce(p_filters->>'difficulty','')='' or difficulty=p_filters->>'difficulty') and (coalesce(p_filters->>'regionScope','')='' or region_scope=p_filters->>'regionScope') and (coalesce(p_filters->>'regionCode','')='' or region_code=p_filters->>'regionCode') and (p_filters->>'maxMinutes' is null or expected_minutes<=(p_filters->>'maxMinutes')::int)),
p as(select q.* from q,f where n>offset_n and n<=offset_n+lim+1)
select jsonb_build_object('items',coalesce(jsonb_agg(public.mission_json(m) order by p.id,p.version) filter(where p.n<=(select offset_n+lim from f)),'[]'::jsonb),'nextCursor',case when count(*)>(select lim from f) then (select (offset_n+lim)::text from f) else null end) from p join public.missions m using(id,version)
$$;
create table public.team_missions(team_id uuid references public.game_teams(id) on delete cascade,mission_id text not null,version int not null,primary key(team_id,mission_id,version),foreign key(mission_id,version) references public.missions(id,version));
alter table public.team_missions enable row level security;
revoke all on public.team_missions from public,anon,authenticated;
grant all on public.team_missions to service_role;
do $$declare t text;begin foreach t in array array['game_teams','game_campaigns','campaign_missions','team_missions'] loop
 execute format('grant select,insert,update on public.%I to authenticated',t);
 execute format('create policy operator_read on public.%I for select to authenticated using ((select playground_private.is_program_admin()))',t);
 execute format('create policy operator_insert on public.%I for insert to authenticated with check ((select playground_private.is_program_admin()))',t);
 execute format('create policy operator_update on public.%I for update to authenticated using ((select playground_private.is_program_admin())) with check ((select playground_private.is_program_admin()))',t);
end loop;end $$;
create function playground_private.team_catalog(p_team uuid) returns jsonb language sql stable security definer set search_path='' as $$select coalesce(jsonb_agg(public.mission_json(m)),'[]'::jsonb) from public.team_missions tm join public.game_teams t on t.id=tm.team_id join public.missions m on m.id=tm.mission_id and m.version=tm.version where t.id=p_team and t.open and m.status='published'$$;
revoke all on function playground_private.team_catalog(uuid) from public,anon,authenticated;grant execute on function playground_private.team_catalog(uuid) to anon,authenticated;
create function public.team_catalog(p_team uuid) returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.team_catalog(p_team)$$;
revoke all on function public.team_catalog(uuid) from public,anon,authenticated;grant execute on function public.team_catalog(uuid) to anon,authenticated;
create or replace function playground_private.game_world() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('teams',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'region',t.region,'verifiedCount',(select case when count(distinct v.participant)>=10 then count(*) else null end from public.team_contributions tc join public.verified_contributions v on v.instance_id=tc.instance_id where tc.team_id=t.id))),'[]'::jsonb) from public.game_teams t where t.open),'campaigns',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'description',c.description,'region',c.region,'starts_at',c.starts_at,'ends_at',c.ends_at,'verifiedCount',(select case when count(distinct v.participant)>=10 then count(*) else null end from public.verified_contributions v join public.campaign_missions cm on cm.mission_id=v.mission_id and cm.version=v.version where cm.campaign_id=c.id and v.verified_at between c.starts_at and c.ends_at))),'[]'::jsonb) from public.game_campaigns c where c.published and now() between c.starts_at and c.ends_at),'verifiedContributions',(select case when count(distinct participant)>=10 then count(*) else null end from public.verified_contributions),'regionalImpact',(select coalesce(jsonb_agg(jsonb_build_object('region',region,'verifiedCount',n)),'[]'::jsonb) from (select p.region,count(*) n from public.progression_preferences p join public.verified_contributions v on v.participant=p.user_id where p.leaderboard_opt_in and p.region<>'global' group by p.region having count(distinct v.participant)>=10) grouped))
$$;

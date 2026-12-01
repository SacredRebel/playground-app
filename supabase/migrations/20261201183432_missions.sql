-- Candidate; test locally before generating migration.
create table public.missions (
 id text not null,version integer not null check(version>0),status text not null default 'draft' check(status in ('draft','published','paused','retired')),
 title text not null,category text not null,difficulty text not null check(difficulty in ('beginner','intermediate','advanced')),
 expected_minutes integer not null check(expected_minutes>0),xp integer not null check(xp between 0 and 250),
 steps jsonb not null default '[]',success_criteria text not null,evidence_requirements jsonb not null default '[]',
 safety_notes text not null,required_permissions text not null,accessibility_notes text not null,region_scope text not null,
 capacity integer check(capacity>0),ends_at timestamptz,primary key(id,version),
 check(jsonb_typeof(steps)='array' and jsonb_typeof(evidence_requirements)='array'),
 check(status='draft' or (jsonb_array_length(steps)>0 and jsonb_array_length(evidence_requirements)>0 and capacity is not null and ends_at is not null))
);
alter table public.missions enable row level security;
revoke all on public.missions from public,anon,authenticated;
grant select on public.missions to anon,authenticated;
grant insert,update on public.missions to authenticated;
grant all on public.missions to service_role;
create policy published_catalog on public.missions for select to anon,authenticated using (status='published');
create function playground_private.mission_staff() returns boolean language sql stable security invoker set search_path='' as $$ select playground_private.active_session() and exists(select 1 from public.roles where user_id=auth.uid() and role in ('steward','admin')) $$;
revoke all on function playground_private.mission_staff() from public,anon,authenticated;
grant execute on function playground_private.mission_staff() to authenticated;
create policy staff_read on public.missions for select to authenticated using ((select playground_private.mission_staff()));
create policy staff_insert on public.missions for insert to authenticated with check (status='draft' and (select playground_private.mission_staff()));
create policy staff_update on public.missions for update to authenticated using ((select playground_private.mission_staff())) with check ((select playground_private.mission_staff()));
create function public.prevent_published_edit() returns trigger language plpgsql set search_path='' as $$ begin
 if old.status <> 'draft' and (to_jsonb(old)-'status') is distinct from (to_jsonb(new)-'status') then raise exception 'Published version immutable'; end if;
 if old.status <> 'draft' and new.status='draft' then raise exception 'Cannot revert to draft'; end if;
 if old.status='retired' and new.status<>old.status then raise exception 'Retired version is final';end if;
 if old.status='draft' and new.status not in ('draft','published') then raise exception 'Publish before changing status';end if;
 if new.status='published' and old.status<>'published' and (new.ends_at<=now() or new.capacity is null or new.steps='[]'::jsonb or new.evidence_requirements='[]'::jsonb or exists(select 1 from jsonb_array_elements(new.steps) a where jsonb_typeof(a)<>'string' or btrim(a#>>'{}')='') or exists(select 1 from jsonb_array_elements(new.evidence_requirements) a where jsonb_typeof(a)<>'string' or btrim(a#>>'{}')='') or btrim(new.safety_notes)='' or btrim(new.required_permissions)='' or btrim(new.accessibility_notes)='' or btrim(new.success_criteria)='') then raise exception 'Activation requirements missing';end if;
 return new; end $$;
create trigger mission_version_immutable before update on public.missions for each row execute function public.prevent_published_edit();
-- Draft import and staff publishing need server authorization and explicit steward approval. No public mutation grants.

-- Server read contract; ordinary callers can only see published rows, even if staff can edit drafts.
create function public.mission_json(m public.missions) returns jsonb language sql immutable set search_path='' as $$ select jsonb_build_object('id',m.id,'version',m.version,'title',m.title,'category',m.category,'difficulty',m.difficulty,'expectedMinutes',m.expected_minutes,'xp',m.xp,'status',m.status,'rewardMode','xp_only','rewardOfferId',null,'steps',m.steps,'successCriteria',m.success_criteria,'evidenceRequirements',m.evidence_requirements,'safetyNotes',m.safety_notes,'requiredPermissions',m.required_permissions,'accessibilityNotes',m.accessibility_notes,'regionScope',m.region_scope,'capacity',m.capacity,'endsAt',m.ends_at) $$;
revoke all on function public.mission_json(public.missions) from public;
grant execute on function public.mission_json(public.missions) to anon,authenticated;
create function public.list_missions(p_filters jsonb default '{}'::jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
with f as (select greatest(0,coalesce(nullif(p_filters->>'cursor','')::int,0)) as offset_n,least(50,greatest(1,coalesce((p_filters->>'limit')::int,12))) as lim),
q as (select m.*,row_number() over(order by id,version) as n from public.missions m where status='published' and (coalesce(p_filters->>'search','')='' or title ilike '%'||(p_filters->>'search')||'%') and (coalesce(p_filters->>'category','')='' or category=p_filters->>'category') and (coalesce(p_filters->>'difficulty','')='' or difficulty=p_filters->>'difficulty') and (coalesce(p_filters->>'regionScope','')='' or region_scope=p_filters->>'regionScope') and (p_filters->>'maxMinutes' is null or expected_minutes<=(p_filters->>'maxMinutes')::int)),
p as(select q.* from q,f where n>offset_n and n<=offset_n+lim+1)
select jsonb_build_object('items',coalesce(jsonb_agg(public.mission_json(m) order by p.id,p.version) filter(where p.n<=(select offset_n+lim from f)),'[]'::jsonb),'nextCursor',case when count(*)>(select lim from f) then (select (offset_n+lim)::text from f) else null end) from p join public.missions m using(id,version)
$$;
revoke all on function public.list_missions(jsonb) from public;
grant execute on function public.list_missions(jsonb) to anon,authenticated;
create function public.get_mission(p_ref jsonb) returns jsonb language sql stable security invoker set search_path='' as $$ select public.mission_json(m) from public.missions m where status='published' and id=p_ref->>'id' and version=(p_ref->>'version')::int $$;
revoke all on function public.get_mission(jsonb) from public;
grant execute on function public.get_mission(jsonb) to anon,authenticated;

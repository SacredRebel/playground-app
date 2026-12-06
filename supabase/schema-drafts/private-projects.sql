-- B-10 private project/task candidate. Existing mission instances and verified_contributions remain authority.
-- No shared project membership model, public publication, GitHub import or hosted migration.
begin;
create table public.project_records_v1 (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 120),
 description text not null default '' check(char_length(description)<=4000),
 revision integer not null default 0 check(revision>=0),
 archived_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.project_tasks_v1 (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.project_records_v1(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 160),
 description text not null default '' check(char_length(description)<=4000),
 revision integer not null default 0 check(revision>=0),
 archived_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(project_id,id)
);
create table public.project_task_links_v1 (
 task_id uuid primary key references public.project_tasks_v1(id) on delete cascade,
 instance_id uuid not null unique references public.mission_instances(id) on delete cascade,
 linked_at timestamptz not null default now()
);
create table public.project_logs_v1 (
 id uuid primary key,
 project_id uuid not null references public.project_records_v1(id) on delete cascade,
 task_id uuid,
 body text not null check(char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
 created_at timestamptz not null default now(),
 foreign key(project_id,task_id) references public.project_tasks_v1(project_id,id) on delete cascade
);
create index project_records_v1_owner on public.project_records_v1(owner_id,updated_at,id);
create index project_tasks_v1_project on public.project_tasks_v1(project_id,created_at,id);
create index project_logs_v1_project on public.project_logs_v1(project_id,created_at,id);
do $$ declare t text; begin
 foreach t in array array['project_records_v1','project_tasks_v1','project_task_links_v1','project_logs_v1'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
create function playground_private.owns_project_v1(p_id uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select playground_private.active_session() and exists(
  select 1 from public.project_records_v1 p where p.id=p_id and p.owner_id=auth.uid())
 $$;
revoke all on function playground_private.owns_project_v1(uuid) from public,anon,authenticated;
grant execute on function playground_private.owns_project_v1(uuid) to authenticated;
create policy project_owner on public.project_records_v1 for select to authenticated
 using(owner_id=(select auth.uid()) and (select playground_private.active_session()));
create policy task_owner on public.project_tasks_v1 for select to authenticated
 using(playground_private.owns_project_v1(project_id));
create policy link_owner on public.project_task_links_v1 for select to authenticated
 using(exists(select 1 from public.project_tasks_v1 t where t.id=task_id and playground_private.owns_project_v1(t.project_id)));
create policy log_owner on public.project_logs_v1 for select to authenticated
 using(playground_private.owns_project_v1(project_id));
-- Expected revision -1 creates a new record; identical create retry is safe.
-- Revision changes are compare-and-swap; no last-writer-wins.
create function playground_private.save_project_v1(p_id uuid,p_expected integer,p_title text,p_description text,p_archive boolean)
 returns public.project_records_v1 language plpgsql security definer set search_path='' as $$
 declare p public.project_records_v1%rowtype; u uuid:=auth.uid();
 begin
 if not playground_private.active_session() or p_id is null or p_expected is null or p_expected< -1
 or p_title is null or p_title !~ '[^[:space:]]' or char_length(btrim(p_title)) not between 1 and 120
 or p_description is null or char_length(p_description)>4000 or p_archive is null then raise exception 'Invalid project request'; end if;
 if p_expected=-1 then
  if p_archive then raise exception 'Cannot create archived project'; end if;
  insert into public.project_records_v1(id,owner_id,title,description) values(p_id,u,btrim(p_title),p_description) on conflict(id) do nothing;
  select * into p from public.project_records_v1 where id=p_id and owner_id=u for update;
  if not found or p.revision<>0 or p.title<>btrim(p_title) or p.description<>p_description or p.archived_at is not null then raise exception 'Project create conflict'; end if;
  return p;
 end if;
 select * into p from public.project_records_v1 where id=p_id and owner_id=u for update;
 if not found or p.revision<>p_expected then raise exception 'Project unavailable or revision conflict'; end if;
 update public.project_records_v1 set title=btrim(p_title),description=p_description,revision=revision+1,
 archived_at=case when p_archive then coalesce(archived_at,now()) else null end,updated_at=now()
 where id=p.id returning * into p;
 return p;
 end $$;
create function playground_private.save_project_task_v1(p_project uuid,p_id uuid,p_expected integer,p_title text,p_description text,p_archive boolean)
 returns public.project_tasks_v1 language plpgsql security definer set search_path='' as $$
 declare p public.project_records_v1%rowtype;t public.project_tasks_v1%rowtype;
 begin
 if not playground_private.active_session() or p_id is null or p_expected is null or p_expected< -1
 or p_title is null or p_title !~ '[^[:space:]]' or char_length(btrim(p_title)) not between 1 and 160
 or p_description is null or char_length(p_description)>4000 or p_archive is null then raise exception 'Invalid task request'; end if;
 select * into p from public.project_records_v1 where id=p_project and owner_id=auth.uid() for update;
 if not found or p.archived_at is not null then raise exception 'Project unavailable'; end if;
 if p_expected=-1 then
  if p_archive then raise exception 'Cannot create archived task'; end if;
  insert into public.project_tasks_v1(id,project_id,title,description) values(p_id,p.id,btrim(p_title),p_description) on conflict(id) do nothing;
  select * into t from public.project_tasks_v1 where id=p_id and project_id=p.id for update;
  if not found or t.revision<>0 or t.title<>btrim(p_title) or t.description<>p_description or t.archived_at is not null then raise exception 'Task create conflict'; end if;
  return t;
 end if;
 select * into t from public.project_tasks_v1 where id=p_id and project_id=p.id for update;
 if not found or t.revision<>p_expected then raise exception 'Task unavailable or revision conflict'; end if;
 update public.project_tasks_v1 set title=btrim(p_title),description=p_description,revision=revision+1,
 archived_at=case when p_archive then coalesce(archived_at,now()) else null end,updated_at=now()
 where id=t.id returning * into t;
 return t;
 end $$;
-- Lock the same mission row as stage/submit/review. Only a pre-evidence accepted instance can be linked.
-- Association cannot be moved, removed or backfilled by a browser, even after verification.
create function playground_private.link_project_task_v1(p_project uuid,p_task uuid,p_instance uuid)
 returns public.project_task_links_v1 language plpgsql security definer set search_path='' as $$
 declare p public.project_records_v1%rowtype;t public.project_tasks_v1%rowtype;i public.mission_instances%rowtype;l public.project_task_links_v1%rowtype;
 begin
 if not playground_private.active_session() or p_instance is null then raise exception 'Active owner required'; end if;
 select * into p from public.project_records_v1 where id=p_project and owner_id=auth.uid() for update;
 if not found then raise exception 'Project unavailable'; end if;
 select * into t from public.project_tasks_v1 where id=p_task and project_id=p.id for update;
 if not found then raise exception 'Task unavailable'; end if;
 select * into l from public.project_task_links_v1 where task_id=t.id;
 if found then
  if l.instance_id=p_instance then return l; end if;
  raise exception 'Task association is immutable';
 end if;
 if p.archived_at is not null or t.archived_at is not null then raise exception 'Archived task or project'; end if;
 select * into i from public.mission_instances where id=p_instance and participant=auth.uid() for update;
 if not found or i.state<>'accepted' or i.revision<>0
 or exists(select 1 from public.evidence_text e where e.instance_id=i.id) then raise exception 'Only an unstaged accepted mission can be associated'; end if;
 insert into public.project_task_links_v1(task_id,instance_id) values(t.id,i.id)
 on conflict(instance_id) do nothing returning * into l;
 if not found then raise exception 'Mission instance already associated'; end if;
 return l;
 end $$;
create function playground_private.append_project_log_v1(p_project uuid,p_task uuid,p_id uuid,p_body text)
 returns public.project_logs_v1 language plpgsql security definer set search_path='' as $$
 declare p public.project_records_v1%rowtype;l public.project_logs_v1%rowtype;
 begin
 if not playground_private.active_session() or p_id is null or p_body is null or p_body !~ '[^[:space:]]'
 or char_length(p_body) not between 1 and 4000 then raise exception 'Invalid log request'; end if;
 select * into p from public.project_records_v1 where id=p_project and owner_id=auth.uid() for update;
 if not found then raise exception 'Project unavailable'; end if;
 select * into l from public.project_logs_v1 where id=p_id and project_id=p.id;
 if found then
  if l.task_id is not distinct from p_task and l.body=p_body then return l; end if;
  raise exception 'Log replay conflict';
 end if;
 if p.archived_at is not null or (p_task is not null and not exists(select 1 from public.project_tasks_v1 t where t.project_id=p.id and t.id=p_task and t.archived_at is null)) then raise exception 'Project or task unavailable'; end if;
 insert into public.project_logs_v1(id,project_id,task_id,body) values(p_id,p.id,p_task,p_body) returning * into l;
 return l;
 end $$;
-- Project progress is a read projection of the canonical mission/review ledger. No award or proof copy.
create function playground_private.project_progress_v1(p_project uuid) returns jsonb
 language sql stable security definer set search_path='' as $$
 select case when playground_private.owns_project_v1(p_project) then
 jsonb_build_object('taskCount',count(*),'linkedCount',count(l.instance_id),
 'verifiedCount',count(v.instance_id),'verifiedXp',coalesce(sum(v.xp_award),0))
 else null end
 from public.project_tasks_v1 t left join public.project_task_links_v1 l on l.task_id=t.id
 left join public.verified_contributions v on v.instance_id=l.instance_id and v.participant=auth.uid()
 where t.project_id=p_project
 $$;
create function public.save_project_v1(p_id uuid,p_expected integer,p_title text,p_description text,p_archive boolean)
 returns public.project_records_v1 language sql security invoker set search_path='' as $$select playground_private.save_project_v1(p_id,p_expected,p_title,p_description,p_archive)$$;
create function public.save_project_task_v1(p_project uuid,p_id uuid,p_expected integer,p_title text,p_description text,p_archive boolean)
 returns public.project_tasks_v1 language sql security invoker set search_path='' as $$select playground_private.save_project_task_v1(p_project,p_id,p_expected,p_title,p_description,p_archive)$$;
create function public.link_project_task_v1(p_project uuid,p_task uuid,p_instance uuid)
 returns public.project_task_links_v1 language sql security invoker set search_path='' as $$select playground_private.link_project_task_v1(p_project,p_task,p_instance)$$;
create function public.append_project_log_v1(p_project uuid,p_task uuid,p_id uuid,p_body text)
 returns public.project_logs_v1 language sql security invoker set search_path='' as $$select playground_private.append_project_log_v1(p_project,p_task,p_id,p_body)$$;
create function public.project_progress_v1(p_project uuid) returns jsonb
 language sql stable security invoker set search_path='' as $$select playground_private.project_progress_v1(p_project)$$;
do $$ declare s text; f text; begin
 foreach s in array array['public','playground_private'] loop
 foreach f in array array['save_project_v1(uuid,integer,text,text,boolean)','save_project_task_v1(uuid,uuid,integer,text,text,boolean)','link_project_task_v1(uuid,uuid,uuid)','append_project_log_v1(uuid,uuid,uuid,text)','project_progress_v1(uuid)'] loop
 execute format('revoke all on function %I.%s from public,anon,authenticated',s,f);
 execute format('grant execute on function %I.%s to authenticated',s,f);
 end loop;end loop;
end $$;
commit;

-- Candidate, not deployed. Run only after 02 and 03 in isolated local stack.
create table public.mission_instances(
 id uuid primary key default gen_random_uuid(),mission_id text not null,version integer not null,participant uuid not null references public.profiles(id) on delete cascade,
 state text not null default 'accepted' check(state in ('accepted','submitted','needs_changes','verified','rejected','appealed')),
 revision int not null default 0,updated_at timestamptz not null default now(),
 foreign key(mission_id,version) references public.missions(id,version),unique(mission_id,version,participant));
create table public.evidence_text(
 instance_id uuid references public.mission_instances(id) on delete cascade,revision int not null,
 body text not null check(char_length(body) between 20 and 10000),created_at timestamptz default now(),primary key(instance_id,revision));
create table public.reviews(
 instance_id uuid references public.mission_instances(id) on delete cascade,revision int not null,
 reviewer uuid not null references auth.users(id),decision text not null check(decision in ('verified','needs_changes','rejected')),
 reason text not null check(char_length(reason) between 1 and 2000),created_at timestamptz default now(),primary key(instance_id,revision));
alter table public.mission_instances enable row level security;
alter table public.evidence_text enable row level security;
alter table public.reviews enable row level security;
revoke all on public.mission_instances,public.evidence_text,public.reviews from anon,authenticated;
grant select on public.mission_instances,public.evidence_text,public.reviews to authenticated;
create policy own_instances on public.mission_instances for select to authenticated using(participant=(select auth.uid()));
create policy own_evidence on public.evidence_text for select to authenticated using(exists(select 1 from public.mission_instances i where i.id=instance_id and i.participant=(select auth.uid())));
create policy own_reviews on public.reviews for select to authenticated using(exists(select 1 from public.mission_instances i where i.id=instance_id and i.participant=(select auth.uid())));
-- Privileged transitions remain candidate-only. Restrict execute explicitly, check auth and ownership in every function.
create function public.accept_mission(p_ref jsonb,p_key text) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.missions%rowtype; i public.mission_instances%rowtype; u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from public.profiles where id=u) then raise exception 'Profile required';end if;
 if p_key is null or char_length(p_key)>128 then raise exception 'Invalid request key';end if;
 select * into m from public.missions where id=p_ref->>'id' and version=(p_ref->>'version')::int for update;
 if not found then raise exception 'Unknown mission';end if;
 select * into i from public.mission_instances where mission_id=m.id and version=m.version and participant=u;
 if not found then
  if m.status<>'published' or m.ends_at<=now() or m.capacity is null then raise exception 'Mission not open';end if;
  if (select count(*) from public.mission_instances where mission_id=m.id and version=m.version)>=m.capacity then raise exception 'Capacity reached';end if;
  insert into public.mission_instances(mission_id,version,participant) values(m.id,m.version,u) returning * into i;
 end if;
 return jsonb_build_object('instanceId',i.id,'mission',jsonb_build_object('id',i.mission_id,'version',i.version),'state',i.state,'revision',i.revision,'updatedAt',i.updated_at);
end $$;
revoke all on function public.accept_mission(jsonb,text) from public,anon,authenticated;
grant execute on function public.accept_mission(jsonb,text) to authenticated;
create function public.submit_text_evidence(p_instance uuid,p_revision int,p_text text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.mission_instances%rowtype;u uuid:=auth.uid();begin
 if u is null then raise exception 'Sign in required';end if;
 select * into i from public.mission_instances where id=p_instance and participant=u for update;
 if not found then raise exception 'Instance unavailable';end if;
 if i.state='submitted' and i.revision=p_revision+1 and exists(select 1 from public.evidence_text where instance_id=i.id and revision=i.revision and body=p_text) then return jsonb_build_object('instanceId',i.id,'revision',i.revision,'state',i.state);end if;
 if i.revision<>p_revision or i.state not in ('accepted','needs_changes') then raise exception 'Stale or invalid state';end if;
 if p_text is null or char_length(btrim(p_text)) not between 20 and 10000 then raise exception 'Invalid evidence';end if;
 insert into public.evidence_text(instance_id,revision,body) values(i.id,i.revision+1,p_text);
 update public.mission_instances set state='submitted',revision=revision+1,updated_at=now() where id=i.id returning * into i;
 return jsonb_build_object('instanceId',i.id,'revision',i.revision,'state',i.state);
end $$;
revoke all on function public.submit_text_evidence(uuid,int,text) from public,anon,authenticated;
grant execute on function public.submit_text_evidence(uuid,int,text) to authenticated;
create function public.my_missions(p_cursor text default null) returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('instanceId',id,'mission',jsonb_build_object('id',mission_id,'version',version),'state',state,'revision',revision,'updatedAt',updated_at)),'[]'::jsonb),'nextCursor',null) from (select * from public.mission_instances where participant=auth.uid() order by updated_at desc limit 100) q
$$;
revoke all on function public.my_missions(text) from public,anon,authenticated;
grant execute on function public.my_missions(text) to authenticated;
-- No upload bucket opened; file hashing/EXIF, steward assignment, independent appeal, retention and real integration tests still required.

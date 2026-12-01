-- Local candidate. Auth-bound implementation of the QA reference; no payouts.
create table public.mission_instances(id uuid primary key default gen_random_uuid(),mission_id text not null,version int not null,participant uuid not null references auth.users(id) on delete cascade,state text not null default 'accepted' check(state in ('accepted','submitted','needs_changes','verified','rejected','appealed')),revision int not null default 0,reviewer uuid references auth.users(id) on delete set null,updated_at timestamptz not null default now(),foreign key(mission_id,version) references public.missions(id,version),unique(mission_id,version,participant));
create table public.evidence_text(id uuid primary key default gen_random_uuid(),instance_id uuid not null references public.mission_instances(id) on delete cascade,revision int not null,body text check(body is null or char_length(body) between 20 and 10000),sha256 text not null unique check(sha256 ~ '^[a-f0-9]{64}$'),created_at timestamptz not null default now(),unique(instance_id,revision));
create table public.review_assignments(instance_id uuid primary key references public.mission_instances(id) on delete cascade,reviewer uuid not null references auth.users(id) on delete cascade);
create table public.reviews(instance_id uuid not null references public.mission_instances(id) on delete cascade,revision int not null,reviewer uuid references auth.users(id) on delete set null,decision text not null check(decision in ('verified','needs_changes','rejected')),reason text not null check(char_length(reason) between 1 and 2000),created_at timestamptz not null default now(),primary key(instance_id,revision));
create table public.contribution_events(id bigint generated always as identity primary key,instance_id uuid not null references public.mission_instances(id) on delete cascade,revision int not null,kind text not null check(kind in ('accepted','submitted','assigned','needs_changes','verified','rejected','appealed','evidence_purged')),actor uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),unique(instance_id,revision,kind));
create table public.verified_contributions(instance_id uuid primary key references public.mission_instances(id) on delete cascade,participant uuid not null references auth.users(id) on delete cascade,mission_id text not null,version int not null,reviewer uuid references auth.users(id) on delete set null,evidence_digest text not null,xp_award int not null check(xp_award between 0 and 250),verified_at timestamptz not null default now(),foreign key(mission_id,version) references public.missions(id,version));
do $$ declare t text;begin foreach t in array array['mission_instances','evidence_text','review_assignments','reviews','contribution_events','verified_contributions'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end $$;
create function playground_private.is_program_admin() returns boolean language sql stable security invoker set search_path='' as $$select playground_private.active_session() and exists(select 1 from public.roles where user_id=auth.uid() and role='admin')$$;
revoke all on function playground_private.is_program_admin() from public,anon,authenticated;grant execute on function playground_private.is_program_admin() to authenticated;
create function playground_private.can_read_instance(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$ select playground_private.active_session() and exists(select 1 from public.mission_instances i where i.id=p_id and (i.participant=auth.uid() or (exists(select 1 from public.roles r where r.user_id=auth.uid() and r.role in ('steward','admin')) and exists(select 1 from public.review_assignments a where a.instance_id=i.id and a.reviewer=auth.uid())))) $$;
revoke all on function playground_private.can_read_instance(uuid) from public,anon,authenticated;grant execute on function playground_private.can_read_instance(uuid) to authenticated;
create policy instance_read on public.mission_instances for select to authenticated using ((select playground_private.can_read_instance(id)) or (select playground_private.is_program_admin()));
create policy evidence_read on public.evidence_text for select to authenticated using ((select playground_private.can_read_instance(instance_id)) and exists(select 1 from public.mission_instances i where i.id=instance_id and (i.participant=auth.uid() or evidence_text.revision<=i.revision)));
create policy review_read on public.reviews for select to authenticated using ((select playground_private.can_read_instance(instance_id)));
create policy event_read on public.contribution_events for select to authenticated using ((select playground_private.can_read_instance(instance_id)));
create policy assignment_read on public.review_assignments for select to authenticated using ((select playground_private.can_read_instance(instance_id)) or (select playground_private.is_program_admin()));
create policy verified_read on public.verified_contributions for select to authenticated using (participant=(select auth.uid()) and (select playground_private.active_session()));
create function playground_private.instance_json(i public.mission_instances) returns jsonb language sql immutable set search_path='' as $$select jsonb_build_object('instanceId',i.id,'mission',jsonb_build_object('id',i.mission_id,'version',i.version),'state',i.state,'revision',i.revision,'updatedAt',i.updated_at)$$;
revoke all on function playground_private.instance_json(public.mission_instances) from public,anon,authenticated;
grant execute on function playground_private.instance_json(public.mission_instances) to authenticated;
create function playground_private.accept_mission(p_ref jsonb,p_key text) returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=auth.uid();m public.missions%rowtype;i public.mission_instances%rowtype;begin
 if not playground_private.active_session() or p_key is null or char_length(p_key) not between 1 and 128 then raise exception 'Active session and request key required';end if;
 select * into m from public.missions where id=p_ref->>'id' and version=(p_ref->>'version')::int for update;
 if not found then raise exception 'Mission unavailable';end if;
 select * into i from public.mission_instances where mission_id=m.id and version=m.version and participant=u;
 if found then return playground_private.instance_json(i);end if;
 if m.status<>'published' or m.ends_at<=now() or m.capacity is null then raise exception 'Mission not open';end if;
 if (select count(*) from public.mission_instances where mission_id=m.id and version=m.version)>=m.capacity then raise exception 'Capacity reached';end if;
 insert into public.mission_instances(mission_id,version,participant) values(m.id,m.version,u) returning * into i;
 insert into public.contribution_events(instance_id,revision,kind,actor) values(i.id,0,'accepted',u);return playground_private.instance_json(i);end $$;
create function playground_private.stage_text(p_instance uuid,p_revision int,p_text text) returns jsonb language plpgsql security definer set search_path='' as $$declare i public.mission_instances%rowtype;e public.evidence_text%rowtype;d text;v text:=btrim(p_text);begin
 if not playground_private.active_session() then raise exception 'Active session required';end if;
 if v is null or char_length(v) not between 20 and 10000 or octet_length(v)>40000 then raise exception 'Invalid text evidence';end if;
 select * into i from public.mission_instances where id=p_instance and participant=auth.uid() for update;if not found then raise exception 'Owner denied';end if;
 d:=encode(sha256(convert_to(v,'UTF8')),'hex');
 select * into e from public.evidence_text where instance_id=i.id and revision=p_revision+1;
 if found then if e.sha256<>d then raise exception 'Revision already staged';end if;return jsonb_build_object('evidenceId',e.id,'sha256',e.sha256);end if;
 if i.revision<>p_revision or i.state not in ('accepted','needs_changes') then raise exception 'Invalid revision';end if;
 insert into public.evidence_text(instance_id,revision,body,sha256) values(i.id,p_revision+1,v,d) returning * into e;return jsonb_build_object('evidenceId',e.id,'sha256',e.sha256);end $$;
create function playground_private.submit_evidence(p_instance uuid,p_revision int,p_evidence jsonb,p_key text) returns jsonb language plpgsql security definer set search_path='' as $$declare i public.mission_instances%rowtype;e public.evidence_text%rowtype;begin
 if not playground_private.active_session() or p_key is null or char_length(p_key) not between 1 and 128 or jsonb_typeof(p_evidence)<>'array' or jsonb_array_length(p_evidence)<>1 then raise exception 'Invalid submission';end if;
 select * into i from public.mission_instances where id=p_instance and participant=auth.uid() for update;if not found then raise exception 'Owner denied';end if;
 select * into e from public.evidence_text where instance_id=i.id and revision=p_revision+1 and id=(p_evidence->0->>'evidenceId')::uuid and sha256=p_evidence->0->>'sha256';if not found then raise exception 'Evidence mismatch';end if;
 if i.state='submitted' and i.revision=p_revision+1 then return playground_private.instance_json(i);end if;
 if i.revision<>p_revision or i.state not in ('accepted','needs_changes') then raise exception 'Invalid revision or state';end if;
 update public.mission_instances set state='submitted',revision=revision+1,updated_at=now() where id=i.id returning * into i;
 insert into public.contribution_events(instance_id,revision,kind,actor) values(i.id,i.revision,'submitted',auth.uid());return playground_private.instance_json(i);end $$;
create function playground_private.assign_review(p_instance uuid,p_reviewer uuid) returns void language plpgsql security definer set search_path='' as $$declare i public.mission_instances%rowtype;begin
 if not playground_private.active_session() or not exists(select 1 from public.roles where user_id=auth.uid() and role='admin') then raise exception 'Admin required';end if;
 select * into i from public.mission_instances where id=p_instance for update;if not found or i.state not in ('submitted','appealed') or p_reviewer=i.participant or (i.state='appealed' and p_reviewer is not distinct from i.reviewer) or not exists(select 1 from public.roles where user_id=p_reviewer and role in ('steward','admin')) then raise exception 'Reviewer denied';end if;
 insert into public.review_assignments(instance_id,reviewer) values(i.id,p_reviewer) on conflict(instance_id) do update set reviewer=excluded.reviewer;
 insert into public.contribution_events(instance_id,revision,kind,actor) values(i.id,i.revision,'assigned',auth.uid()) on conflict do nothing;end $$;
create function playground_private.review_contribution(p_instance uuid,p_revision int,p_decision text,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$declare i public.mission_instances%rowtype;e public.evidence_text%rowtype;m public.missions%rowtype;u uuid:=auth.uid();begin
 if not playground_private.active_session() or not exists(select 1 from public.roles where user_id=u and role in ('steward','admin')) then raise exception 'Steward required';end if;
 select * into i from public.mission_instances where id=p_instance for update;if not found or i.participant=u then raise exception 'Review denied';end if;
 if exists(select 1 from public.reviews where instance_id=i.id and revision=p_revision and reviewer=u and decision=p_decision and reason=p_reason) then return playground_private.instance_json(i);end if;
 if not exists(select 1 from public.review_assignments where instance_id=i.id and reviewer=u) or i.revision<>p_revision or i.state not in ('submitted','appealed') or (i.state='appealed' and i.reviewer=u) or p_decision is null or p_decision not in ('verified','needs_changes','rejected') or p_reason is null or char_length(btrim(p_reason)) not between 1 and 2000 then raise exception 'Invalid review';end if;
 select * into e from public.evidence_text where instance_id=i.id and revision<=i.revision and body is not null order by revision desc limit 1;if not found then raise exception 'Evidence unavailable';end if;
 insert into public.reviews(instance_id,revision,reviewer,decision,reason) values(i.id,i.revision,u,p_decision,p_reason);
 update public.mission_instances set state=p_decision,reviewer=u,updated_at=now() where id=i.id returning * into i;
 insert into public.contribution_events(instance_id,revision,kind,actor) values(i.id,i.revision,p_decision,u);
 if p_decision='verified' then select * into m from public.missions where id=i.mission_id and version=i.version;insert into public.verified_contributions(instance_id,participant,mission_id,version,reviewer,evidence_digest,xp_award) values(i.id,i.participant,i.mission_id,i.version,u,encode(sha256(convert_to(e.sha256||coalesce((select p.sha256 from public.evidence_photos p where p.evidence_id=e.id),''),'UTF8')),'hex'),m.xp) on conflict do nothing;end if;
 return playground_private.instance_json(i);end $$;
create function playground_private.appeal(p_instance uuid,p_revision int) returns jsonb language plpgsql security definer set search_path='' as $$declare i public.mission_instances%rowtype;begin
 if not playground_private.active_session() then raise exception 'Active session required';end if;
 select * into i from public.mission_instances where id=p_instance and participant=auth.uid() for update;if not found then raise exception 'Owner denied';end if;
 if i.state='appealed' and i.revision=p_revision+1 then return playground_private.instance_json(i);end if;
 if i.state<>'rejected' or i.revision<>p_revision or exists(select 1 from public.contribution_events where instance_id=i.id and kind='appealed') then raise exception 'Appeal unavailable';end if;
 update public.mission_instances set state='appealed',revision=revision+1,updated_at=now() where id=i.id returning * into i;delete from public.review_assignments where instance_id=i.id;
 insert into public.contribution_events(instance_id,revision,kind,actor) values(i.id,i.revision,'appealed',auth.uid());return playground_private.instance_json(i);end $$;
-- Retention tool deliberately manual until policy approval. No raw evidence in event log.
create function playground_private.purge_old_evidence() returns int language plpgsql security definer set search_path='' as $$declare n int;begin
 if not playground_private.active_session() or not exists(select 1 from public.roles where user_id=auth.uid() and role='admin') then raise exception 'Admin required';end if;
 with purged as (update public.evidence_text e set body=null from public.mission_instances i where i.id=e.instance_id and i.state='verified' and i.updated_at<now()-interval '90 days' and e.body is not null returning e.instance_id,e.revision) insert into public.contribution_events(instance_id,revision,kind,actor) select instance_id,revision,'evidence_purged',auth.uid() from purged on conflict do nothing;get diagnostics n=row_count;return n;end $$;
create function public.my_missions(p_cursor text default null) returns jsonb language sql stable security invoker set search_path='' as $$with q as(select i.* from public.mission_instances i where participant=auth.uid() order by updated_at desc,id offset greatest(0,coalesce(nullif(p_cursor,'')::int,0)) limit 51),p as(select q.*,row_number() over(order by updated_at desc,id) n from q) select jsonb_build_object('items',coalesce(jsonb_agg(playground_private.instance_json(i) order by p.n) filter(where p.n<=50),'[]'::jsonb),'nextCursor',case when count(*)>50 then (greatest(0,coalesce(nullif(p_cursor,'')::int,0))+50)::text else null end) from p join public.mission_instances i using(id)$$;
revoke all on function public.my_missions(text) from public,anon,authenticated;grant execute on function public.my_missions(text) to authenticated;
revoke all on function playground_private.accept_mission(jsonb,text) from public,anon,authenticated;grant execute on function playground_private.accept_mission(jsonb,text) to authenticated;
create function public.accept_mission(p_ref jsonb,p_key text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.accept_mission(p_ref,p_key)$$;
revoke all on function public.accept_mission(jsonb,text) from public,anon,authenticated;grant execute on function public.accept_mission(jsonb,text) to authenticated;
revoke all on function playground_private.stage_text(uuid,int,text) from public,anon,authenticated;grant execute on function playground_private.stage_text(uuid,int,text) to authenticated;
create function public.stage_text(p_instance uuid,p_revision int,p_text text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.stage_text(p_instance,p_revision,p_text)$$;
revoke all on function public.stage_text(uuid,int,text) from public,anon,authenticated;grant execute on function public.stage_text(uuid,int,text) to authenticated;
revoke all on function playground_private.submit_evidence(uuid,int,jsonb,text) from public,anon,authenticated;grant execute on function playground_private.submit_evidence(uuid,int,jsonb,text) to authenticated;
create function public.submit_evidence(p_instance uuid,p_revision int,p_evidence jsonb,p_key text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.submit_evidence(p_instance,p_revision,p_evidence,p_key)$$;
revoke all on function public.submit_evidence(uuid,int,jsonb,text) from public,anon,authenticated;grant execute on function public.submit_evidence(uuid,int,jsonb,text) to authenticated;
revoke all on function playground_private.assign_review(uuid,uuid) from public,anon,authenticated;grant execute on function playground_private.assign_review(uuid,uuid) to authenticated;
create function public.assign_review(p_instance uuid,p_reviewer uuid) returns void language sql security invoker set search_path='' as $$select playground_private.assign_review(p_instance,p_reviewer)$$;
revoke all on function public.assign_review(uuid,uuid) from public,anon,authenticated;grant execute on function public.assign_review(uuid,uuid) to authenticated;
revoke all on function playground_private.review_contribution(uuid,int,text,text) from public,anon,authenticated;grant execute on function playground_private.review_contribution(uuid,int,text,text) to authenticated;
create function public.review_contribution(p_instance uuid,p_revision int,p_decision text,p_reason text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.review_contribution(p_instance,p_revision,p_decision,p_reason)$$;
revoke all on function public.review_contribution(uuid,int,text,text) from public,anon,authenticated;grant execute on function public.review_contribution(uuid,int,text,text) to authenticated;
revoke all on function playground_private.appeal(uuid,int) from public,anon,authenticated;grant execute on function playground_private.appeal(uuid,int) to authenticated;
create function public.appeal(p_instance uuid,p_revision int) returns jsonb language sql security invoker set search_path='' as $$select playground_private.appeal(p_instance,p_revision)$$;
revoke all on function public.appeal(uuid,int) from public,anon,authenticated;grant execute on function public.appeal(uuid,int) to authenticated;
revoke all on function playground_private.purge_old_evidence() from public,anon,authenticated;grant execute on function playground_private.purge_old_evidence() to authenticated;
create function public.purge_old_evidence() returns int language sql security invoker set search_path='' as $$select playground_private.purge_old_evidence()$$;
revoke all on function public.purge_old_evidence() from public,anon,authenticated;grant execute on function public.purge_old_evidence() to authenticated;
-- Optional JPEG attachment: only sanitized server uploads; no direct client object writes.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('playground-evidence','playground-evidence',false,2097152,array['image/jpeg']) on conflict(id) do nothing;
create table public.evidence_photos(evidence_id uuid primary key references public.evidence_text(id) on delete cascade,object_path text not null unique check(object_path ~ '^[0-9a-f-]{36}[.]jpg$'),sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),byte_size int not null check(byte_size between 1 and 2097152),created_at timestamptz not null default now());
alter table public.evidence_photos enable row level security;
revoke all on public.evidence_photos from public,anon,authenticated;
grant select on public.evidence_photos to authenticated;grant all on public.evidence_photos to service_role;
create policy photo_metadata_read on public.evidence_photos for select to authenticated using(exists(select 1 from public.evidence_text e where e.id=evidence_id and e.body is not null));
create policy private_photo_read on storage.objects for select to authenticated using(bucket_id='playground-evidence' and exists(select 1 from public.evidence_photos p where p.object_path=name));
-- Other unrelated storage policies cannot grant access to this private evidence bucket.
create policy private_photo_read_guard on storage.objects as restrictive for select to authenticated using(bucket_id<>'playground-evidence' or exists(select 1 from public.evidence_photos p where p.object_path=name));
create policy private_photo_no_anon on storage.objects as restrictive for select to anon using(bucket_id<>'playground-evidence');
create policy private_photo_no_client_insert on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id<>'playground-evidence');
create policy private_photo_no_client_update on storage.objects as restrictive for update to anon,authenticated using(bucket_id<>'playground-evidence') with check(bucket_id<>'playground-evidence');
create policy private_photo_no_client_delete on storage.objects as restrictive for delete to anon,authenticated using(bucket_id<>'playground-evidence');
create function public.photo_ticket(p_instance uuid,p_revision int) returns uuid language sql stable security invoker set search_path='' as $$
 select e.id from public.evidence_text e join public.mission_instances i on i.id=e.instance_id where i.id=p_instance and i.participant=auth.uid() and i.state in ('accepted','needs_changes') and i.revision=p_revision and e.revision=p_revision+1 and e.body is not null and playground_private.active_session()
$$;
revoke all on function public.photo_ticket(uuid,int) from public,anon,authenticated;grant execute on function public.photo_ticket(uuid,int) to authenticated;
create function playground_private.attach_photo(p_user uuid,p_session uuid,p_instance uuid,p_revision int,p_evidence uuid,p_path text,p_digest text,p_size int) returns jsonb language plpgsql security definer set search_path='' as $$
declare i public.mission_instances%rowtype;e public.evidence_text%rowtype;p public.evidence_photos%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 select * into i from public.mission_instances where id=p_instance and participant=p_user for update;
 if not found or i.state not in ('accepted','needs_changes') or i.revision<>p_revision then raise exception 'Attachment denied';end if;
 select * into e from public.evidence_text where id=p_evidence and instance_id=i.id and revision=p_revision+1 and body is not null;
 if not found then raise exception 'Evidence unavailable';end if;
 select * into p from public.evidence_photos where evidence_id=e.id;
 if found then if p.sha256<>p_digest then raise exception 'Use the same staged photo or contact a steward';end if;return jsonb_build_object('objectPath',p.object_path,'sha256',p.sha256);end if;
 insert into public.evidence_photos(evidence_id,object_path,sha256,byte_size) values(e.id,p_path,p_digest,p_size) returning * into p;
 return jsonb_build_object('objectPath',p.object_path,'sha256',p.sha256);
end $$;
revoke all on function playground_private.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int) from public,anon,authenticated;grant usage on schema playground_private to service_role;grant execute on function playground_private.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int) to service_role;
create function public.attach_photo(p_user uuid,p_session uuid,p_instance uuid,p_revision int,p_evidence uuid,p_path text,p_digest text,p_size int) returns jsonb language sql security invoker set search_path='' as $$select playground_private.attach_photo(p_user,p_session,p_instance,p_revision,p_evidence,p_path,p_digest,p_size)$$;
revoke all on function public.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int) from public,anon,authenticated;grant execute on function public.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int) to service_role;

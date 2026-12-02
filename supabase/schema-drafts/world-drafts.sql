-- Review candidate: owner-only concept drafts, bounded storage and exact JSON.
create function playground_private.valid_world_layout(d jsonb) returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare p jsonb; ids text[]:=array[]::text[];
begin
 if d is null or jsonb_typeof(d)<>'object' or octet_length(d::text)>64000 then return false;end if;
 if not (d ?& array['version','status','name','pieces']) or (d - array['version','status','name','pieces']) <> '{}'::jsonb or d->'version'<>'1'::jsonb or d->>'status' is distinct from 'concept_only' or jsonb_typeof(d->'name')<>'string' or char_length(btrim(d->>'name')) not between 1 and 80 or char_length(d->>'name')>80 or jsonb_typeof(d->'pieces')<>'array' then return false;end if;
 if jsonb_array_length(d->'pieces')>40 then return false;end if;
 for p in select value from jsonb_array_elements(d->'pieces') loop
  if jsonb_typeof(p)<>'object' or not(p ?& array['id','kind','x','z','rotation','scale']) or (p-array['id','kind','x','z','rotation','scale','componentId'])<>'{}'::jsonb then return false;end if;
  if jsonb_typeof(p->'id')<>'string' or p->>'id' !~ '^[a-z0-9-]{1,64}$' or p->>'id'=any(ids) or p->>'kind' not in ('temple','garden','water','home','learning') or jsonb_typeof(p->'kind')<>'string' then return false;end if;
  -- Only versioned, repository-owned catalog references; no arbitrary asset URLs or private uploads.
  if p ? 'componentId' then
   if jsonb_typeof(p->'componentId')<>'string' or (case p->>'componentId'
    when 'll-component-column' then 'temple'
    when 'll-component-wall' then 'home'
    when 'll-component-path' then 'learning'
    when 'll-component-stairs' then 'learning'
    when 'll-component-door' then 'home'
    when 'll-component-bridge' then 'learning'
    when 'll-component-home' then 'home'
    when 'll-component-tree' then 'garden'
    when 'll-component-plant' then 'garden'
    when 'll-component-rock' then 'garden'
    when 'll-component-bench' then 'learning'
    when 'll-component-water-feature' then 'water'
    when 'll-component-raised-bed' then 'garden'
    else null end) is distinct from p->>'kind' then return false;end if;
  end if;
  if jsonb_typeof(p->'x')<>'number' or jsonb_typeof(p->'z')<>'number' or jsonb_typeof(p->'rotation')<>'number' or jsonb_typeof(p->'scale')<>'number' then return false;end if;
  if (p->>'x')::numeric not between -15 and 15 or (p->>'z')::numeric not between -15 and 15 or (p->>'rotation')::numeric not between -180 and 180 or (p->>'scale')::numeric not between .5 and 2 then return false;end if;
  ids:=array_append(ids,p->>'id');
 end loop;return true;
end $$;
revoke all on function playground_private.valid_world_layout(jsonb) from public,anon,authenticated;
grant execute on function playground_private.valid_world_layout(jsonb) to authenticated,service_role;
create table public.world_drafts (
 id uuid primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 slot smallint not null check(slot between 1 and 20),
 layout jsonb not null check(playground_private.valid_world_layout(layout)),
 updated_at timestamptz not null default now(),
 unique(owner_id,slot)
);
create index world_drafts_owner_idx on public.world_drafts(owner_id,updated_at desc);
alter table public.world_drafts enable row level security;
revoke all on public.world_drafts from public,anon,authenticated;
grant select,delete on public.world_drafts to authenticated;
grant insert(id,owner_id,layout,updated_at),update(id,owner_id,layout,updated_at) on public.world_drafts to authenticated;
grant all on public.world_drafts to service_role;
create policy own_world_read on public.world_drafts for select to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_insert on public.world_drafts for insert to authenticated with check ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_update on public.world_drafts for update to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid())) with check ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_delete on public.world_drafts for delete to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create function playground_private.world_slot() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.owner_id<>old.owner_id or new.id<>old.id then raise exception 'World ownership is immutable';end if;
  new.slot:=old.slot;
 else
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text,821));
  select slot into new.slot from public.world_drafts where id=new.id and owner_id=new.owner_id;
  if new.slot is null then
   select s into new.slot from generate_series(1,20) s where not exists(select 1 from public.world_drafts w where w.owner_id=new.owner_id and w.slot=s) order by s limit 1;
  end if;
  if new.slot is null then raise exception 'World library full';end if;
 end if;
 new.updated_at:=clock_timestamp();return new;
end $$;
revoke all on function playground_private.world_slot() from public,anon,authenticated;
create trigger world_slot_guard before insert or update on public.world_drafts for each row execute function playground_private.world_slot();
-- Unique owner/slot constraint caps concurrent inserts even when snapshots race.

create table public.member_contribution_preferences(owner_id uuid primary key references auth.users(id) on delete cascade,specialties text[] not null default '{}' check(cardinality(specialties)<=8 and array_position(specialties,null) is null and specialties <@ array['grower','builder','guardian','engineer','guide','creator','connector','scholar']::text[]));
alter table public.member_contribution_preferences enable row level security;
revoke all on public.member_contribution_preferences from public,anon,authenticated;
grant select,insert,update,delete on public.member_contribution_preferences to authenticated;
grant all on public.member_contribution_preferences to service_role;
create policy own_preferences on public.member_contribution_preferences for all to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid())) with check ((select playground_private.active_session()) and owner_id=(select auth.uid()));

-- Authenticated, service-approved pilot text room. No automatic membership or public discovery.
create table playground_private.world_room_members(
 room text not null check(room='lemuria-sanctuary'),
 user_id uuid not null references auth.users(id) on delete cascade,
 alias text not null check(char_length(btrim(alias)) between 1 and 32),
 active boolean not null default true,
 primary key(room,user_id),unique(room,alias)
);
create table playground_private.world_room_messages(
 id uuid primary key,room text not null,sender uuid not null,
 body text not null check(char_length(btrim(body)) between 1 and 280),
 sent_at timestamptz not null default clock_timestamp(),
 foreign key(room,sender) references playground_private.world_room_members(room,user_id) on delete cascade
);
create index world_room_message_time on playground_private.world_room_messages(room,sent_at desc);
create index world_room_sender_time on playground_private.world_room_messages(sender,sent_at desc);
alter table playground_private.world_room_members enable row level security;
alter table playground_private.world_room_messages enable row level security;
revoke all on playground_private.world_room_members,playground_private.world_room_messages from public,anon,authenticated;
grant all on playground_private.world_room_members,playground_private.world_room_messages to service_role;
create function playground_private.world_room_read(p_room text) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not playground_private.active_session() or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'alias',q.alias,'body',q.body,'sentAt',q.sent_at,'mine',q.sender=auth.uid()) order by q.sent_at,q.id),'[]'::jsonb) into result from (
 select t.id,m.alias,t.body,t.sent_at,t.sender from playground_private.world_room_messages t join playground_private.world_room_members m on m.room=t.room and m.user_id=t.sender
 where t.room=p_room and m.active and t.sent_at>now()-interval '24 hours' order by t.sent_at desc,t.id desc limit 50
 )q;return result;
end $$;
create function playground_private.world_room_send(p_room text,p_id uuid,p_body text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior playground_private.world_room_messages%rowtype;
begin
 if not playground_private.active_session() or p_id is null or p_body is null or char_length(btrim(p_body)) not between 1 and 280 or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable or invalid message';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_room,481));
 if not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable';end if;
 select * into prior from playground_private.world_room_messages where id=p_id;
 if found then if prior.sender=auth.uid() and prior.room=p_room and prior.body=btrim(p_body) then return prior.id;end if;raise exception 'Message unavailable';end if;
 if exists(select 1 from playground_private.world_room_messages where sender=auth.uid() and sent_at>clock_timestamp()-interval '2 seconds') then raise exception 'Please wait before sending';end if;
 delete from playground_private.world_room_messages where room=p_room and sent_at<now()-interval '24 hours';
 if (select count(*) from playground_private.world_room_messages where room=p_room)>=500 then raise exception 'Room message limit reached';end if;
 insert into playground_private.world_room_messages(id,room,sender,body) values(p_id,p_room,auth.uid(),btrim(p_body));return p_id;
end $$;
revoke all on function playground_private.world_room_read(text),playground_private.world_room_send(text,uuid,text) from public,anon,authenticated;
grant execute on function playground_private.world_room_read(text),playground_private.world_room_send(text,uuid,text) to authenticated;
create function public.world_room_read(p_room text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.world_room_read(p_room)$$;
create function public.world_room_send(p_room text,p_id uuid,p_body text) returns uuid language sql security invoker set search_path='' as $$select playground_private.world_room_send(p_room,p_id,p_body)$$;
revoke all on function public.world_room_read(text),public.world_room_send(text,uuid,text) from public,anon,authenticated;
grant execute on function public.world_room_read(text),public.world_room_send(text,uuid,text) to authenticated;
-- Before hosted enablement: moderator review/report and deletion/retention operations, independent security review, real device testing.

-- Small invite-only shared sanctuary: bounded position heartbeat, server-derived identity.
-- Not an authoritative physics server; one presence per approved account; 8s visibility TTL.
create table playground_private.world_room_presence(
 room text not null,user_id uuid not null,peer_id uuid not null default gen_random_uuid(),
 x integer not null check(x between -8 and 8),z integer not null check(z between -7 and 7),
 seen_at timestamptz not null default clock_timestamp(),
 primary key(room,user_id),unique(peer_id),
 foreign key(room,user_id) references playground_private.world_room_members(room,user_id) on delete cascade
);
alter table playground_private.world_room_presence enable row level security;
revoke all on playground_private.world_room_presence from public,anon,authenticated;
grant all on playground_private.world_room_presence to service_role;
create function playground_private.world_room_step(p_room text,p_x integer,p_z integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; prior playground_private.world_room_presence%rowtype;
begin
 if not playground_private.active_session() or p_x is null or p_z is null or p_x not between -8 and 8 or p_z not between -7 and 7 or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable or invalid position';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,482));
 select * into prior from playground_private.world_room_presence where room=p_room and user_id=auth.uid();
 if not found or prior.seen_at<=clock_timestamp()-interval '700 milliseconds' then
 insert into playground_private.world_room_presence(room,user_id,x,z) values(p_room,auth.uid(),p_x,p_z)
 on conflict(room,user_id) do update set x=excluded.x,z=excluded.z,seen_at=clock_timestamp();
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.peer_id,'name',q.alias,'x',q.x,'z',q.z) order by q.peer_id),'[]'::jsonb) into result from(
 select p.peer_id,m.alias,p.x,p.z from playground_private.world_room_presence p join playground_private.world_room_members m on m.room=p.room and m.user_id=p.user_id
 where p.room=p_room and p.user_id<>auth.uid() and m.active and p.seen_at>clock_timestamp()-interval '8 seconds' order by p.seen_at desc limit 24
 )q;return result;
end $$;
create function playground_private.world_room_leave(p_room text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not playground_private.active_session() then raise exception 'Active session required';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,482));
 delete from playground_private.world_room_presence where room=p_room and user_id=auth.uid();
end $$;
revoke all on function playground_private.world_room_step(text,integer,integer),playground_private.world_room_leave(text) from public,anon,authenticated;
grant execute on function playground_private.world_room_step(text,integer,integer),playground_private.world_room_leave(text) to authenticated;
create function public.world_room_step(p_room text,p_x integer,p_z integer) returns jsonb language sql security invoker set search_path='' as $$select playground_private.world_room_step(p_room,p_x,p_z)$$;
create function public.world_room_leave(p_room text) returns void language sql security invoker set search_path='' as $$select playground_private.world_room_leave(p_room)$$;
revoke all on function public.world_room_step(text,integer,integer),public.world_room_leave(text) from public,anon,authenticated;
grant execute on function public.world_room_step(text,integer,integer),public.world_room_leave(text) to authenticated;

-- Shared simulation, isolated from physical projects, mission proof and rewards.
create table playground_private.coop_projects(
 room text not null check(room='lemuria-sanctuary'),
 challenge text not null check(challenge in ('food-garden','learning-pavilion')),
 stage integer not null default 0 check(stage between 0 and 3),
 last_actor uuid references auth.users(id) on delete set null,
 updated_at timestamptz not null default now(),
 primary key(room,challenge)
);
insert into playground_private.coop_projects(room,challenge) values ('lemuria-sanctuary','food-garden'),('lemuria-sanctuary','learning-pavilion');
alter table playground_private.coop_projects enable row level security;
revoke all on playground_private.coop_projects from public,anon,authenticated;
grant all on playground_private.coop_projects to service_role;
create function playground_private.coop_read(p_room text) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not playground_private.active_session() or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.challenge,'stage',c.stage,'myLastAction',coalesce(c.last_actor=auth.uid(),false)) order by c.challenge),'[]'::jsonb) into result from playground_private.coop_projects c where c.room=p_room;
 return result;
end $$;
create function playground_private.coop_advance(p_room text,p_challenge text,p_expected integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare c playground_private.coop_projects%rowtype; tx integer; tz integer;
begin
 if not playground_private.active_session() or p_expected is null or p_expected not between 0 and 2 or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable or invalid stage';end if;
 if p_challenge='food-garden' then tx:=-5;tz:=-4;elsif p_challenge='learning-pavilion' then tx:=-5;tz:=4;else raise exception 'Unknown challenge';end if;
 select * into c from playground_private.coop_projects where room=p_room and challenge=p_challenge for update;
 if not found or c.stage<>p_expected then raise exception 'Refresh challenge';end if;
 if c.last_actor=auth.uid() then raise exception 'A different member must take the next turn';end if;
 if not exists(select 1 from playground_private.world_room_presence p where p.room=p_room and p.user_id=auth.uid() and p.seen_at>clock_timestamp()-interval '8 seconds' and (p.x-tx)^2+(p.z-tz)^2<1.35^2) then raise exception 'Walk to the project station first';end if;
 if not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable';end if;
 update playground_private.coop_projects set stage=stage+1,last_actor=auth.uid(),updated_at=clock_timestamp() where room=p_room and challenge=p_challenge;
 return playground_private.coop_read(p_room);
end $$;
revoke all on function playground_private.coop_read(text),playground_private.coop_advance(text,text,integer) from public,anon,authenticated;
grant execute on function playground_private.coop_read(text),playground_private.coop_advance(text,text,integer) to authenticated;
create function public.coop_read(p_room text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.coop_read(p_room)$$;
create function public.coop_advance(p_room text,p_challenge text,p_expected integer) returns jsonb language sql security invoker set search_path='' as $$select playground_private.coop_advance(p_room,p_challenge,p_expected)$$;
revoke all on function public.coop_read(text),public.coop_advance(text,text,integer) from public,anon,authenticated;
grant execute on function public.coop_read(text),public.coop_advance(text,text,integer) to authenticated;

-- B-11 disposable review candidate only; recover session-bound room authority from archive/realtime-xr @ 9a732735. No hosted migration or activation.
-- Reuse the approved world_room_members allowlist and active_session(); no parallel operator membership.
-- Retire the older text-only public RPCs once this combined candidate is applied.
alter table playground_private.world_room_members drop constraint world_room_members_room_check;
alter table playground_private.world_room_members add constraint world_room_members_room_check check(room ~ '^[a-z0-9:-]{1,64}$');
revoke execute on function public.world_room_read(text),public.world_room_send(text,uuid,text) from authenticated;
revoke execute on function playground_private.world_room_read(text),playground_private.world_room_send(text,uuid,text) from authenticated;
-- Disable obsolete position endpoints: no second live presence authority.
revoke execute on function public.world_room_step(text,integer,integer),public.world_room_leave(text) from authenticated;
revoke execute on function playground_private.world_room_step(text,integer,integer),playground_private.world_room_leave(text) from authenticated;
create table playground_private.social_room_members (
 room text not null check(room ~ '^[a-z0-9:-]{1,64}$'),
 uid uuid not null references auth.users(id) on delete cascade,
 alias_id uuid not null default gen_random_uuid(),
 enabled boolean not null default true,
 x double precision not null default 0 check(x between -8 and 8),
 z double precision not null default 0 check(z between -7 and 7),
 session_id uuid, seen timestamptz, last_request timestamptz, last_chat timestamptz,
 primary key(room,uid), unique(room,alias_id),
 foreign key(room,uid) references playground_private.world_room_members(room,user_id) on delete cascade
);
create table playground_private.social_blocks (
 owner uuid not null references auth.users(id) on delete cascade,
 target uuid not null references auth.users(id) on delete cascade,
 primary key(owner,target),check(owner<>target)
);
create table playground_private.social_room_messages (
 id uuid primary key default gen_random_uuid(), room text not null,
 sender uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 280),
 scope text not null check(scope in ('nearby','room')),
 created_at timestamptz not null default clock_timestamp()
);
create table playground_private.social_room_receipts (
 message uuid not null references playground_private.social_room_messages(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade,
 primary key(message,recipient)
);
create table playground_private.social_reports (
 id uuid primary key default gen_random_uuid(),
 reporter uuid not null references auth.users(id) on delete cascade,
 target uuid not null references auth.users(id) on delete cascade,
 room text not null, reason text not null check(char_length(reason) between 1 and 280),
 created_at timestamptz not null default clock_timestamp()
);
create index social_room_messages_time on playground_private.social_room_messages(room,created_at desc);
create index social_room_receipts_user on playground_private.social_room_receipts(recipient,message);
alter table playground_private.social_room_members enable row level security;
alter table playground_private.social_blocks enable row level security;
alter table playground_private.social_room_messages enable row level security;
alter table playground_private.social_room_receipts enable row level security;
alter table playground_private.social_reports enable row level security;
revoke all on playground_private.social_room_members,playground_private.social_blocks,playground_private.social_room_messages,playground_private.social_room_receipts,playground_private.social_reports from public,anon,authenticated;
grant select,insert,update,delete on playground_private.social_room_members,playground_private.social_blocks,playground_private.social_room_messages,playground_private.social_room_receipts,playground_private.social_reports to service_role;
create function playground_private.social_blocked(a uuid,b uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from playground_private.social_blocks where (owner=a and target=b) or (owner=b and target=a))
$$;
revoke all on function playground_private.social_blocked(uuid,uuid) from public,anon,authenticated;
-- Internal privileged function: authenticated caller is derived, never supplied. Room membership provisioned by operator only.
create function playground_private.social_world_action(p_room text,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); sid uuid; m playground_private.social_room_members%rowtype; t timestamptz:=clock_timestamp(); dest uuid; msg uuid; tx double precision; tz double precision; distance double precision; allowed double precision; body text; scope text; peers jsonb; lines jsonb; request_id uuid; prior playground_private.social_room_messages%rowtype;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_room is null or p_room !~ '^[a-z0-9:-]{1,64}$' or p_action is null or p_action not in ('poll','chat','leave','block','report') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>2048 then raise exception 'Invalid world request';end if;
 if not exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=u and a.active) then raise exception 'Room access not granted';end if;
 -- Serialize joins per room so simultaneous entrants cannot exceed the 25-player pilot cap.
 -- Account lock precedes room lock for all actions. No simultaneous live presence in distinct worlds.
 perform pg_advisory_xact_lock(hashtextextended(u::text,730));
 perform pg_advisory_xact_lock(hashtextextended(p_room,729));t:=clock_timestamp();sid:=(auth.jwt()->>'session_id')::uuid;
 if not coalesce(playground_private.active_session(),false) or not exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=u and a.active) then raise exception 'Room access not granted';end if;
 if p_action<>'leave' and exists(select 1 from playground_private.social_room_members r join playground_private.world_room_members a on a.room=r.room and a.user_id=r.uid where r.uid=u and r.room<>p_room and r.enabled and a.active and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=u and (sess.not_after is null or sess.not_after>t))) then raise exception 'Leave the previous world first';end if;
 insert into playground_private.social_room_members(room,uid) values(p_room,u) on conflict do nothing;
 select * into m from playground_private.social_room_members where room=p_room and uid=u and enabled for update;
 if not found then raise exception 'Room access not granted';end if;
 if p_action='leave' then update playground_private.social_room_members set seen=null,session_id=null where room=p_room and uid=u and session_id=sid;return '{}'::jsonb;end if;
 if m.seen is not null and m.seen>t-interval '15 seconds' and m.session_id is distinct from sid and exists(select 1 from auth.sessions sess where sess.id=m.session_id and sess.user_id=u and (sess.not_after is null or sess.not_after>t)) then raise exception 'Account already active in this room';end if;
 if p_action='chat' and (jsonb_typeof(p_data->'text') is distinct from 'string' or jsonb_typeof(p_data->'scope') is distinct from 'string') then raise exception 'Invalid chat';end if;
 if p_action='chat' and p_data ? 'id' then
  if jsonb_typeof(p_data->'id') is distinct from 'string' then raise exception 'Invalid or rate-limited chat';end if;
  request_id:=(p_data->>'id')::uuid;
  select * into prior from playground_private.social_room_messages where id=request_id;
  if found then
   if prior.sender<>u or prior.room<>p_room or prior.body is distinct from btrim(p_data->>'text') or prior.scope is distinct from (p_data->>'scope') then raise exception 'Message unavailable';end if;
   -- Exact replay cannot write a second message or bypass membership/active-presence checks.
   if m.session_id is distinct from sid or m.seen is null or t-m.seen>interval '15 seconds' then raise exception 'Join room first';end if;
   p_action:='poll';p_data:=jsonb_build_object('x',m.x,'z',m.z);
  end if;
 end if;
 if m.last_request is not null and t-m.last_request<interval '200 milliseconds' then raise exception 'Slow down';end if;
 if p_action='poll' then
  if (select count(*) from playground_private.social_room_members r join playground_private.world_room_members a on a.room=r.room and a.user_id=r.uid where r.room=p_room and r.uid<>u and r.enabled and a.active and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=r.uid and (sess.not_after is null or sess.not_after>t)))>=25 then raise exception 'Room full';end if;
  if jsonb_typeof(p_data->'x') is distinct from 'number' or jsonb_typeof(p_data->'z') is distinct from 'number' then raise exception 'Invalid position';end if;
  tx:=(p_data->>'x')::double precision;tz:=(p_data->>'z')::double precision;
  if tx not between -8 and 8 or tz not between -7 and 7 then raise exception 'Invalid position';end if;
  if p_room in ('sanctuary-circle-v02','gallery-living-gardens-v1','gallery-water-sanctuary-v1','gallery-house-of-wisdom-v1','gallery-community-circle-v1','gallery-black-mountain-ranch-v1','gallery-future-earth-v1') and (tx not between -1.5 and 1.5 or tz not between -1.5 and 1.5) then raise exception 'Outside approved world gathering area';end if;
  if p_room like 'gallery-%' and p_room not in ('sanctuary-circle-v02','gallery-living-gardens-v1','gallery-water-sanctuary-v1','gallery-house-of-wisdom-v1','gallery-community-circle-v1','gallery-black-mountain-ranch-v1','gallery-future-earth-v1') then raise exception 'Unknown gallery room';end if;
  -- Server bounds and caps motion per elapsed interval. No input can teleport; inactive players restart at center.
  if m.session_id is distinct from sid or m.seen is null or t-m.seen>interval '15 seconds' then m.x:=0;m.z:=0;allowed:=1;else allowed:=least(4,greatest(0,extract(epoch from t-m.seen)*5));end if;
  distance:=sqrt((tx-m.x)^2+(tz-m.z)^2);
  if distance>allowed and distance>0 then tx:=m.x+(tx-m.x)*allowed/distance;tz:=m.z+(tz-m.z)*allowed/distance;end if;
  update playground_private.social_room_members set x=tx,z=tz,seen=t,last_request=t,session_id=sid where room=p_room and uid=u returning * into m;
 else
  if m.session_id is distinct from sid or m.seen is null or t-m.seen>interval '15 seconds' then raise exception 'Join room first';end if;
  update playground_private.social_room_members set last_request=t where room=p_room and uid=u;
  if p_action='chat' then
   body:=btrim(p_data->>'text');scope:=p_data->>'scope';
   if body is null or char_length(body) not between 1 and 280 or scope is null or scope not in ('nearby','room') or (m.last_chat is not null and t-m.last_chat<interval '1 second') then raise exception 'Invalid or rate-limited chat';end if;
   insert into playground_private.social_room_messages(id,room,sender,body,scope) values(coalesce(request_id,gen_random_uuid()),p_room,u,body,scope) returning id into msg;
   insert into playground_private.social_room_receipts(message,recipient) select msg,r.uid from playground_private.social_room_members r where r.room=p_room and r.enabled and exists(select 1 from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid and a.active) and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=r.uid and (sess.not_after is null or sess.not_after>t)) and not playground_private.social_blocked(u,r.uid) and (scope='room' or (r.x-m.x)^2+(r.z-m.z)^2<=16);
   update playground_private.social_room_members set last_chat=t where room=p_room and uid=u;
  else
   if jsonb_typeof(p_data->'target') is distinct from 'string' or coalesce(p_data->>'target','') !~ '^[a-f0-9-]{36}$' then raise exception 'Invalid traveler';end if;
   select uid into dest from playground_private.social_room_members where room=p_room and alias_id=(p_data->>'target')::uuid and enabled and seen>t-interval '15 seconds' and exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=playground_private.social_room_members.uid and a.active) and exists(select 1 from auth.sessions sess where sess.id=playground_private.social_room_members.session_id and sess.user_id=playground_private.social_room_members.uid and (sess.not_after is null or sess.not_after>t));
   if dest is null or dest=u then raise exception 'Traveler unavailable';end if;
   if p_action='block' then insert into playground_private.social_blocks(owner,target) values(u,dest) on conflict do nothing;
   else if jsonb_typeof(p_data->'reason') is distinct from 'string' then raise exception 'Invalid report';end if;body:=btrim(p_data->>'reason');if body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
    insert into playground_private.social_reports(reporter,target,room,reason) values(u,dest,p_room,body);
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into peers from (
 select r.alias_id as id,(select a.alias from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid) as name,r.x,r.z,extract(epoch from r.seen)*1000 as seen
 from playground_private.social_room_members r where r.room=p_room and r.uid<>u and r.enabled and exists(select 1 from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid and a.active) and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=r.uid and (sess.not_after is null or sess.not_after>t)) and not playground_private.social_blocked(u,r.uid) order by r.seen desc,r.alias_id limit 24) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.at,q."messageId"),'[]'::jsonb) into lines from (
 select s.alias_id as id,w.id as "messageId",case when s.uid=u then 'You' else (select a.alias from playground_private.world_room_members a where a.room=s.room and a.user_id=s.uid) end as name,w.body as text,w.scope,extract(epoch from w.created_at)*1000 as at
 from playground_private.social_room_receipts rec join playground_private.social_room_messages w on w.id=rec.message join playground_private.social_room_members s on s.uid=w.sender and s.room=w.room
 where rec.recipient=u and w.room=p_room and s.enabled and exists(select 1 from playground_private.world_room_members a where a.room=s.room and a.user_id=s.uid and a.active) and w.created_at>t-interval '10 minutes' and not playground_private.social_blocked(u,w.sender) order by w.created_at desc,w.id limit 80) q;
 return jsonb_build_object('alias',(select a.alias from playground_private.world_room_members a where a.room=p_room and a.user_id=u),'position',jsonb_build_object('x',m.x,'z',m.z),'peers',peers,'lines',lines);
end $$;
revoke all on function playground_private.social_world_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.social_world_action(text,text,jsonb) to authenticated;
-- Invoker facade; private schema is not exposed in PostgREST. All authorization happens inside the checked function.
create function public.playground_world_action(p_room text,p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select playground_private.social_world_action(p_room,p_action,p_data)
$$;
revoke all on function public.playground_world_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.playground_world_action(text,text,jsonb) to authenticated;
-- Operator: provision only approved test users in existing world_room_members. No open join or voice signaling.
-- Retention: reads bounded to ten minutes; schedule reviewed purge of expired room messages/receipts before hosted beta.

-- Cooperative actions now use exactly the same authoritative position used for rendering and text recipients.
create or replace function playground_private.coop_advance(p_room text,p_challenge text,p_expected integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare c playground_private.coop_projects%rowtype; tx integer; tz integer;
begin
 if not playground_private.active_session() or p_expected is null or p_expected not between 0 and 2 or not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable or invalid stage';end if;
 if p_challenge='food-garden' then tx:=-5;tz:=-4;elsif p_challenge='learning-pavilion' then tx:=-5;tz:=4;else raise exception 'Unknown challenge';end if;
 select * into c from playground_private.coop_projects where room=p_room and challenge=p_challenge for update;
 if not found or c.stage<>p_expected then raise exception 'Refresh challenge';end if;
 if c.last_actor=auth.uid() then raise exception 'A different member must take the next turn';end if;
 if not exists(select 1 from playground_private.social_room_members p where p.room=p_room and p.uid=auth.uid() and p.enabled and p.session_id=(auth.jwt()->>'session_id')::uuid and p.seen>clock_timestamp()-interval '15 seconds' and (p.x-tx)^2+(p.z-tz)^2<1.35^2) then raise exception 'Walk to the project station first';end if;
 if not exists(select 1 from playground_private.world_room_members m where m.room=p_room and m.user_id=auth.uid() and m.active) then raise exception 'Room unavailable';end if;
 update playground_private.coop_projects set stage=stage+1,last_actor=auth.uid(),updated_at=clock_timestamp() where room=p_room and challenge=p_challenge;
 return playground_private.coop_read(p_room);
end $$;
-- B-11 disposable candidate: recover archived Connect replay/tombstone protections without enabling additional social features. Requires social-world.sql and existing active_session() helper.
create table playground_private.connect_directory (
 uid uuid primary key references auth.users(id) on delete cascade,
 code uuid not null unique default gen_random_uuid(), last_write timestamptz
);
create table playground_private.connect_contacts (
 id uuid primary key default gen_random_uuid(),
 a uuid not null references auth.users(id) on delete cascade,
 b uuid not null references auth.users(id) on delete cascade,
 requester uuid not null references auth.users(id) on delete cascade,
 state text not null default 'pending' check(state in ('pending','accepted')),
 check(a<b and requester in (a,b)), unique(a,b)
);
create table playground_private.connect_threads (
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('direct','group')), title text not null check(char_length(title) between 1 and 60),
 direct_key uuid unique references playground_private.connect_contacts(id) on delete cascade,
 check((kind='direct')=(direct_key is not null))
);
create table playground_private.connect_members (
 thread uuid not null references playground_private.connect_threads(id) on delete cascade,
 uid uuid not null references auth.users(id) on delete cascade,
 state text not null check(state in ('pending','active')), last_read timestamptz not null default clock_timestamp(),
 joined_at timestamptz not null default clock_timestamp(), primary key(thread,uid)
);
create table playground_private.connect_messages (
 id uuid primary key default gen_random_uuid(), thread uuid not null references playground_private.connect_threads(id) on delete cascade,
 sender uuid not null references auth.users(id) on delete cascade, body text not null check(char_length(body) between 1 and 2000),
 created_at timestamptz not null default clock_timestamp()
);
create table playground_private.connect_receipts (
 message uuid not null references playground_private.connect_messages(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade, primary key(message,recipient)
);
create index connect_message_thread on playground_private.connect_messages(thread,created_at desc);
create index connect_receipt_user on playground_private.connect_receipts(recipient,message);
alter table playground_private.connect_directory enable row level security;
alter table playground_private.connect_contacts enable row level security;
alter table playground_private.connect_threads enable row level security;
alter table playground_private.connect_members enable row level security;
alter table playground_private.connect_messages enable row level security;
alter table playground_private.connect_receipts enable row level security;
revoke all on playground_private.connect_directory,playground_private.connect_contacts,playground_private.connect_threads,playground_private.connect_members,playground_private.connect_messages,playground_private.connect_receipts from public,anon,authenticated;
grant select,insert,update,delete on playground_private.connect_directory,playground_private.connect_contacts,playground_private.connect_threads,playground_private.connect_members,playground_private.connect_messages,playground_private.connect_receipts to service_role;
create table playground_private.connect_message_tombstones (
 id uuid primary key, sender uuid not null references auth.users(id) on delete cascade,
 deleted_at timestamptz not null default clock_timestamp()
);
alter table playground_private.connect_message_tombstones enable row level security;
revoke all on playground_private.connect_message_tombstones from public,anon,authenticated;
grant select,insert,update,delete on playground_private.connect_message_tombstones to service_role;
create function playground_private.connect_action(p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); d playground_private.connect_directory%rowtype; c playground_private.connect_contacts%rowtype; th playground_private.connect_threads%rowtype; other uuid; target uuid; tid uuid; mid uuid; request_id uuid; prior playground_private.connect_messages%rowtype; body text; contacts jsonb; threads jsonb; messages jsonb;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_action is null or p_action not in ('list','rotate','request','accept','decline','dm','group','invite','join','leave','send','read','block','delete_message') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>10000 then raise exception 'Invalid request';end if;
 insert into playground_private.connect_directory(uid) values(u) on conflict do nothing;
 select * into d from playground_private.connect_directory where uid=u for update;
 t:=clock_timestamp();if not coalesce(playground_private.active_session(),false) then raise exception 'Sign in required';end if;
 if p_action not in ('list','read') then
  if d.last_write is not null and t-d.last_write<interval '600 milliseconds' then raise exception 'Slow down';end if;
  update playground_private.connect_directory set last_write=t where uid=u;
 end if;
 if p_data ? 'thread' then tid:=(p_data->>'thread')::uuid;end if;
 if p_action='rotate' then update playground_private.connect_directory set code=gen_random_uuid() where uid=u returning * into d;
 elsif p_action='request' then
  select uid into other from playground_private.connect_directory where code=(p_data->>'code')::uuid;
  if other is null or other=u or playground_private.social_blocked(u,other) then raise exception 'Contact unavailable';end if;
  -- Pair lock prevents simultaneous reverse requests from creating two records.
  perform pg_advisory_xact_lock(hashtextextended(least(u,other)::text||greatest(u,other)::text,951));
  if (select count(*) from playground_private.connect_contacts where u in (a,b))>=100 or (select count(*) from playground_private.connect_contacts where other in (a,b))>=100 then raise exception 'Contact limit';end if;
  insert into playground_private.connect_contacts(a,b,requester) values(least(u,other),greatest(u,other),u) on conflict(a,b) do nothing;
 elsif p_action in ('accept','decline','dm','block','invite') then
  select * into c from playground_private.connect_contacts where id=(p_data->>'contact')::uuid and u in (a,b) for update;
  if not found then raise exception 'Contact unavailable';end if;
  other:=case when c.a=u then c.b else c.a end;
  if p_action='block' then insert into playground_private.social_blocks values(u,other) on conflict do nothing;
  elsif playground_private.social_blocked(u,other) then raise exception 'Contact unavailable';
  elsif p_action='accept' then
   if c.requester=u or c.state<>'pending' then raise exception 'No incoming request';end if;
   update playground_private.connect_contacts set state='accepted' where id=c.id;
  elsif p_action='decline' then
   if c.state<>'pending' then raise exception 'Not pending';end if;
   delete from playground_private.connect_contacts where id=c.id;
  elsif c.state<>'accepted' then raise exception 'Consent required';
  elsif p_action='dm' then
   insert into playground_private.connect_threads(owner,kind,title,direct_key) values(u,'direct','Private conversation',c.id) on conflict(direct_key) do nothing;
   select id into tid from playground_private.connect_threads where direct_key=c.id;
   insert into playground_private.connect_members(thread,uid,state) values(tid,u,'active'),(tid,other,'active') on conflict(thread,uid) do nothing;
  else
   select * into th from playground_private.connect_threads where id=tid and owner=u and kind='group' for update;
   if not found or not exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') then raise exception 'Group unavailable';end if;
   if (select count(*) from playground_private.connect_members where thread=tid)>=20 then raise exception 'Group full';end if;
   insert into playground_private.connect_members(thread,uid,state) values(tid,other,'pending') on conflict do nothing;
  end if;
 elsif p_action='group' then
  body:=btrim(p_data->>'title');if body is null or char_length(body) not between 1 and 60 or (select count(*) from playground_private.connect_threads where owner=u and kind='group')>=20 then raise exception 'Invalid group or limit';end if;
  insert into playground_private.connect_threads(owner,kind,title) values(u,'group',body) returning id into tid;
  insert into playground_private.connect_members(thread,uid,state) values(tid,u,'active');
 elsif p_action='join' then
  select * into th from playground_private.connect_threads where id=tid and kind='group';
  if not found or playground_private.social_blocked(u,th.owner) then raise exception 'Group unavailable';end if;
  update playground_private.connect_members set state='active',joined_at=t,last_read=t where thread=tid and uid=u and state='pending';
  if not found then raise exception 'Invitation unavailable';end if;
 elsif p_action='leave' then
  select * into th from playground_private.connect_threads where id=tid and kind='group' for update;
  if not found then raise exception 'Group unavailable';end if;
  if not exists(select 1 from playground_private.connect_members where thread=tid and uid=u) then raise exception 'Group unavailable';end if;
  if th.owner=u then raise exception 'Group owner cannot leave; operator closure required';end if;
  delete from playground_private.connect_members where thread=tid and uid=u;
 elsif p_action in ('send','read','delete_message') then
  select * into th from playground_private.connect_threads where id=tid;
  if not found or not exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') then raise exception 'Conversation unavailable';end if;
  if th.kind='direct' and exists(select 1 from playground_private.connect_members m where m.thread=tid and playground_private.social_blocked(u,m.uid)) then raise exception 'Conversation unavailable';end if;
  if p_action='send' then
   if jsonb_typeof(p_data->'text') is distinct from 'string' then raise exception 'Invalid message';end if;
   body:=btrim(p_data->>'text');if body is null or char_length(body) not between 1 and 2000 then raise exception 'Invalid message';end if;
   if p_data ? 'id' then
    if jsonb_typeof(p_data->'id') is distinct from 'string' then raise exception 'Invalid message';end if;
    request_id:=(p_data->>'id')::uuid;
   end if;
   if request_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(request_id::text,952));
    if not coalesce(playground_private.active_session(),false) then raise exception 'Sign in required';end if;
   end if;
   if request_id is not null and exists(select 1 from playground_private.connect_message_tombstones z where z.id=request_id) then raise exception 'Message unavailable';end if;
   select * into prior from playground_private.connect_messages where id=request_id;
   if found then
    if prior.sender<>u or prior.thread<>tid or prior.body is distinct from body then raise exception 'Message unavailable';end if;
   else
    if (select count(*) from playground_private.connect_messages where sender=u and created_at>t-interval '1 minute')>=30 then raise exception 'Message limit';end if;
    insert into playground_private.connect_messages(id,thread,sender,body) values(coalesce(request_id,gen_random_uuid()),tid,u,body) on conflict(id) do nothing returning id into mid;
    if mid is null then
     select * into prior from playground_private.connect_messages where id=request_id;
     if not found or prior.sender<>u or prior.thread<>tid or prior.body is distinct from body then raise exception 'Message unavailable';end if;
    else
     insert into playground_private.connect_receipts(message,recipient) select mid,m.uid from playground_private.connect_members m where m.thread=tid and m.state='active' and not playground_private.social_blocked(u,m.uid);
    end if;
   end if;
  elsif p_action='read' then update playground_private.connect_members set last_read=t where thread=tid and uid=u;
  else
   if jsonb_typeof(p_data->'message') is distinct from 'string' then raise exception 'Message unavailable';end if;
   request_id:=(p_data->>'message')::uuid;
   perform pg_advisory_xact_lock(hashtextextended(request_id::text,952));
   if not coalesce(playground_private.active_session(),false) then raise exception 'Sign in required';end if;
   delete from playground_private.connect_messages where id=request_id and thread=tid and sender=u returning id into mid;if not found then raise exception 'Message unavailable';end if;
   insert into playground_private.connect_message_tombstones(id,sender) values(mid,u) on conflict(id) do nothing;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into contacts from (
 select c1.id,c1.state,c1.requester=u as outgoing,'Member '||left(c1.id::text,6) as name
 from playground_private.connect_contacts c1 where u in(c1.a,c1.b) and not playground_private.social_blocked(c1.a,c1.b) order by c1.id limit 100) q;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into threads from (
 select f.id,f.kind,f.title,m.state,f.owner=u as owner,(select count(*) from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message where r.recipient=u and x.thread=f.id and x.sender<>u and x.created_at>m.last_read and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender)) as unread
 from playground_private.connect_members m join playground_private.connect_threads f on f.id=m.thread where m.uid=u and not (f.kind='direct' and exists(select 1 from playground_private.connect_members o where o.thread=f.id and playground_private.social_blocked(u,o.uid))) order by f.id limit 120) q;
 messages:='[]'::jsonb;
 if tid is not null and exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') and not exists(select 1 from playground_private.connect_threads f join playground_private.connect_members o on o.thread=f.id where f.id=tid and f.kind='direct' and playground_private.social_blocked(u,o.uid)) then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.at,q.id),'[]'::jsonb) into messages from (
   select x.id,x.sender=u as mine,case when x.sender=u then 'You' else 'Member '||left(md5(tid::text||x.sender::text),6) end as name,x.body as text,extract(epoch from x.created_at)*1000 as at
   from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message join playground_private.connect_members m on m.thread=x.thread and m.uid=u
   where r.recipient=u and x.thread=tid and x.created_at>=m.joined_at and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender) order by x.created_at desc,x.id limit 100) q;
 end if;
 return jsonb_build_object('code',d.code,'contacts',contacts,'threads',threads,'thread',tid,'messages',messages);
end $$;
revoke all on function playground_private.connect_action(text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.connect_action(text,jsonb) to authenticated;
create function public.playground_connect_action(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select playground_private.connect_action(p_action,p_data)
$$;
revoke all on function public.playground_connect_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.playground_connect_action(text,jsonb) to authenticated;
-- Before hosted launch: enforce abuse quotas across accounts, operator moderation, scheduled 30-day message purge,
-- account deletion semantics, group owner closure, notification consent. No end-to-end encryption claim.

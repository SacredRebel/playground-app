-- Review candidate only. Apply via existing disposable CLI workflow, never hosted by this PR.
-- Reuse the approved world_room_members allowlist and active_session(); no parallel operator membership.
-- Retire the older text-only public RPCs once this combined candidate is applied.
alter table playground_private.world_room_members drop constraint world_room_members_room_check;
alter table playground_private.world_room_members add constraint world_room_members_room_check check(room ~ '^[a-z0-9:-]{1,64}
create table playground_private.social_room_members (
 room text not null check(room ~ '^[a-z0-9:-]{1,64}$'),
 uid uuid not null references auth.users(id) on delete cascade,
 alias_id uuid not null default gen_random_uuid(),
 enabled boolean not null default true,
 x double precision not null default 0 check(x between -8 and 8),
 z double precision not null default 0 check(z between -7 and 7),
 seen timestamptz, last_request timestamptz, last_chat timestamptz,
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
declare u uuid:=auth.uid(); m playground_private.social_room_members%rowtype; t timestamptz:=clock_timestamp(); dest uuid; msg uuid; tx double precision; tz double precision; distance double precision; allowed double precision; body text; scope text; peers jsonb; lines jsonb;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_room is null or p_room !~ '^[a-z0-9:-]{1,64}$' or p_action is null or p_action not in ('poll','chat','leave','block','report') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>2048 then raise exception 'Invalid world request';end if;
 if not exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=u and a.active) then raise exception 'Room access not granted';end if;
 insert into playground_private.social_room_members(room,uid) values(p_room,u) on conflict do nothing;
 select * into m from playground_private.social_room_members where room=p_room and uid=u and enabled for update;
 if not found then raise exception 'Room access not granted';end if;
 if p_action='leave' then update playground_private.social_room_members set seen=null where room=p_room and uid=u;return '{}'::jsonb;end if;
 if m.last_request is not null and t-m.last_request<interval '200 milliseconds' then raise exception 'Slow down';end if;
 if p_action='poll' then
  if jsonb_typeof(p_data->'x') is distinct from 'number' or jsonb_typeof(p_data->'z') is distinct from 'number' then raise exception 'Invalid position';end if;
  tx:=(p_data->>'x')::double precision;tz:=(p_data->>'z')::double precision;
  if tx not between -8 and 8 or tz not between -7 and 7 then raise exception 'Invalid position';end if;
  -- Server bounds and caps motion per elapsed interval. No input can teleport; inactive players restart at center.
  if m.seen is null or t-m.seen>interval '15 seconds' then m.x:=0;m.z:=0;allowed:=1;else allowed:=least(4,greatest(0,extract(epoch from t-m.seen)*5));end if;
  distance:=sqrt((tx-m.x)^2+(tz-m.z)^2);
  if distance>allowed and distance>0 then tx:=m.x+(tx-m.x)*allowed/distance;tz:=m.z+(tz-m.z)*allowed/distance;end if;
  update playground_private.social_room_members set x=tx,z=tz,seen=t,last_request=t where room=p_room and uid=u returning * into m;
 else
  if m.seen is null or t-m.seen>interval '15 seconds' then raise exception 'Join room first';end if;
  update playground_private.social_room_members set last_request=t where room=p_room and uid=u;
  if p_action='chat' then
   body:=btrim(p_data->>'text');scope:=p_data->>'scope';
   if body is null or char_length(body) not between 1 and 280 or scope is null or scope not in ('nearby','room') or (m.last_chat is not null and t-m.last_chat<interval '1 second') then raise exception 'Invalid or rate-limited chat';end if;
   insert into playground_private.social_room_messages(room,sender,body,scope) values(p_room,u,body,scope) returning id into msg;
   insert into playground_private.social_room_receipts(message,recipient) select msg,r.uid from playground_private.social_room_members r where r.room=p_room and r.enabled and exists(select 1 from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid and a.active) and r.seen>t-interval '15 seconds' and not playground_private.social_blocked(u,r.uid) and (scope='room' or (r.x-m.x)^2+(r.z-m.z)^2<=16);
   update playground_private.social_room_members set last_chat=t where room=p_room and uid=u;
  else
   if coalesce(p_data->>'target','') !~ '^[a-f0-9-]{36}$' then raise exception 'Invalid traveler';end if;
   select uid into dest from playground_private.social_room_members where room=p_room and alias_id=(p_data->>'target')::uuid and enabled and seen>t-interval '15 seconds' and exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=playground_private.social_room_members.uid and a.active);
   if dest is null or dest=u then raise exception 'Traveler unavailable';end if;
   if p_action='block' then insert into playground_private.social_blocks values(u,dest) on conflict do nothing;
   else body:=btrim(p_data->>'reason');if body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
    insert into playground_private.social_reports(reporter,target,room,reason) values(u,dest,p_room,body);
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into peers from (
 select r.alias_id as id,'Traveler '||left(r.alias_id::text,4) as name,r.x,r.z,extract(epoch from r.seen)*1000 as seen
 from playground_private.social_room_members r where r.room=p_room and r.uid<>u and r.enabled and r.seen>t-interval '15 seconds' and not playground_private.social_blocked(u,r.uid) order by r.seen desc limit 24) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.at),'[]'::jsonb) into lines from (
 select s.alias_id as id,case when s.uid=u then 'You' else 'Traveler '||left(s.alias_id::text,4) end as name,w.body as text,w.scope,extract(epoch from w.created_at)*1000 as at
 from playground_private.social_room_receipts rec join playground_private.social_room_messages w on w.id=rec.message join playground_private.social_room_members s on s.uid=w.sender and s.room=w.room
 where rec.recipient=u and w.room=p_room and s.enabled and exists(select 1 from playground_private.world_room_members a where a.room=s.room and a.user_id=s.uid and a.active) and w.created_at>t-interval '10 minutes' and not playground_private.social_blocked(u,w.sender) order by w.created_at desc,w.id limit 80) q;
 return jsonb_build_object('alias','Traveler '||left(m.alias_id::text,4),'position',jsonb_build_object('x',m.x,'z',m.z),'peers',peers,'lines',lines);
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
);
revoke execute on function public.world_room_read(text),public.world_room_send(text,uuid,text) from authenticated;
revoke execute on function playground_private.world_room_read(text),playground_private.world_room_send(text,uuid,text) from authenticated;
create table playground_private.social_room_members (
 room text not null check(room ~ '^[a-z0-9:-]{1,64}$'),
 uid uuid not null references auth.users(id) on delete cascade,
 alias_id uuid not null default gen_random_uuid(),
 enabled boolean not null default true,
 x double precision not null default 0 check(x between -8 and 8),
 z double precision not null default 0 check(z between -7 and 7),
 seen timestamptz, last_request timestamptz, last_chat timestamptz,
 primary key(room,uid), unique(room,alias_id)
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
declare u uuid:=auth.uid(); m playground_private.social_room_members%rowtype; t timestamptz:=clock_timestamp(); dest uuid; msg uuid; tx double precision; tz double precision; distance double precision; allowed double precision; body text; scope text; peers jsonb; lines jsonb;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_room is null or p_room !~ '^[a-z0-9:-]{1,64}$' or p_action is null or p_action not in ('poll','chat','leave','block','report') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>2048 then raise exception 'Invalid world request';end if;
 select * into m from playground_private.social_room_members where room=p_room and uid=u and enabled for update;
 if not found then raise exception 'Room access not granted';end if;
 if p_action='leave' then update playground_private.social_room_members set seen=null where room=p_room and uid=u;return '{}'::jsonb;end if;
 if m.last_request is not null and t-m.last_request<interval '200 milliseconds' then raise exception 'Slow down';end if;
 if p_action='poll' then
  if jsonb_typeof(p_data->'x') is distinct from 'number' or jsonb_typeof(p_data->'z') is distinct from 'number' then raise exception 'Invalid position';end if;
  tx:=(p_data->>'x')::double precision;tz:=(p_data->>'z')::double precision;
  if tx not between -8 and 8 or tz not between -7 and 7 then raise exception 'Invalid position';end if;
  -- Server bounds and caps motion per elapsed interval. No input can teleport; inactive players restart at center.
  if m.seen is null or t-m.seen>interval '15 seconds' then m.x:=0;m.z:=0;allowed:=1;else allowed:=least(4,greatest(0,extract(epoch from t-m.seen)*5));end if;
  distance:=sqrt((tx-m.x)^2+(tz-m.z)^2);
  if distance>allowed and distance>0 then tx:=m.x+(tx-m.x)*allowed/distance;tz:=m.z+(tz-m.z)*allowed/distance;end if;
  update playground_private.social_room_members set x=tx,z=tz,seen=t,last_request=t where room=p_room and uid=u returning * into m;
 else
  if m.seen is null or t-m.seen>interval '15 seconds' then raise exception 'Join room first';end if;
  update playground_private.social_room_members set last_request=t where room=p_room and uid=u;
  if p_action='chat' then
   body:=btrim(p_data->>'text');scope:=p_data->>'scope';
   if body is null or char_length(body) not between 1 and 280 or scope is null or scope not in ('nearby','room') or (m.last_chat is not null and t-m.last_chat<interval '1 second') then raise exception 'Invalid or rate-limited chat';end if;
   insert into playground_private.social_room_messages(room,sender,body,scope) values(p_room,u,body,scope) returning id into msg;
   insert into playground_private.social_room_receipts(message,recipient) select msg,r.uid from playground_private.social_room_members r where r.room=p_room and r.enabled and r.seen>t-interval '15 seconds' and not playground_private.social_blocked(u,r.uid) and (scope='room' or (r.x-m.x)^2+(r.z-m.z)^2<=16);
   update playground_private.social_room_members set last_chat=t where room=p_room and uid=u;
  else
   if coalesce(p_data->>'target','') !~ '^[a-f0-9-]{36}$' then raise exception 'Invalid traveler';end if;
   select uid into dest from playground_private.social_room_members where room=p_room and alias_id=(p_data->>'target')::uuid and enabled and seen>t-interval '15 seconds' and exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=playground_private.social_room_members.uid and a.active);
   if dest is null or dest=u then raise exception 'Traveler unavailable';end if;
   if p_action='block' then insert into playground_private.social_blocks values(u,dest) on conflict do nothing;
   else body:=btrim(p_data->>'reason');if body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
    insert into playground_private.social_reports(reporter,target,room,reason) values(u,dest,p_room,body);
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into peers from (
 select r.alias_id as id,'Traveler '||left(r.alias_id::text,4) as name,r.x,r.z,extract(epoch from r.seen)*1000 as seen
 from playground_private.social_room_members r where r.room=p_room and r.uid<>u and r.enabled and r.seen>t-interval '15 seconds' and not playground_private.social_blocked(u,r.uid) order by r.seen desc limit 24) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.at),'[]'::jsonb) into lines from (
 select s.alias_id as id,case when s.uid=u then 'You' else 'Traveler '||left(s.alias_id::text,4) end as name,w.body as text,w.scope,extract(epoch from w.created_at)*1000 as at
 from playground_private.social_room_receipts rec join playground_private.social_room_messages w on w.id=rec.message join playground_private.social_room_members s on s.uid=w.sender and s.room=w.room
 where rec.recipient=u and w.room=p_room and s.enabled and w.created_at>t-interval '10 minutes' and not playground_private.social_blocked(u,w.sender) order by w.created_at desc,w.id limit 80) q;
 return jsonb_build_object('alias','Traveler '||left(m.alias_id::text,4),'position',jsonb_build_object('x',m.x,'z',m.z),'peers',peers,'lines',lines);
end $$;
revoke all on function playground_private.social_world_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.social_world_action(text,text,jsonb) to authenticated;
-- Invoker facade; private schema is not exposed in PostgREST. All authorization happens inside the checked function.
create function public.playground_world_action(p_room text,p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select playground_private.social_world_action(p_room,p_action,p_data)
$$;
revoke all on function public.playground_world_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.playground_world_action(text,text,jsonb) to authenticated;
-- Operator: provision only approved test users in social_room_members. No open join or voice signaling.
-- Retention: reads bounded to ten minutes; schedule reviewed purge of expired room messages/receipts before hosted beta.

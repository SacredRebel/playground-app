-- B-11 forward-only review candidate for an already-installed pre-B11 integrator_social.
-- Do not apply alongside the fresh combined schema; no hosted action authorized.
-- Existing nonblank validation is intentionally validated: legacy violations abort
-- the transaction instead of silently deleting, trimming or rewriting user data.
begin;
do $$
begin
 if position('coalesce(request_id,gen_random_uuid())' in pg_get_functiondef('playground_private.social_world_action(text,text,jsonb)'::regprocedure))=0 then
  raise exception 'B-11 requires the reviewed pre-hardening social baseline';
 end if;
end $$;
alter table playground_private.social_room_messages
 add constraint social_room_messages_b11_nonblank check(body ~ '[^[:space:]]');
alter table playground_private.social_reports
 add constraint social_reports_b11_nonblank check(reason ~ '[^[:space:]]');
create or replace function playground_private.social_world_action(p_room text,p_action text,p_data jsonb) returns jsonb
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
 -- Stable client retry ID is mandatory: never synthesize a different ID on retry.
 if p_action='chat' then
  if jsonb_typeof(p_data->'id') is distinct from 'string' or (p_data->>'id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Invalid or rate-limited chat';end if;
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
   if body is null or body !~ '[^[:space:]]' or char_length(body) not between 1 and 280 or scope is null or scope not in ('nearby','room') or (m.last_chat is not null and t-m.last_chat<interval '1 second') then raise exception 'Invalid or rate-limited chat';end if;
   -- Different room locks do not serialize a global message UUID collision.
   -- Normalize that conflict to the same opaque denial as a foreign replay.
   insert into playground_private.social_room_messages(id,room,sender,body,scope) values(request_id,p_room,u,body,scope)
    on conflict(id) do nothing returning id into msg;
   if not found then raise exception 'Message unavailable';end if;
   insert into playground_private.social_room_receipts(message,recipient) select msg,r.uid from playground_private.social_room_members r where r.room=p_room and r.enabled and exists(select 1 from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid and a.active) and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=r.uid and (sess.not_after is null or sess.not_after>t)) and not playground_private.social_blocked(u,r.uid) and (scope='room' or (r.x-m.x)^2+(r.z-m.z)^2<=16);
   update playground_private.social_room_members set last_chat=t where room=p_room and uid=u;
  else
   if jsonb_typeof(p_data->'target') is distinct from 'string' or coalesce(p_data->>'target','') !~ '^[a-f0-9-]{36}$' then raise exception 'Invalid traveler';end if;
   select uid into dest from playground_private.social_room_members where room=p_room and alias_id=(p_data->>'target')::uuid and enabled and seen>t-interval '15 seconds' and exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=playground_private.social_room_members.uid and a.active) and exists(select 1 from auth.sessions sess where sess.id=playground_private.social_room_members.session_id and sess.user_id=playground_private.social_room_members.uid and (sess.not_after is null or sess.not_after>t));
   if dest is null or dest=u then raise exception 'Traveler unavailable';end if;
   if p_action='block' then insert into playground_private.social_blocks(owner,target) values(u,dest) on conflict do nothing;
   else if jsonb_typeof(p_data->'reason') is distinct from 'string' then raise exception 'Invalid report';end if;body:=btrim(p_data->>'reason');if body is null or body !~ '[^[:space:]]' or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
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
commit;

-- Forward-only candidate from hosted PR35 60c087e576114a46211126d08453c3dab0ba64e2 to reviewed PR50.
-- Apply once, atomically, only after the exact baseline and both CI installation paths pass.
-- No production grants, accounts, schedules or financial activation. Do not replay the full schema drafts.
do $$ begin
 if to_regclass('playground_private.social_room_members') is null or to_regclass('playground_private.connect_directory') is null or to_regclass('public.world_drafts') is null then raise exception 'Missing PR35 baseline';end if;
 if exists(select 1 from information_schema.columns where table_schema='playground_private' and table_name='social_room_members' and column_name='session_id') or exists(select 1 from information_schema.columns where table_schema='public' and table_name='world_drafts' and column_name='revision') then raise exception 'Unexpected or already upgraded schema; reconcile history first';end if;
end $$;
alter table playground_private.social_room_members add column session_id uuid;
alter table playground_private.social_blocks add column block_id uuid not null unique default gen_random_uuid();
alter table playground_private.connect_directory add column allow_requests boolean not null default true,add column show_online boolean not null default false,add column notify_in_app boolean not null default true,add column last_seen timestamptz,add column session_id uuid;
alter table playground_private.connect_threads add column scheduled_at timestamptz;
alter table playground_private.connect_threads drop constraint connect_threads_kind_check;
alter table playground_private.connect_threads add constraint connect_threads_kind_check check(kind in ('direct','group','channel'));
-- Existing presence is not accepted without a newly authenticated heartbeat.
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
   if coalesce(p_data->>'target','') !~ '^[a-f0-9-]{36}$' then raise exception 'Invalid traveler';end if;
   select uid into dest from playground_private.social_room_members where room=p_room and alias_id=(p_data->>'target')::uuid and enabled and seen>t-interval '15 seconds' and exists(select 1 from playground_private.world_room_members a where a.room=p_room and a.user_id=playground_private.social_room_members.uid and a.active);
   if dest is null or dest=u then raise exception 'Traveler unavailable';end if;
   if p_action='block' then insert into playground_private.social_blocks(owner,target) values(u,dest) on conflict do nothing;
   else body:=btrim(p_data->>'reason');if body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Invalid or rate-limited report';end if;
    insert into playground_private.social_reports(reporter,target,room,reason) values(u,dest,p_room,body);
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into peers from (
 select r.alias_id as id,(select a.alias from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid) as name,r.x,r.z,extract(epoch from r.seen)*1000 as seen
 from playground_private.social_room_members r where r.room=p_room and r.uid<>u and r.enabled and exists(select 1 from playground_private.world_room_members a where a.room=r.room and a.user_id=r.uid and a.active) and r.seen>t-interval '15 seconds' and exists(select 1 from auth.sessions sess where sess.id=r.session_id and sess.user_id=r.uid and (sess.not_after is null or sess.not_after>t)) and not playground_private.social_blocked(u,r.uid) order by r.seen desc limit 24) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.at),'[]'::jsonb) into lines from (
 select s.alias_id as id,case when s.uid=u then 'You' else (select a.alias from playground_private.world_room_members a where a.room=s.room and a.user_id=s.uid) end as name,w.body as text,w.scope,extract(epoch from w.created_at)*1000 as at
 from playground_private.social_room_receipts rec join playground_private.social_room_messages w on w.id=rec.message join playground_private.social_room_members s on s.uid=w.sender and s.room=w.room
 where rec.recipient=u and w.room=p_room and s.enabled and exists(select 1 from playground_private.world_room_members a where a.room=s.room and a.user_id=s.uid and a.active) and w.created_at>t-interval '10 minutes' and not playground_private.social_blocked(u,w.sender) order by w.created_at desc,w.id limit 80) q;
 return jsonb_build_object('alias',(select a.alias from playground_private.world_room_members a where a.room=p_room and a.user_id=u),'position',jsonb_build_object('x',m.x,'z',m.z),'peers',peers,'lines',lines);
end $$;
revoke all on function playground_private.social_world_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.social_world_action(text,text,jsonb) to authenticated;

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

-- Deleted message IDs stay reserved so an ambiguous retry cannot resurrect a message the sender deleted.
create table playground_private.connect_message_tombstones (
 id uuid primary key, sender uuid not null references auth.users(id) on delete cascade,
 deleted_at timestamptz not null default clock_timestamp()
);
alter table playground_private.connect_message_tombstones enable row level security;
revoke all on playground_private.connect_message_tombstones from public,anon,authenticated;
grant select,insert,update,delete on playground_private.connect_message_tombstones to service_role;
create or replace function playground_private.connect_action(p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); d playground_private.connect_directory%rowtype; c playground_private.connect_contacts%rowtype; th playground_private.connect_threads%rowtype; other uuid; target uuid; tid uuid; mid uuid; request_id uuid; prior playground_private.connect_messages%rowtype; body text; contacts jsonb; threads jsonb; messages jsonb;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_action is null or p_action not in ('list','rotate','request','accept','decline','dm','group','invite','join','leave','send','read','block','delete_message','unblock','remove_contact','close_group','preferences','channel','report_message','remove_member') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>10000 then raise exception 'Invalid request';end if;
 insert into playground_private.connect_directory(uid) values(u) on conflict do nothing;
 select * into d from playground_private.connect_directory where uid=u for update;
 t:=clock_timestamp();if not coalesce(playground_private.active_session(),false) then raise exception 'Sign in required';end if;
 update playground_private.connect_directory set last_seen=t,session_id=(auth.jwt()->>'session_id')::uuid where uid=u returning * into d;
 if p_action not in ('list','read') then
  if d.last_write is not null and t-d.last_write<interval '600 milliseconds' then raise exception 'Slow down';end if;
  update playground_private.connect_directory set last_write=t where uid=u;
 end if;
 if p_data ? 'thread' then tid:=(p_data->>'thread')::uuid;end if;
 if p_action='preferences' then
  if jsonb_typeof(p_data->'allowRequests') is distinct from 'boolean' or jsonb_typeof(p_data->'showOnline') is distinct from 'boolean' or jsonb_typeof(p_data->'notifyInApp') is distinct from 'boolean' then raise exception 'Invalid preferences';end if;
  update playground_private.connect_directory set allow_requests=(p_data->>'allowRequests')::boolean,show_online=(p_data->>'showOnline')::boolean,notify_in_app=(p_data->>'notifyInApp')::boolean where uid=u returning * into d;
 elsif p_action='unblock' then
  delete from playground_private.social_blocks where owner=u and block_id=(p_data->>'block')::uuid;if not found then raise exception 'Block unavailable';end if;
 elsif p_action='remove_member' then
  select * into th from playground_private.connect_threads where id=tid and owner=u and kind in ('group','channel') for update;if not found then raise exception 'Group unavailable';end if;
  select * into c from playground_private.connect_contacts where id=(p_data->>'contact')::uuid and u in(a,b);if not found then raise exception 'Contact unavailable';end if;
  other:=case when c.a=u then c.b else c.a end;
  delete from playground_private.connect_members where thread=tid and uid=other;if not found then raise exception 'Member unavailable';end if;
 elsif p_action='close_group' then
  delete from playground_private.connect_threads where id=tid and owner=u and kind in ('group','channel');if not found then raise exception 'Group unavailable';end if;tid:=null;
 elsif p_action='rotate' then update playground_private.connect_directory set code=gen_random_uuid() where uid=u returning * into d;
 elsif p_action='request' then
  select uid into other from playground_private.connect_directory where code=(p_data->>'code')::uuid and allow_requests;
  if other is null or other=u or playground_private.social_blocked(u,other) then raise exception 'Contact unavailable';end if;
  -- Pair lock prevents simultaneous reverse requests from creating two records.
  perform pg_advisory_xact_lock(hashtextextended(least(u,other)::text||greatest(u,other)::text,951));
  if (select count(*) from playground_private.connect_contacts where u in (a,b))>=100 or (select count(*) from playground_private.connect_contacts where other in (a,b))>=100 then raise exception 'Contact limit';end if;
  insert into playground_private.connect_contacts(a,b,requester) values(least(u,other),greatest(u,other),u) on conflict(a,b) do nothing;
 elsif p_action in ('accept','decline','dm','block','invite','remove_contact') then
  select * into c from playground_private.connect_contacts where id=(p_data->>'contact')::uuid and u in (a,b) for update;
  if not found then raise exception 'Contact unavailable';end if;
  other:=case when c.a=u then c.b else c.a end;
  if p_action='block' then insert into playground_private.social_blocks(owner,target) values(u,other) on conflict do nothing;
  elsif playground_private.social_blocked(u,other) then raise exception 'Contact unavailable';
  elsif p_action='accept' then
   if c.requester=u or c.state<>'pending' then raise exception 'No incoming request';end if;
   update playground_private.connect_contacts set state='accepted' where id=c.id;
  elsif p_action='decline' then
   if c.state<>'pending' then raise exception 'Not pending';end if;
   delete from playground_private.connect_contacts where id=c.id;
  elsif p_action='remove_contact' then
   if c.state<>'accepted' then raise exception 'Contact unavailable';end if;delete from playground_private.connect_contacts where id=c.id;
  elsif c.state<>'accepted' then raise exception 'Consent required';
  elsif p_action='dm' then
   insert into playground_private.connect_threads(owner,kind,title,direct_key) values(u,'direct','Private conversation',c.id) on conflict(direct_key) do nothing;
   select id into tid from playground_private.connect_threads where direct_key=c.id;
   insert into playground_private.connect_members(thread,uid,state) values(tid,u,'active'),(tid,other,'active') on conflict(thread,uid) do nothing;
  else
   select * into th from playground_private.connect_threads where id=tid and owner=u and kind in ('group','channel') for update;
   if not found or not exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') then raise exception 'Group unavailable';end if;
   if (select count(*) from playground_private.connect_members where thread=tid)>=20 then raise exception 'Group full';end if;
   insert into playground_private.connect_members(thread,uid,state) values(tid,other,'pending') on conflict do nothing;
  end if;
 elsif p_action in ('group','channel') then
  body:=btrim(p_data->>'title');if body is null or char_length(body) not between 1 and 60 or (select count(*) from playground_private.connect_threads where owner=u and kind in ('group','channel'))>=20 then raise exception 'Invalid group or limit';end if;
  if p_data ? 'scheduledAt' and ((p_data->>'scheduledAt')::timestamptz is null or (p_data->>'scheduledAt')::timestamptz<=t or (p_data->>'scheduledAt')::timestamptz>t+interval '1 year') then raise exception 'Invalid event date';end if;
  insert into playground_private.connect_threads(owner,kind,title,scheduled_at) values(u,p_action,body,(p_data->>'scheduledAt')::timestamptz) returning id into tid;
  insert into playground_private.connect_members(thread,uid,state) values(tid,u,'active');
 elsif p_action='join' then
  select * into th from playground_private.connect_threads where id=tid and kind in ('group','channel') for update;
  if not found or playground_private.social_blocked(u,th.owner) then raise exception 'Group unavailable';end if;
  update playground_private.connect_members set state='active',joined_at=t,last_read=t where thread=tid and uid=u and state='pending';
  if not found then raise exception 'Invitation unavailable';end if;
 elsif p_action='leave' then
  select * into th from playground_private.connect_threads where id=tid and kind in ('group','channel') for update;
  if not found then raise exception 'Group unavailable';end if;
  if not exists(select 1 from playground_private.connect_members where thread=tid and uid=u) then raise exception 'Group unavailable';end if;
  if th.owner=u then raise exception 'Group owner cannot leave; operator closure required';end if;
  delete from playground_private.connect_members where thread=tid and uid=u;
 elsif p_action in ('send','read','delete_message','report_message') then
  select * into th from playground_private.connect_threads where id=tid for update;
  if not found or not exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') then raise exception 'Conversation unavailable';end if;
  if th.kind='direct' and exists(select 1 from playground_private.connect_members m where m.thread=tid and playground_private.social_blocked(u,m.uid)) then raise exception 'Conversation unavailable';end if;
  if p_action='send' then
   body:=btrim(p_data->>'text');if body is null or char_length(body) not between 1 and 2000 then raise exception 'Invalid message';end if;
   if p_data ? 'id' then
    if jsonb_typeof(p_data->'id') is distinct from 'string' then raise exception 'Invalid message';end if;
    request_id:=(p_data->>'id')::uuid;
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
  elsif p_action='report_message' then
   body:=btrim(p_data->>'reason');select x.sender into target from playground_private.connect_messages x join playground_private.connect_receipts r on r.message=x.id and r.recipient=u where x.id=(p_data->>'message')::uuid and x.thread=tid and x.sender<>u and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender);
   if target is null or body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Report unavailable';end if;
   insert into playground_private.social_reports(reporter,target,room,reason) values(u,target,'connect',body);
  elsif p_action='read' then update playground_private.connect_members set last_read=t where thread=tid and uid=u;
  else delete from playground_private.connect_messages where id=(p_data->>'message')::uuid and thread=tid and sender=u returning id into mid;if not found then raise exception 'Message unavailable';end if;
   insert into playground_private.connect_message_tombstones(id,sender) values(mid,u) on conflict(id) do nothing;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into contacts from (
 select c1.id,c1.state,c1.requester=u as outgoing,'Member '||left(c1.id::text,6) as name,exists(select 1 from playground_private.connect_directory o join auth.sessions sess on sess.id=o.session_id and sess.user_id=o.uid where o.uid=case when c1.a=u then c1.b else c1.a end and c1.state='accepted' and o.show_online and o.last_seen>t-interval '30 seconds' and (sess.not_after is null or sess.not_after>t)) as online
 from playground_private.connect_contacts c1 where u in(c1.a,c1.b) and not playground_private.social_blocked(c1.a,c1.b) order by c1.id limit 100) q;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into threads from (
 select f.id,f.kind,f.title,f.scheduled_at as "scheduledAt",m.state,f.owner=u as owner,(select count(*) from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message where r.recipient=u and x.thread=f.id and x.sender<>u and x.created_at>m.last_read and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender)) as unread
 from playground_private.connect_members m join playground_private.connect_threads f on f.id=m.thread where m.uid=u and not (f.kind='direct' and exists(select 1 from playground_private.connect_members o where o.thread=f.id and playground_private.social_blocked(u,o.uid))) order by f.id limit 120) q;
 messages:='[]'::jsonb;
 if tid is not null and exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') and not exists(select 1 from playground_private.connect_threads f join playground_private.connect_members o on o.thread=f.id where f.id=tid and f.kind='direct' and playground_private.social_blocked(u,o.uid)) then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.at),'[]'::jsonb) into messages from (
   select x.id,x.sender=u as mine,case when x.sender=u then 'You' else 'Member '||left(md5(tid::text||x.sender::text),6) end as name,x.body as text,extract(epoch from x.created_at)*1000 as at
   from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message join playground_private.connect_members m on m.thread=x.thread and m.uid=u
   where r.recipient=u and x.thread=tid and x.created_at>=m.joined_at and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender) order by x.created_at desc,x.id limit 100) q;
 end if;
 return jsonb_build_object('code',d.code,'contacts',contacts,'threads',threads,'thread',tid,'messages',messages,'preferences',jsonb_build_object('allowRequests',d.allow_requests,'showOnline',d.show_online,'notifyInApp',d.notify_in_app),'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',b.block_id,'name','Blocked member '||left(b.block_id::text,6))) from playground_private.social_blocks b where b.owner=u),'[]'::jsonb));
end $$;
revoke all on function playground_private.connect_action(text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.connect_action(text,jsonb) to authenticated;

-- Operator-only retention task; schedule only after approved staging/retention review.
create function playground_private.purge_social_history() returns void language sql security invoker set search_path='' as $$
 delete from playground_private.connect_messages where created_at<clock_timestamp()-interval '30 days';
 delete from playground_private.connect_message_tombstones where deleted_at<clock_timestamp()-interval '30 days';
 delete from playground_private.social_room_messages where created_at<clock_timestamp()-interval '10 minutes';
$$;
revoke all on function playground_private.purge_social_history() from public,anon,authenticated;
grant execute on function playground_private.purge_social_history() to service_role;

-- Shared world editing uses canonical world_drafts, never a duplicate world store.
alter table public.world_drafts add column revision integer not null default 1 check(revision>0);
create table playground_private.world_collaborators(
 world uuid not null references public.world_drafts(id) on delete cascade,
 uid uuid not null references auth.users(id) on delete cascade,
 contact uuid not null references playground_private.connect_contacts(id) on delete cascade,
 state text not null check(state in ('pending','active')),
 primary key(world,uid)
);
create table playground_private.world_versions(
 world uuid not null references public.world_drafts(id) on delete cascade,
 revision integer not null, layout jsonb not null check(playground_private.valid_world_layout(layout)),
 saved_at timestamptz not null default clock_timestamp(),primary key(world,revision)
);
alter table playground_private.world_collaborators enable row level security;
alter table playground_private.world_versions enable row level security;
revoke all on playground_private.world_collaborators,playground_private.world_versions from public,anon,authenticated;
grant all on playground_private.world_collaborators,playground_private.world_versions to service_role;
-- Once shared, the owner must also use compare-and-swap; legacy direct owner saves fail closed.
create function playground_private.world_is_versioned(p_world uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from playground_private.world_versions where world=p_world)
$$;
revoke all on function playground_private.world_is_versioned(uuid) from public,anon,authenticated;
grant execute on function playground_private.world_is_versioned(uuid) to authenticated;
drop policy own_world_update on public.world_drafts;
create policy own_world_update on public.world_drafts for update to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid()) and not playground_private.world_is_versioned(id)) with check ((select playground_private.active_session()) and owner_id=(select auth.uid()) and not playground_private.world_is_versioned(id));
create function playground_private.world_revision_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if current_user='authenticated' and playground_private.world_is_versioned(old.id) then raise exception 'Use shared world versioned save';end if;
 new.revision:=old.revision+case when new.layout is distinct from old.layout then 1 else 0 end;
 return new;
end $$;
revoke all on function playground_private.world_revision_guard() from public,anon,authenticated;
create trigger world_revision_guard before update on public.world_drafts for each row execute function playground_private.world_revision_guard();
create function playground_private.record_world_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.revision<>old.revision and playground_private.world_is_versioned(new.id) then
  insert into playground_private.world_versions(world,revision,layout) values(new.id,new.revision,new.layout);
  delete from playground_private.world_versions where world=new.id and revision<=new.revision-50;
 end if;return new;
end $$;
revoke all on function playground_private.record_world_revision() from public,anon,authenticated;
create trigger record_world_revision after update on public.world_drafts for each row execute function playground_private.record_world_revision();
create function playground_private.shared_world_action(p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); wid uuid; w public.world_drafts%rowtype; c playground_private.connect_contacts%rowtype; other uuid; own boolean; member boolean; expected integer; requested integer;
begin
 if u is null or not coalesce(playground_private.active_session(),false) or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in required';end if;
 if p_action is null or p_action not in ('list','invite','accept','revoke','leave','open','save','history') or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>70000 then raise exception 'Invalid shared world request';end if;
 if p_action='list' then return coalesce((select jsonb_agg(to_jsonb(q)) from (
  select d.id,d.layout->>'name' as name,d.revision,d.owner_id=u as owner,case when d.owner_id=u then 'active' else m.state end as state
  from public.world_drafts d left join playground_private.world_collaborators m on m.world=d.id and m.uid=u
  where d.owner_id=u or (m.uid=u and not playground_private.social_blocked(u,d.owner_id))
  order by d.updated_at desc limit 100) q),'[]'::jsonb);end if;
 wid:=(p_data->>'world')::uuid;
 -- Lock the canonical row for invitation, revocation and compare-and-swap edits.
 select * into w from public.world_drafts where id=wid for update;
 if not found or not coalesce(playground_private.active_session(),false) then raise exception 'World unavailable';end if;
 own:=w.owner_id=u;
 member:=exists(select 1 from playground_private.world_collaborators m where m.world=wid and m.uid=u and m.state='active') and not playground_private.social_blocked(u,w.owner_id);
 if p_action in ('invite','revoke') then
  if not own then raise exception 'World unavailable';end if;
  select * into c from playground_private.connect_contacts where id=(p_data->>'contact')::uuid and u in(a,b) and state='accepted';
  if not found then raise exception 'Contact unavailable';end if;
  other:=case when c.a=u then c.b else c.a end;
  if p_action='revoke' then delete from playground_private.world_collaborators where world=wid and uid=other;
  else
   if playground_private.social_blocked(u,other) or (select count(*) from playground_private.world_collaborators where world=wid)>=20 then raise exception 'Invitation unavailable';end if;
   insert into playground_private.world_versions(world,revision,layout) values(wid,w.revision,w.layout) on conflict do nothing;
   insert into playground_private.world_collaborators(world,uid,contact,state) values(wid,other,c.id,'pending') on conflict do nothing;
  end if;return jsonb_build_object('ok',true);
 elsif p_action='accept' then
  if playground_private.social_blocked(u,w.owner_id) then raise exception 'Invitation unavailable';end if;
  update playground_private.world_collaborators set state='active' where world=wid and uid=u and state='pending';if not found then raise exception 'Invitation unavailable';end if;
  return jsonb_build_object('ok',true);
 elsif p_action='leave' then
  delete from playground_private.world_collaborators where world=wid and uid=u;if not found then raise exception 'Invitation unavailable';end if;return jsonb_build_object('ok',true);
 end if;
 if not own and not member then raise exception 'World unavailable';end if;
 if p_action='save' then
  if jsonb_typeof(p_data->'revision') is distinct from 'number' or not playground_private.valid_world_layout(p_data->'layout') then raise exception 'Invalid layout or revision';end if;
  expected:=(p_data->>'revision')::integer;if expected<>w.revision then return jsonb_build_object('conflict',true,'revision',w.revision);end if;
  if not playground_private.world_is_versioned(wid) then insert into playground_private.world_versions(world,revision,layout) values(wid,w.revision,w.layout);end if;
  update public.world_drafts set layout=p_data->'layout' where id=wid returning * into w;
 elsif p_action='history' then
  -- History predating an editor's invitation is owner-only, to avoid revealing private earlier layouts.
  if not own then raise exception 'Owner history only';end if;
  if p_data ? 'revision' then requested:=(p_data->>'revision')::integer;return (select jsonb_build_object('revision',v.revision,'layout',v.layout) from playground_private.world_versions v where v.world=wid and v.revision=requested);end if;
  return coalesce((select jsonb_agg(jsonb_build_object('revision',v.revision,'savedAt',v.saved_at) order by v.revision desc) from playground_private.world_versions v where v.world=wid),'[]'::jsonb);
 end if;
 return jsonb_build_object('id',w.id,'layout',w.layout,'revision',w.revision,'owner',own,'members',case when own then coalesce((select jsonb_agg(jsonb_build_object('contact',m.contact,'state',m.state)) from playground_private.world_collaborators m where m.world=wid),'[]'::jsonb) else '[]'::jsonb end);
end $$;
revoke all on function playground_private.shared_world_action(text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.shared_world_action(text,jsonb) to authenticated;
create function public.playground_shared_world_action(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select playground_private.shared_world_action(p_action,p_data)
$$;
revoke all on function public.playground_shared_world_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.playground_shared_world_action(text,jsonb) to authenticated;

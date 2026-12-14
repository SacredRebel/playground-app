-- REVIEW ONLY: V17 Connect V2 forward proposal. Never apply to hosted or install automatically.
-- Base 20261206174905_integrator_social.sql, B-11 forward 20261206174906.
-- Recovers archived Connect V2 behavior while retaining baseline typed messages,
-- advisory message-ID locking, tombstones and deterministic order. No new tables.
-- Existing rows retained; new visibility defaults false. No change to world/voice RPC.
-- Requires independent fresh/upgrade, cross-service block, concurrency, retention
-- and account-lifecycle acceptance; not approved for deployment.
begin;
do $$
begin
 if position('hashtextextended(request_id::text,952)' in pg_get_functiondef('playground_private.connect_action(text,jsonb)'::regprocedure))=0 or exists(select 1 from information_schema.columns where table_schema='playground_private' and table_name='connect_directory' and column_name='show_online') then
  raise exception 'Expected reviewed Connect baseline; reconcile installed history';
 end if;
end $$;
alter table playground_private.connect_directory
 add column allow_requests boolean not null default true,
 add column show_online boolean not null default false,
 add column notify_in_app boolean not null default true,
 add column last_seen timestamptz,
 add column session_id uuid;
alter table playground_private.social_blocks add column block_id uuid not null unique default gen_random_uuid();
alter table playground_private.connect_threads
 add column scheduled_at timestamptz,
 drop constraint connect_threads_kind_check,
 add constraint connect_threads_kind_check check(kind in ('direct','group','channel'));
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
  if not coalesce(playground_private.active_session(),false) or playground_private.social_blocked(u,other) or not exists(select 1 from playground_private.connect_directory where uid=other and code=(p_data->>'code')::uuid and allow_requests) then raise exception 'Contact unavailable';end if;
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
  if jsonb_typeof(p_data->'title') is distinct from 'string' then raise exception 'Invalid group';end if;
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
  if not coalesce(playground_private.active_session(),false) then raise exception 'Sign in required';end if;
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
  elsif p_action='report_message' then
   if jsonb_typeof(p_data->'reason') is distinct from 'string' or jsonb_typeof(p_data->'message') is distinct from 'string' then raise exception 'Report unavailable';end if;
   body:=btrim(p_data->>'reason');select x.sender into target from playground_private.connect_messages x join playground_private.connect_receipts r on r.message=x.id and r.recipient=u where x.id=(p_data->>'message')::uuid and x.thread=tid and x.sender<>u and x.created_at>t-interval '30 days' and x.created_at >= (select joined_at from playground_private.connect_members where thread=tid and uid=u) and not playground_private.social_blocked(u,x.sender);
   if target is null or body is null or char_length(body) not between 1 and 280 or exists(select 1 from playground_private.social_reports where reporter=u and created_at>t-interval '1 minute') then raise exception 'Report unavailable';end if;
   insert into playground_private.social_reports(reporter,target,room,reason) values(u,target,'connect',body);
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
 select c1.id,c1.state,c1.requester=u as outgoing,'Member '||left(c1.id::text,6) as name,exists(select 1 from playground_private.connect_directory o join auth.sessions sess on sess.id=o.session_id and sess.user_id=o.uid where o.uid=case when c1.a=u then c1.b else c1.a end and c1.state='accepted' and o.show_online and o.last_seen>t-interval '30 seconds' and (sess.not_after is null or sess.not_after>t)) as online
 from playground_private.connect_contacts c1 where u in(c1.a,c1.b) and not playground_private.social_blocked(c1.a,c1.b) order by c1.id limit 100) q;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into threads from (
 select f.id,f.kind,f.title,f.scheduled_at as "scheduledAt",m.state,f.owner=u as owner,(select count(*) from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message where r.recipient=u and x.thread=f.id and x.sender<>u and x.created_at>m.last_read and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender)) as unread
 from playground_private.connect_members m join playground_private.connect_threads f on f.id=m.thread where m.uid=u and not (f.kind='direct' and exists(select 1 from playground_private.connect_members o where o.thread=f.id and playground_private.social_blocked(u,o.uid))) order by f.id limit 120) q;
 messages:='[]'::jsonb;
 if tid is not null and exists(select 1 from playground_private.connect_members where thread=tid and uid=u and state='active') and not exists(select 1 from playground_private.connect_threads f join playground_private.connect_members o on o.thread=f.id where f.id=tid and f.kind='direct' and playground_private.social_blocked(u,o.uid)) then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.at,q.id),'[]'::jsonb) into messages from (
   select x.id,x.sender=u as mine,case when x.sender=u then 'You' else 'Member '||left(md5(tid::text||x.sender::text),6) end as name,x.body as text,extract(epoch from x.created_at)*1000 as at
   from playground_private.connect_receipts r join playground_private.connect_messages x on x.id=r.message join playground_private.connect_members m on m.thread=x.thread and m.uid=u
   where r.recipient=u and x.thread=tid and x.created_at>=m.joined_at and x.created_at>t-interval '30 days' and not playground_private.social_blocked(u,x.sender) order by x.created_at desc,x.id limit 100) q;
 end if;
 return jsonb_build_object('code',d.code,'contacts',contacts,'threads',threads,'thread',tid,'messages',messages,'preferences',jsonb_build_object('allowRequests',d.allow_requests,'showOnline',d.show_online,'notifyInApp',d.notify_in_app),'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',b.block_id,'name','Blocked member '||left(b.block_id::text,6))) from playground_private.social_blocks b where b.owner=u),'[]'::jsonb));
end $$;
commit;

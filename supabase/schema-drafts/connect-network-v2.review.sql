-- REVIEW ONLY: standalone fresh-schema reference from PR65. Do not run over live objects. The forward delta and realtime dependencies remain in archive/realtime-xr until reviewed.
-- Candidate only. Requires social-world.sql and existing active_session() helper.
create table playground_private.connect_directory (
 uid uuid primary key references auth.users(id) on delete cascade,
 code uuid not null unique default gen_random_uuid(), last_write timestamptz,
 allow_requests boolean not null default true, show_online boolean not null default false, notify_in_app boolean not null default true, last_seen timestamptz, session_id uuid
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
 kind text not null check(kind in ('direct','group','channel')), title text not null check(char_length(title) between 1 and 60),
 scheduled_at timestamptz,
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
-- Deleted message IDs stay reserved so an ambiguous retry cannot resurrect a message the sender deleted.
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
create function public.playground_connect_action(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select playground_private.connect_action(p_action,p_data)
$$;
revoke all on function public.playground_connect_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.playground_connect_action(text,jsonb) to authenticated;
-- Before hosted launch: enforce abuse quotas across accounts, operator moderation, scheduled 30-day message purge,
-- account deletion semantics, group owner closure, notification consent. No end-to-end encryption claim.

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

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

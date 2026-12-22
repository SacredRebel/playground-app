-- L63-01: account-owned Lemuria game saves. Practice state only: nothing here awards XP, badges, tokens or
-- verified contribution, and no other table reads it. Real missions stay in mission_instances / verified_contributions.
begin;
create function playground_private.valid_id_list_v1(j jsonb,p_max integer) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case when j is null or jsonb_typeof(j)<>'array' then false when jsonb_array_length(j)>p_max then false else
  not exists(select 1 from jsonb_array_elements(j) e where jsonb_typeof(e)<>'string' or e#>>'{}' !~ '^[a-z0-9][a-z0-9-]{0,63}$')
  and (select count(distinct e)=count(*) from jsonb_array_elements(j) e) end
$$;
create function playground_private.valid_int_v1(j jsonb,lo integer,hi integer) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case when j is null or jsonb_typeof(j)<>'number' then false else (j#>>'{}')::numeric between lo and hi and (j#>>'{}')::numeric=trunc((j#>>'{}')::numeric) end
$$;
create function playground_private.valid_range_v1(j jsonb,lo numeric,hi numeric) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case when j is null or jsonb_typeof(j)<>'number' then false else (j#>>'{}')::numeric between lo and hi end
$$;
create function playground_private.valid_keys_v1(j jsonb,p_keys text[]) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case when j is null or jsonb_typeof(j)<>'object' then false else j ?& p_keys and (j-p_keys)='{}'::jsonb end
$$;
-- Exact shape, no extra keys, bounded size. Ids of worlds, activities and places are patterns, so new content needs no migration.
create function playground_private.valid_game_save_v1(d jsonb) returns boolean
language plpgsql immutable security invoker set search_path='' as $$
declare p jsonb; r record; k text;
begin
 if d is null or octet_length(d::text)>32768 or not playground_private.valid_keys_v1(d,array['version','destination','world','position','orientation','progress']) then return false; end if;
 if d->'version'<>'1'::jsonb or jsonb_typeof(d->'destination')<>'string'
  or d->>'destination' not in ('sanctuary','village','residences','black-mountain','future-earth','seven-worlds') then return false; end if;
 if d->'world'<>'null'::jsonb and (jsonb_typeof(d->'world')<>'string' or d->>'world' !~ '^[a-z0-9][a-z0-9-]{0,63}$') then return false; end if;
 -- Both null means "at the destination's own arrival point".
 if (d->'position'='null'::jsonb)<>(d->'orientation'='null'::jsonb) then return false; end if;
 if d->'position'<>'null'::jsonb then
  if not playground_private.valid_keys_v1(d->'position',array['x','y','z']) or not playground_private.valid_keys_v1(d->'orientation',array['heading','pitch']) then return false; end if;
  if not (playground_private.valid_range_v1(d#>'{position,x}',-10000,10000) and playground_private.valid_range_v1(d#>'{position,y}',-1000,10000)
   and playground_private.valid_range_v1(d#>'{position,z}',-10000,10000) and playground_private.valid_range_v1(d#>'{orientation,heading}',0,360)
   and playground_private.valid_range_v1(d#>'{orientation,pitch}',-90,90)) then return false; end if;
 end if;
 p:=d->'progress';
 if not playground_private.valid_keys_v1(p,array['journey','garden','activities','places','stewardship']) then return false; end if;
 if not playground_private.valid_keys_v1(p->'journey',array['moved','camera','interacted','social','contribution','blackMountain','residence','village','gates','districts','worlds']) then return false; end if;
 foreach k in array array['moved','camera','interacted','social','contribution','blackMountain','residence','village'] loop
  if jsonb_typeof(p->'journey'->k)<>'boolean' then return false; end if;
 end loop;
 foreach k in array array['gates','districts','worlds'] loop
  if not playground_private.valid_id_list_v1(p->'journey'->k,32) then return false; end if;
 end loop;
 if not playground_private.valid_keys_v1(p->'garden',array['north','middle','south']) then return false; end if;
 foreach k in array array['north','middle','south'] loop
  if not playground_private.valid_int_v1(p->'garden'->k,0,2) then return false; end if;
 end loop;
 if not playground_private.valid_int_v1(p->'stewardship',0,100) then return false; end if;
 if jsonb_typeof(p->'activities')<>'object' or jsonb_typeof(p->'places')<>'object' then return false; end if;
 if (select count(*) from jsonb_object_keys(p->'activities'))>64 or (select count(*) from jsonb_object_keys(p->'places'))>64 then return false; end if;
 for r in select key,value from jsonb_each(p->'activities') loop
  if r.key !~ '^[a-z0-9][a-z0-9-]{0,63}$' or not playground_private.valid_keys_v1(r.value,array['round','attempts'])
   or not playground_private.valid_int_v1(r.value->'round',0,50) or not playground_private.valid_int_v1(r.value->'attempts',0,1000000) then return false; end if;
  if (r.value->>'attempts')::numeric<(r.value->>'round')::numeric then return false; end if;
 end loop;
 for r in select key,value from jsonb_each(p->'places') loop
  if r.key !~ '^[a-z0-9][a-z0-9-]{0,63}$' or not playground_private.valid_keys_v1(r.value,array['entered','rooms'])
   or jsonb_typeof(r.value->'entered')<>'boolean' or jsonb_typeof(r.value->'rooms')<>'array' then return false; end if;
  if jsonb_array_length(r.value->'rooms')>32 or exists(select 1 from jsonb_array_elements(r.value->'rooms') e where jsonb_typeof(e)<>'string'
   or char_length(e#>>'{}') not between 1 and 64 or e#>>'{}' !~ '[^[:space:]]' or e#>>'{}' ~ '[[:cntrl:]<>]')
   or (select count(distinct e)<>count(*) from jsonb_array_elements(r.value->'rooms') e) then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function playground_private.valid_id_list_v1(jsonb,integer),playground_private.valid_int_v1(jsonb,integer,integer),playground_private.valid_range_v1(jsonb,numeric,numeric),playground_private.valid_keys_v1(jsonb,text[]),playground_private.valid_game_save_v1(jsonb) from public,anon,authenticated;
grant execute on function playground_private.valid_id_list_v1(jsonb,integer),playground_private.valid_int_v1(jsonb,integer,integer),playground_private.valid_range_v1(jsonb,numeric,numeric),playground_private.valid_keys_v1(jsonb,text[]),playground_private.valid_game_save_v1(jsonb) to service_role;

-- One current save per slot. A cleared slot keeps its row and revision, so a device that slept through the
-- clear can never match a reused revision number.
create table public.lemuria_game_saves_v1(
 owner_id uuid not null references auth.users(id) on delete cascade,
 slot text not null check(slot in ('auto','manual-1','manual-2','manual-3')),
 revision integer not null check(revision>=0),
 save jsonb check(save is null or playground_private.valid_game_save_v1(save)),
 write_id uuid not null,
 device_id uuid not null,
 saved_at timestamptz not null default clock_timestamp(),
 primary key(owner_id,slot)
);
create table public.lemuria_game_save_history_v1(
 owner_id uuid not null,slot text not null,revision integer not null,save jsonb not null,
 write_id uuid not null,device_id uuid not null,saved_at timestamptz not null,
 primary key(owner_id,slot,revision),
 foreign key(owner_id,slot) references public.lemuria_game_saves_v1(owner_id,slot) on delete cascade
);
create table playground_private.lemuria_save_rate_v1(
 owner_id uuid primary key references auth.users(id) on delete cascade,window_start timestamptz not null,writes integer not null
);
do $$ declare t text; begin
 foreach t in array array['public.lemuria_game_saves_v1','public.lemuria_game_save_history_v1','playground_private.lemuria_save_rate_v1'] loop
  execute format('alter table %s enable row level security',t);
  execute format('revoke all on %s from public,anon,authenticated',t);
  execute format('grant all on %s to service_role',t);
 end loop;
end $$;
grant select on public.lemuria_game_saves_v1,public.lemuria_game_save_history_v1 to authenticated;
create policy own_game_save on public.lemuria_game_saves_v1 for select to authenticated
 using(owner_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_game_save_history on public.lemuria_game_save_history_v1 for select to authenticated
 using(owner_id=(select auth.uid()) and (select playground_private.active_session()));

create function playground_private.game_save_json_v1(s public.lemuria_game_saves_v1) returns jsonb
language sql immutable security invoker set search_path='' as $$
 select case when s.owner_id is null then null else jsonb_build_object('slot',s.slot,'revision',s.revision,'save',s.save,'deviceId',s.device_id,'savedAt',s.saved_at) end
$$;
revoke all on function playground_private.game_save_json_v1(public.lemuria_game_saves_v1) from public,anon,authenticated;

-- The only writer. p_owner is the account the client believes it is saving for: if the browser switched
-- accounts in between, the write is refused instead of landing in the other account.
-- p_expected: -1 for an empty slot, otherwise the revision last read. A mismatch returns the current save, writes nothing.
-- p_write: one id per intended write, reused on retry, so an interrupted answer never saves twice.
create function playground_private.put_game_v1(p_owner uuid,p_slot text,p_write uuid,p_expected integer,p_save jsonb,p_device uuid,p_clear boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); h public.lemuria_game_saves_v1%rowtype; w playground_private.lemuria_save_rate_v1%rowtype; t timestamptz;
begin
 if u is null or not playground_private.active_session() then raise exception 'Active account required' using errcode='42501'; end if;
 if p_owner is distinct from u then raise exception 'Save belongs to another account' using errcode='42501'; end if;
 if p_slot is null or p_slot not in ('auto','manual-1','manual-2','manual-3') or p_write is null or p_device is null or p_expected is null or p_expected< -1
  or (not p_clear and not playground_private.valid_game_save_v1(p_save)) then raise exception 'Invalid game save' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,1063)); t:=clock_timestamp();
 if not playground_private.active_session() then raise exception 'Active account required' using errcode='42501'; end if;
 select * into h from public.lemuria_game_saves_v1 where owner_id=u and slot=p_slot for update;
 if found and h.write_id=p_write then
  if h.save is distinct from (case when p_clear then null else p_save end) then raise exception 'Write already used' using errcode='22023'; end if;
  return jsonb_build_object('status','saved','replayed',true,'current',playground_private.game_save_json_v1(h));
 end if;
 if coalesce(h.revision,-1)<>p_expected then
  return jsonb_build_object('status','conflict','replayed',exists(select 1 from public.lemuria_game_save_history_v1 x where x.owner_id=u and x.slot=p_slot and x.write_id=p_write),'current',playground_private.game_save_json_v1(h));
 end if;
 if h.owner_id is null and p_clear then return jsonb_build_object('status','saved','replayed',false,'current',null); end if;
 insert into playground_private.lemuria_save_rate_v1 values(u,t,1) on conflict(owner_id) do update
  set window_start=case when lemuria_save_rate_v1.window_start<=t-interval '1 minute' then t else lemuria_save_rate_v1.window_start end,
      writes=case when lemuria_save_rate_v1.window_start<=t-interval '1 minute' then 1 else lemuria_save_rate_v1.writes+1 end
  returning * into w;
 if w.writes>30 then raise exception 'Too many saves; wait a moment' using errcode='PT429'; end if;
 -- Recovery points: every replaced manual save; autosaves at most every five minutes, plus each change of device.
 if h.save is not null and not p_clear and (p_slot<>'auto' or h.device_id<>p_device or not exists(
  select 1 from public.lemuria_game_save_history_v1 x where x.owner_id=u and x.slot=p_slot and x.saved_at>h.saved_at-interval '5 minutes')) then
  insert into public.lemuria_game_save_history_v1 values(h.owner_id,h.slot,h.revision,h.save,h.write_id,h.device_id,h.saved_at);
  delete from public.lemuria_game_save_history_v1 x where x.owner_id=u and x.slot=p_slot and x.revision not in
   (select y.revision from public.lemuria_game_save_history_v1 y where y.owner_id=u and y.slot=p_slot order by y.revision desc limit 10);
 end if;
 if p_clear then delete from public.lemuria_game_save_history_v1 x where x.owner_id=u and x.slot=p_slot; end if;
 insert into public.lemuria_game_saves_v1 values(u,p_slot,0,p_save,p_write,p_device,t)
  on conflict(owner_id,slot) do update set revision=lemuria_game_saves_v1.revision+1,save=case when p_clear then null else excluded.save end,write_id=excluded.write_id,device_id=excluded.device_id,saved_at=excluded.saved_at
  returning * into h;
 return jsonb_build_object('status','saved','replayed',false,'current',playground_private.game_save_json_v1(h));
end $$;
create function playground_private.restore_game_v1(p_owner uuid,p_slot text,p_revision integer,p_write uuid,p_expected integer,p_device uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s jsonb;
begin
 if auth.uid() is null or not playground_private.active_session() then raise exception 'Active account required' using errcode='42501'; end if;
 select x.save into s from public.lemuria_game_save_history_v1 x where x.owner_id=auth.uid() and x.slot=p_slot and x.revision=p_revision;
 -- A retry after success may find its source already pruned; the current save then answers for it.
 if not found then select h.save into s from public.lemuria_game_saves_v1 h where h.owner_id=auth.uid() and h.slot=p_slot and h.write_id=p_write; end if;
 if s is null then raise exception 'Recovery point unavailable' using errcode='22023'; end if;
 return playground_private.put_game_v1(p_owner,p_slot,p_write,p_expected,s,p_device,false);
end $$;
revoke all on function playground_private.put_game_v1(uuid,text,uuid,integer,jsonb,uuid,boolean),playground_private.restore_game_v1(uuid,text,integer,uuid,integer,uuid) from public,anon,authenticated;
grant execute on function playground_private.put_game_v1(uuid,text,uuid,integer,jsonb,uuid,boolean),playground_private.restore_game_v1(uuid,text,integer,uuid,integer,uuid) to authenticated;

-- L09 read contract: which rooms this account was granted, and whether another of its sessions is in one.
-- Grants nothing and reveals nobody else. Movement, chat and presence stay in playground_world_action.
create function playground_private.lemuria_rooms_v1() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not playground_private.active_session() then raise exception 'Active account required' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('room',a.room,'alias',a.alias,'activeElsewhere',exists(
   select 1 from playground_private.social_room_members r join auth.sessions s on s.id=r.session_id and s.user_id=r.uid
   where r.room=a.room and r.uid=a.user_id and r.enabled and r.seen>clock_timestamp()-interval '15 seconds'
    and (s.not_after is null or s.not_after>clock_timestamp()) and s.id::text is distinct from auth.jwt()->>'session_id')) order by a.room)
  from playground_private.world_room_members a where a.user_id=auth.uid() and a.active
   and not exists(select 1 from playground_private.social_room_members r where r.room=a.room and r.uid=a.user_id and not r.enabled)),'[]'::jsonb);
end $$;
revoke all on function playground_private.lemuria_rooms_v1() from public,anon,authenticated;
grant execute on function playground_private.lemuria_rooms_v1() to authenticated;

create function public.lemuria_save_game_v1(p_owner uuid,p_slot text,p_write uuid,p_expected integer,p_save jsonb,p_device uuid) returns jsonb
 language sql security invoker set search_path='' as $$select playground_private.put_game_v1(p_owner,p_slot,p_write,p_expected,p_save,p_device,false)$$;
create function public.lemuria_clear_game_v1(p_owner uuid,p_slot text,p_write uuid,p_expected integer,p_device uuid) returns jsonb
 language sql security invoker set search_path='' as $$select playground_private.put_game_v1(p_owner,p_slot,p_write,p_expected,null,p_device,true)$$;
create function public.lemuria_restore_game_v1(p_owner uuid,p_slot text,p_revision integer,p_write uuid,p_expected integer,p_device uuid) returns jsonb
 language sql security invoker set search_path='' as $$select playground_private.restore_game_v1(p_owner,p_slot,p_revision,p_write,p_expected,p_device)$$;
create function public.lemuria_rooms_v1() returns jsonb
 language sql stable security invoker set search_path='' as $$select playground_private.lemuria_rooms_v1()$$;
-- Everything a game needs after sign-in, in one owner-only answer. Reads through the caller's own RLS.
-- plpgsql on purpose: it reuses functions from other migrations that a staged upgrade installs later.
create function public.lemuria_resume_v1() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 if not playground_private.active_session() then raise exception 'Active account required' using errcode='42501'; end if;
 return jsonb_build_object('v',1,'accountId',auth.uid(),
  'displayName',coalesce((select nullif(btrim(p.display_name),'') from public.profiles p where p.id=auth.uid()),''),
  'member',exists(select 1 from public.community_memberships m where m.user_id=auth.uid() and m.node_id='lemuria'),
  'character',public.my_portable_character_card_v1(),
  'saves',coalesce((select jsonb_agg(jsonb_build_object('slot',s.slot,'revision',s.revision,'save',s.save,'deviceId',s.device_id,'savedAt',s.saved_at) order by s.slot) from public.lemuria_game_saves_v1 s where s.owner_id=auth.uid()),'[]'::jsonb),
  'missions',jsonb_build_object('accepted',(select count(*) from public.mission_instances i where i.participant=auth.uid()),'verified',(select count(*) from public.verified_contributions v where v.participant=auth.uid())),
  'rooms',playground_private.lemuria_rooms_v1());
end $$;
revoke all on function public.lemuria_save_game_v1(uuid,text,uuid,integer,jsonb,uuid),public.lemuria_clear_game_v1(uuid,text,uuid,integer,uuid),public.lemuria_restore_game_v1(uuid,text,integer,uuid,integer,uuid),public.lemuria_rooms_v1(),public.lemuria_resume_v1() from public,anon,authenticated;
grant execute on function public.lemuria_save_game_v1(uuid,text,uuid,integer,jsonb,uuid),public.lemuria_clear_game_v1(uuid,text,uuid,integer,uuid),public.lemuria_restore_game_v1(uuid,text,integer,uuid,integer,uuid),public.lemuria_rooms_v1(),public.lemuria_resume_v1() to authenticated;
notify pgrst, 'reload schema';
commit;

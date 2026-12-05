-- B-07: account-owned interface preferences only. No identity, location, keys, voice or finance data.
create function playground_private.valid_interface_themes_v1(active_id text, custom_themes jsonb)
returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare
 t jsonb; k text; ids text[] := array['night-gold','dawn','forest','ocean','desert-sun','cosmic-violet','earth-clay','high-contrast'];
begin
 if active_id is null or custom_themes is null or jsonb_typeof(custom_themes) <> 'array' then return false; end if;
 if jsonb_array_length(custom_themes)>20 or octet_length(custom_themes::text)>32768 then return false; end if;
 for t in select value from jsonb_array_elements(custom_themes) loop
  if jsonb_typeof(t)<>'object' then return false; end if;
  if not (t ?& array['id','name','background','glow','card','accent','text','radius','cardStyle','font','icons','motion','globe']) or (select count(*) from jsonb_object_keys(t))<>13 then return false; end if;
  for k in select jsonb_object_keys(t) loop
   if jsonb_typeof(t->k)<>'string' then return false; end if;
  end loop;
  if t->>'id' !~ '^[a-z0-9-]{1,48}$' or (t->>'id')=any(ids) or char_length(t->>'name') not between 1 and 40 or btrim(t->>'name')='' then return false; end if;
  foreach k in array array['background','glow','card','accent','text'] loop
   if t->>k !~ '^#[0-9a-fA-F]{6}$' then return false; end if;
  end loop;
  if t->>'radius' not in ('soft','round') or t->>'cardStyle' not in ('glass','solid','soft')
   or t->>'font' not in ('serif','sans','rounded') or t->>'icons' not in ('emoji','line')
   or t->>'motion' not in ('full','gentle','still') or t->>'globe' not in ('night','day','minimal') then return false; end if;
  ids := array_append(ids,t->>'id');
 end loop;
 return active_id=any(ids);
end $$;
revoke all on function playground_private.valid_interface_themes_v1(text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.valid_interface_themes_v1(text,jsonb) to authenticated,service_role;

create table public.interface_preferences_v1 (
 user_id uuid primary key references auth.users(id) on delete cascade,
 active_theme_id text not null default 'night-gold',
 custom_themes jsonb not null default '[]',
 color_mode text not null default 'system' check(color_mode in ('system','light','dark')),
 reduced_motion boolean not null default false,
 high_contrast boolean not null default false,
 globe_rotation_speed numeric not null default 1 check(globe_rotation_speed between 0 and 3),
 node_size integer not null default 5 check(node_size between 1 and 10),
 show_connections boolean not null default true,
 auto_rotate boolean not null default true,
 check(playground_private.valid_interface_themes_v1(active_theme_id,custom_themes))
);
alter table public.interface_preferences_v1 enable row level security;
revoke all on public.interface_preferences_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.interface_preferences_v1 to authenticated;
grant all on public.interface_preferences_v1 to service_role;
create policy own_read on public.interface_preferences_v1 for select to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_insert on public.interface_preferences_v1 for insert to authenticated with check (user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_update on public.interface_preferences_v1 for update to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session())) with check (user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_delete on public.interface_preferences_v1 for delete to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session()));

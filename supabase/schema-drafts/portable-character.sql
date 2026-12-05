-- B-09 PRE-REVIEW DRAFT: not a migration; do not apply until B-08 acceptance.
-- Reuse higher_selves and its existing owner + active_session RLS, grants and cascade.
-- Depends on B-08 pinned candidate 20261205213820_community_ledger.sql; reconcile to accepted main.
-- No catalog IDs are seeded. Only currently approved, owned, v1-compatible references travel.
begin;
create function playground_private.valid_stock_preset_v1(body text, preset jsonb)
returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare k text;
begin
 if preset is null then return true; end if;
 if body is null or jsonb_typeof(preset) <> 'object' or octet_length(preset::text)>1024 then return false; end if;
 if not (preset ?& array['version','stockId','height','width','smile','brow']) or (select count(*) from jsonb_object_keys(preset))<>6 then return false; end if;
 if preset->'version' <> '1'::jsonb or jsonb_typeof(preset->'stockId') <> 'string' or preset->>'stockId' <> body then return false; end if;
 foreach k in array array['height','width','smile','brow'] loop
  if jsonb_typeof(preset->k)<>'number' then return false; end if;
 end loop;
 return (preset->>'height')::numeric between 1.5 and 2
    and (preset->>'width')::numeric between .85 and 1.15
    and (preset->>'smile')::numeric between 0 and .45
    and (preset->>'brow')::numeric between 0 and .35;
end $$;
revoke all on function playground_private.valid_stock_preset_v1(text,jsonb) from public,anon,authenticated;
grant execute on function playground_private.valid_stock_preset_v1(text,jsonb) to authenticated,service_role;
alter table public.higher_selves
 add column character_id uuid not null default gen_random_uuid() unique,
 add column character_schema_version integer not null default 1 check(character_schema_version=1),
 add column stock_body text check(stock_body in ('aarav','ananya')),
 add column stock_preset jsonb,
 add column equipped_outfit_id text,
 add column equipped_item_ids text[] not null default array[]::text[],
 add column eye_color text check(eye_color in ('#493525','#426b70','#56724d','#9a773e','#53585e')),
 add constraint higher_self_preset_v1 check(playground_private.valid_stock_preset_v1(stock_body,stock_preset));
-- B-08 RLS already checks live session, approved catalog and owned unrevoked grants.
-- Also explicitly bind the grant to the current participant, never a caller-supplied owner.
create function playground_private.portable_item_allowed_v1(p_id text, p_slot text default null)
returns boolean language sql stable security invoker set search_path='' as $$
 select case when p_id is null or octet_length(p_id) not between 1 and 64
  or p_id ~ '[^a-z0-9-]' then false
 else playground_private.active_session() and exists(
 select 1 from public.community_item_catalog_v1 c
 join public.community_item_grants_v1 g on g.item_id=c.item_id
 join public.verified_contributions v on v.instance_id=g.instance_id
 where c.item_id=p_id and c.approved and g.revoked_at is null
 and v.participant=(select auth.uid()) and (p_slot is null or c.slot=p_slot)) end
$$;
revoke all on function playground_private.portable_item_allowed_v1(text,text) from public,anon,authenticated;
grant execute on function playground_private.portable_item_allowed_v1(text,text) to authenticated,service_role;
-- Server-assigned record identity; preserve it through old-client upserts and edits.
create function playground_private.guard_character_id_v1() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
 previous_outfit text;
 previous_items text[] := array[]::text[];
 check_equipment boolean := true;
 k text;
begin
 if tg_op='INSERT' then new.character_id := gen_random_uuid();
 else
  if new.character_id is distinct from old.character_id then raise exception 'Character ID is immutable'; end if;
  if new.user_id is distinct from old.user_id then raise exception 'Character owner is immutable'; end if;
  previous_outfit := old.equipped_outfit_id;
  previous_items := old.equipped_item_ids;
  check_equipment := new.equipped_outfit_id is distinct from previous_outfit
    or new.equipped_item_ids is distinct from previous_items;
 end if;
 if check_equipment then
  -- Bound shape and lengths before sorting or performing entitlement lookups.
  if new.equipped_item_ids is null or cardinality(new.equipped_item_ids)>32
   or coalesce(array_ndims(new.equipped_item_ids),1)<>1
   or coalesce(array_lower(new.equipped_item_ids,1),1)<>1 then
   raise exception 'Invalid equipment shape';
  end if;
  if new.equipped_outfit_id is not null and
   (octet_length(new.equipped_outfit_id) not between 1 and 64 or new.equipped_outfit_id ~ '[^a-z0-9-]') then
   raise exception 'Invalid outfit reference';
  end if;
  foreach k in array new.equipped_item_ids loop
   if k is null or octet_length(k) not between 1 and 64 or k ~ '[^a-z0-9-]' then
    raise exception 'Invalid item reference';
   end if;
  end loop;
  if (select count(distinct x) from unnest(new.equipped_item_ids) as t(x))<>cardinality(new.equipped_item_ids)
   or new.equipped_outfit_id=any(new.equipped_item_ids) then raise exception 'Invalid equipment shape'; end if;
  -- Check new selections, not retained stale references. Owners can remove revoked
  -- equipment independently; retained unavailable references never enter the card.
  if new.equipped_outfit_id is not null and new.equipped_outfit_id is distinct from previous_outfit
   and not playground_private.portable_item_allowed_v1(new.equipped_outfit_id,'body') then
   raise exception 'Outfit unavailable';
  end if;
  foreach k in array new.equipped_item_ids loop
   if not (k=any(previous_items)) and not playground_private.portable_item_allowed_v1(k) then
    raise exception 'Item unavailable';
   end if;
  end loop;
 end if;
 return new;
end $$;
revoke all on function playground_private.guard_character_id_v1() from public,anon,authenticated;
create trigger guard_character_id_v1 before insert or update on public.higher_selves
 for each row execute function playground_private.guard_character_id_v1();
-- No user ID argument, no anonymous access, no view that bypasses RLS.
-- The result alone is shareable; the account/owner is never in the world card.
create function public.my_portable_character_card_v1() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('v',1,'body',h.stock_body,
  'colors',jsonb_build_object('skin',lower(h.skin),'hair',lower(h.hair),'outfit',lower(h.outfit),'eyes',h.eye_color),
  'outfit',case when playground_private.portable_item_allowed_v1(h.equipped_outfit_id,'body') then h.equipped_outfit_id else null end,
  'items',coalesce((select jsonb_agg(t.id order by t.n) from unnest(h.equipped_item_ids) with ordinality as t(id,n)
   where playground_private.portable_item_allowed_v1(t.id)), '[]'::jsonb))
 from public.higher_selves h where h.user_id=(select auth.uid())
 and (select playground_private.active_session()) and h.stock_body is not null
$$;
revoke all on function public.my_portable_character_card_v1() from public,anon,authenticated;
grant execute on function public.my_portable_character_card_v1() to authenticated;
commit;

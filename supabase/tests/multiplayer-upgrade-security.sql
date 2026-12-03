-- Disposable schema verification; run only after fresh or forward-upgrade fixture.
do $$ begin
 if not exists(select 1 from information_schema.columns where table_schema='playground_private' and table_name='social_room_members' and column_name='session_id') then raise exception 'Missing session binding';end if;
 if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='world_drafts' and column_name='revision') then raise exception 'Missing world revision';end if;
 if to_regclass('playground_private.connect_message_tombstones') is null then raise exception 'Missing message tombstones';end if;
 if position('sanctuary-circle-v02' in pg_get_functiondef('playground_private.social_world_action(text,text,jsonb)'::regprocedure))=0 then raise exception 'Missing sanctuary bounds';end if;
 if has_function_privilege('anon','public.playground_world_action(text,text,jsonb)','execute') or has_function_privilege('anon','public.playground_shared_world_action(text,jsonb)','execute') or has_function_privilege('authenticated','public.world_room_step(text,integer,integer)','execute') then raise exception 'Unexpected RPC privilege';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='playground_private' and c.relkind='r' and (not c.relrowsecurity or has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('authenticated',c.oid,'SELECT'))) then raise exception 'Private table exposure';end if;
end $$;

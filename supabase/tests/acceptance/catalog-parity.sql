\pset format unaligned
\pset tuples_only on
select 'FUNC '||p.oid::regprocedure||' secdef='||p.prosecdef||' cfg='||coalesce(array_to_string(p.proconfig,','),'')||' md5='||md5(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','playground_private') order by 1;
select 'ACL  '||p.oid::regprocedure||' '||coalesce(p.proacl::text,'default') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','playground_private') order by 1;
select 'COL  '||table_schema||'.'||table_name||'.'||column_name||' '||data_type||' null='||is_nullable||' def='||coalesce(column_default,'') from information_schema.columns where table_schema in ('public','playground_private') order by 1;
select 'CON  '||conrelid::regclass||' '||pg_get_constraintdef(oid) from pg_constraint where connamespace in ('public'::regnamespace,'playground_private'::regnamespace) order by 1;
select 'POL  '||schemaname||'.'||tablename||' '||policyname||' '||cmd||' '||array_to_string(roles,',')||' q='||coalesce(qual,'')||' c='||coalesce(with_check,'') from pg_policies where schemaname in ('public','playground_private','storage') order by 1;
select 'TAB  '||c.oid::regclass||' rls='||c.relrowsecurity||' acl='||coalesce(c.relacl::text,'') from pg_class c where c.relnamespace in ('public'::regnamespace,'playground_private'::regnamespace) and c.relkind='r' order by 1;
select 'TRG  '||tgrelid::regclass||' '||pg_get_triggerdef(oid) from pg_trigger where not tgisinternal order by 1;
select 'IDX  '||indexdef from pg_indexes where schemaname in ('public','playground_private') order by 1;

-- Read-only description of the application schema, independent of column order, ownership and install order.
-- Same query for the hosted project and for a disposable copy; equal output means equal schema.
with ns as (select oid,nspname from pg_namespace where nspname in ('public','playground_private')),
rel as (select c.*,ns.nspname from pg_class c join ns on ns.oid=c.relnamespace where c.relkind='r'),
items as (
 select 'function '||ns.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' as k,
  md5(pg_get_functiondef(p.oid)||coalesce((select string_agg(a::text,',' order by a::text) from unnest(p.proacl) a),'')) as v
  from pg_proc p join ns on ns.oid=p.pronamespace where p.prokind='f'
 union all select 'table '||nspname||'.'||relname,'rls='||relrowsecurity||' acl='||md5(coalesce((select string_agg(regexp_replace(a::text,'^([^=]*=)([a-zA-Z*]*)/.*$','\1\2'),',' order by a::text) from unnest(relacl) a where a::text !~ '^postgres='),'')) from rel
 union all select 'column '||rel.nspname||'.'||rel.relname||'.'||a.attname,format_type(a.atttypid,a.atttypmod)||' notnull='||a.attnotnull||' default='||coalesce(pg_get_expr(d.adbin,d.adrelid),'')
  from rel join pg_attribute a on a.attrelid=rel.oid and a.attnum>0 and not a.attisdropped left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
 union all select 'constraint '||rel.nspname||'.'||rel.relname||'.'||c.conname,md5(pg_get_constraintdef(c.oid)) from rel join pg_constraint c on c.conrelid=rel.oid where c.contype<>'n'
 union all select 'index '||rel.nspname||'.'||rel.relname||'.'||i.relname,md5(pg_get_indexdef(i.oid)) from rel join pg_index x on x.indrelid=rel.oid join pg_class i on i.oid=x.indexrelid
 union all select 'policy '||schemaname||'.'||tablename||'.'||policyname,md5(cmd||permissive||roles::text||coalesce(qual,'')||'/'||coalesce(with_check,'')) from pg_policies where schemaname in ('public','playground_private')
 union all select 'trigger '||rel.nspname||'.'||rel.relname||'.'||t.tgname,md5(pg_get_triggerdef(t.oid)) from rel join pg_trigger t on t.tgrelid=rel.oid where not t.tgisinternal
)
select k||' | '||v as line from items order by 1;

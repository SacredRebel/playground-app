begin;
do $$begin
 if has_table_privilege('authenticated','public.verified_contributions','INSERT') or has_table_privilege('authenticated','public.verified_contributions','UPDATE') then raise exception 'XP write grant leaked';end if;
 if has_table_privilege('anon','public.evidence_text','SELECT') or has_table_privilege('anon','public.evidence_photos','SELECT') then raise exception 'Anonymous evidence grant leaked';end if;
 if has_table_privilege('authenticated','public.contribution_events','UPDATE') or has_table_privilege('authenticated','public.reviews','INSERT') then raise exception 'Audit write grant leaked';end if;
 if has_function_privilege('authenticated','public.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int)','EXECUTE') then raise exception 'Client attachment grant leaked';end if;
 if not exists(select 1 from storage.buckets where id='playground-evidence' and not public and file_size_limit=2097152 and allowed_mime_types=array['image/jpeg']) then raise exception 'Evidence bucket missing or not private JPEG-only';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p') and not c.relrowsecurity) then raise exception 'Public table without RLS';end if;
 raise notice 'PASS contribution SQL grants and private bucket';
end $$;
rollback;

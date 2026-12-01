begin;
do $$begin
 if has_table_privilege('authenticated','public.verified_contributions','INSERT') or has_table_privilege('authenticated','public.verified_contributions','UPDATE') then raise exception 'XP write grant leaked';end if;
 if has_table_privilege('anon','public.evidence_text','SELECT') or has_table_privilege('anon','public.evidence_photos','SELECT') then raise exception 'Anonymous evidence grant leaked';end if;
 if has_table_privilege('authenticated','public.contribution_events','UPDATE') or has_table_privilege('authenticated','public.reviews','INSERT') then raise exception 'Audit write grant leaked';end if;
 if has_function_privilege('authenticated','public.attach_photo(uuid,uuid,uuid,int,uuid,text,text,int)','EXECUTE') then raise exception 'Client attachment grant leaked';end if;
 if exists(select 1 from storage.buckets where id='playground-evidence' and public) then raise exception 'Evidence bucket public';end if;
 raise notice 'PASS contribution SQL grants and private bucket';
end $$;
rollback;

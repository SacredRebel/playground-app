-- Run on disposable local DB only. No fixtures or production data.
begin;
do $$begin
 if has_table_privilege('authenticated','public.verified_contributions','INSERT') or has_table_privilege('authenticated','public.verified_contributions','UPDATE') then raise exception 'XP write grant leaked';end if;
 if has_table_privilege('anon','public.evidence_text','SELECT') then raise exception 'Anonymous evidence grant leaked';end if;
 if has_table_privilege('authenticated','public.contribution_events','UPDATE') or has_table_privilege('authenticated','public.reviews','INSERT') then raise exception 'Audit write grant leaked';end if;
 raise notice 'PASS contribution SQL grants';
end $$;
rollback;

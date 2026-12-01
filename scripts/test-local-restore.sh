#!/usr/bin/env bash
set -euo pipefail
# Disposable CI ONLY. Never take or restore a hosted backup here.
test "${API_URL:-}" = "http://127.0.0.1:54321"
test "${GITHUB_ACTIONS:-}" = "true"
container=supabase_db_playground-app
db=playground_restore_drill
dump="$(mktemp)"
# The CLI container has a local internal superuser. Never grant privileges to postgres.
# Managed realtime functions require superuser settings at restore; preserve original owners.
admin=supabase_admin
# Authenticate only inside the disposable DB container, using its existing local secret.
# Never print or export the password into GitHub runner logs.
dbexec(){ docker exec -i "$container" sh -c 'set +x; : "${POSTGRES_PASSWORD:?Local database password unavailable}"; export PGPASSWORD="$POSTGRES_PASSWORD"; exec "$@"' sh "$@"; }
test "$(dbexec psql -U "$admin" -d postgres -At -v ON_ERROR_STOP=1 -c "select rolsuper from pg_roles where rolname=current_user")" = t
trap 'rm -f "$dump"; dbexec dropdb -U "$admin" --if-exists "$db" >/dev/null 2>&1 || true' EXIT
dbexec pg_dump -U "$admin" -d postgres -Fc > "$dump"
test -s "$dump"
sha256sum "$dump" | cut -d' ' -f1 | sed 's/^/Local backup SHA256: /'
dbexec createdb -U "$admin" -T template0 "$db"
dbexec pg_restore -U "$admin" -d "$db" --exit-on-error --single-transaction < "$dump"
query="select count(*) from public.missions; select count(*) from public.verified_contributions; select count(*) from public.reward_qa_intents; select count(*) from public.land_candidates; select enabled from public.reward_qa_control;"
original="$(dbexec psql -U "$admin" -d postgres -At -v ON_ERROR_STOP=1 -c "$query")"
restored="$(dbexec psql -U "$admin" -d "$db" -At -v ON_ERROR_STOP=1 -c "$query")"
test "$original" = "$restored"
# Confirm application SECURITY DEFINER function ownership did not drift.
owners="select p.oid::regprocedure::text || chr(58) || pg_get_userbyid(p.proowner) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef order by 1;"
test "$(dbexec psql -U "$admin" -d postgres -At -v ON_ERROR_STOP=1 -c "$owners")" = "$(dbexec psql -U "$admin" -d "$db" -At -v ON_ERROR_STOP=1 -c "$owners")"
dbexec psql -U "$admin" -d "$db" -v ON_ERROR_STOP=1 <<'SQL'
do $$ begin
 if has_table_privilege('anon','public.land_candidates','SELECT') or has_table_privilege('anon','public.reward_qa_intents','SELECT') or has_table_privilege('anon','public.evidence_text','SELECT') then raise exception 'Private table exposed after restore';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname in ('land_candidates','reward_qa_intents','evidence_text','profiles') and not c.relrowsecurity) then raise exception 'RLS missing after restore';end if;
 if (select enabled from public.reward_qa_control) then raise exception 'QA rewards not paused';end if;
end $$;
SQL
echo 'PASS isolated logical database restore (original object ownership retained): mission/contribution/QA/land counts, private table grants, RLS and paused control. Object bytes and hosted disaster recovery not covered.'

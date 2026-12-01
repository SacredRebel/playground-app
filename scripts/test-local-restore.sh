#!/usr/bin/env bash
set -euo pipefail
# Disposable CI ONLY. Never take or restore a hosted backup here.
test "${API_URL:-}" = "http://127.0.0.1:54321"
test "${GITHUB_ACTIONS:-}" = "true"
container=supabase_db_playground-app
db=playground_restore_drill
dump="$(mktemp)"
trap 'rm -f "$dump"; docker exec "$container" dropdb -U postgres --if-exists "$db" >/dev/null 2>&1 || true' EXIT
docker exec "$container" pg_dump -U postgres -d postgres -Fc > "$dump"
test -s "$dump"
sha256sum "$dump" | cut -d' ' -f1 | sed 's/^/Local backup SHA256: /'
docker exec "$container" createdb -U postgres -T template0 "$db"
docker exec -i "$container" pg_restore -U postgres -d "$db" --no-owner --exit-on-error < "$dump"
query="select count(*) from public.missions; select count(*) from public.verified_contributions; select count(*) from public.reward_qa_intents; select count(*) from public.land_candidates; select enabled from public.reward_qa_control;"
original="$(docker exec "$container" psql -U postgres -d postgres -At -v ON_ERROR_STOP=1 -c "$query")"
restored="$(docker exec "$container" psql -U postgres -d "$db" -At -v ON_ERROR_STOP=1 -c "$query")"
test "$original" = "$restored"
docker exec -i "$container" psql -U postgres -d "$db" -v ON_ERROR_STOP=1 <<'SQL'
do $$ begin
 if has_table_privilege('anon','public.land_candidates','SELECT') or has_table_privilege('anon','public.reward_qa_intents','SELECT') or has_table_privilege('anon','public.evidence_text','SELECT') then raise exception 'Private table exposed after restore';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname in ('land_candidates','reward_qa_intents','evidence_text','profiles') and not c.relrowsecurity) then raise exception 'RLS missing after restore';end if;
 if (select enabled from public.reward_qa_control) then raise exception 'QA rewards not paused';end if;
end $$;
SQL
echo 'PASS isolated logical database restore (local postgres ownership remap): mission/contribution/QA/land counts, private table grants, RLS and paused control. Object bytes and hosted disaster recovery not covered.'

#!/usr/bin/env bash
# Disposable multiplayer security gate — no Docker, no Supabase CLI, no hosted access.
# Builds two throwaway PostgreSQL clusters on local unix sockets:
#   fresh   = 11 committed migrations + world-drafts + current social-world/connect-network drafts
#   upgrade = 11 committed migrations + world-drafts + the EXACT hosted v13 blobs (PR35 60c087e)
#             + the forward-only delta upgrades/pr35-to-pr50.sql
# then proves catalog parity between them and runs the three-account acceptance on both.
# Never point this at a hosted project. Usage (repo root): supabase/tests/acceptance/run-disposable.sh [outdir]
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
OUT=${1:-artifacts/multiplayer-acceptance}; mkdir -p "$OUT"
BIN=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}
HERE=supabase/tests/acceptance
as_pg(){ if [ "$(id -un)" = postgres ]; then bash -c "$1"; else su postgres -c "$1"; fi; }

newdb(){ # name port
  local D=/tmp/pg-acceptance-$1
  as_pg "$BIN/pg_ctl -D $D -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$D"
  as_pg "$BIN/initdb -D $D -A trust -U postgres --no-instructions" >/dev/null
  as_pg "$BIN/pg_ctl -D $D -o '-p $2 -k /tmp -c listen_addresses=' -l $D.log -w start" >/dev/null
  psql -X -q -h /tmp -p "$2" -U postgres -v ON_ERROR_STOP=1 -f $HERE/supabase-shim.sql
}
apply(){ # mode port   (each migration in its own transaction, like the hosted Management API)
  local R="psql -X -q -h /tmp -p $2 -U postgres -v ON_ERROR_STOP=1 -1"
  for f in supabase/migrations/*.sql supabase/schema-drafts/world-drafts.sql; do $R -f "$f" >/dev/null; echo "[$1] applied $(basename "$f")"; done
  if [ "$1" = fresh ]; then
    cat supabase/schema-drafts/social-world.sql supabase/schema-drafts/connect-network.sql | $R >/dev/null; echo "[$1] applied integrator_social candidate"
  else
    { git cat-file -p 5e31f6af82ee0e8cd16177611642d745da6a3896; git cat-file -p d642b8d905874aeb36aec339ba2035fa4b200339; } | $R >/dev/null
    echo "[$1] applied exact hosted integrator_social blobs (5e31f6a + d642b8d)"
    $R -f supabase/schema-drafts/upgrades/pr35-to-pr50.sql >/dev/null; echo "[$1] applied forward delta pr35-to-pr50.sql"
  fi
  $R -f supabase/tests/multiplayer-upgrade-security.sql >/dev/null; echo "[$1] PASS multiplayer-upgrade-security.sql"
  psql -X -q -h /tmp -p $2 -U postgres -v ON_ERROR_STOP=1 -f supabase/tests/phase4-security.sql >/dev/null 2>&1; echo "[$1] PASS phase4-security.sql"
}

# Baseline identity: the 11 committed files must be byte-identical to what hosted history recorded.
while read -r name blob; do
  got=$(git hash-object "supabase/migrations/$name.sql"); [ "$got" = "$blob" ] || { echo "BASELINE DRIFT $name $got != $blob"; exit 1; }
done <<'EOF'
20261201180501_identity 1d2adfb92444f59edc7e7930b39bd7a203ead95f
20261201182705_higher_self 580a172e80cede0a90d449815780beebdb80c95c
20261201183432_missions 9e0173ab1c03dfdfdbe8f6fa3a7011d9c22f29ce
20261201184749_contribution 6e14bd299209bc28612f5daf4c79b10f6d3c3c28
20261201185026_progression 428ee2134bc901f323170dc12902c11fe14cefbe
20261201190557_nodes ff660c10c40df0613f87d3f0f6d35fd03f82c358
20261201190735_public_bridge d342c7c520cd2e07f35bb1dcb24a6b6f6db53106
20261201205906_reward_qa 9dd2493de4b8ae7c3ff74bc13fbdd2bd31564388
20261201233459_community_participation a9e0b845b853ba46ce80777a5cade04196354fbd
20261202031741_community_applications 261b815681b5a42327a250cbb551878d46a4ddc7
20261202033240_shared_identity_store 455be983f2f733f9b54091278a79c5b9bd7642f2
EOF
[ "$(git hash-object supabase/schema-drafts/world-drafts.sql)" = 8d3292b972dde966aeb33e18f41c3f3dbbf622d6 ] || { echo "BASELINE DRIFT world-drafts"; exit 1; }
echo "PASS 13 hosted baseline sources byte-identical (12 files + hosted v13 blobs pinned by hash)"

newdb fresh 55442; newdb upgrade 55443
apply fresh 55442 | tee "$OUT/apply-fresh.log"; apply upgrade 55443 | tee "$OUT/apply-upgrade.log"
for p in 55442 55443; do psql -X -q -h /tmp -p $p -U postgres -f $HERE/catalog-parity.sql > "$OUT/catalog-$p.txt"; done
diff "$OUT/catalog-55442.txt" "$OUT/catalog-55443.txt" > "$OUT/catalog-diff.txt" && echo "PASS fresh/upgrade catalog parity ($(wc -l < "$OUT/catalog-55442.txt") objects)" || { echo "FAIL catalog parity — see $OUT/catalog-diff.txt"; exit 1; }
rc=0
python3 $HERE/multiplayer_acceptance.py --port 55442 --label fresh --evidence "$OUT/evidence-fresh.json" | tee "$OUT/acceptance-fresh.log" || rc=1
python3 $HERE/multiplayer_acceptance.py --port 55443 --label upgrade --evidence "$OUT/evidence-upgrade.json" | tee "$OUT/acceptance-upgrade.log" || rc=1
for n in fresh upgrade; do as_pg "$BIN/pg_ctl -D /tmp/pg-acceptance-$n -m fast stop" >/dev/null 2>&1 || true; done
exit $rc

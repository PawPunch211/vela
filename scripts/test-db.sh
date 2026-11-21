#!/usr/bin/env bash
# Test the migrations + RLS on a LOCAL Postgres (not your Supabase project).
# Usage: DB=velatest ./scripts/test-db.sh   (needs createdb/psql access)
set -euo pipefail
DB="${DB:-velatest}"
dropdb --if-exists "$DB"
createdb "$DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/00_local_stub.sql
for f in supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"
done
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/seed.sql
psql -q -d "$DB" -f supabase/tests/rls_smoke.sql

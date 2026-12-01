#!/bin/sh
# Quarterly restore test (SYS-21): restore a backup into a scratch database, compare its row counts
# with the live database, then remove the scratch copy. Never touches the live database.
#
#     scripts/restore_test.sh                                   # the newest backup in ~/backups
#     scripts/restore_test.sh ~/backups/congress-2026-12-01.dump  # a particular one
#
# Asks for your sudo password (creating and dropping databases needs the postgres user).
# Ends with "PASS" (exit 0) or "FAIL" (exit 1). The live database is usually a little ahead: votes
# load every 2 hours, and any load since 05:40 UTC adds rows. A table that is empty in the backup, or
# far behind live, fails.
set -eu
cd "$(dirname "$0")/.."

dir="${BACKUP_DIR:-$HOME/backups}"
scratch=congress_restore_test
dump="${1:-$(ls -1 "$dir"/congress-*.dump 2>/dev/null | sort | tail -n 1)}"
[ -n "$dump" ] && [ -r "$dump" ] || { echo "No readable backup found (looked in $dir)"; exit 1; }
url=$(grep -E '^DATABASE_URL=' .env | cut -d= -f2-)
[ -n "$url" ] || { echo "DATABASE_URL not found in .env"; exit 1; }

if psql -lqt | cut -d'|' -f1 | grep -qw "$scratch"; then
    echo "A database named $scratch already exists (left from an earlier test?). Remove it first:"
    echo "    sudo -u postgres dropdb $scratch"
    exit 1
fi

echo "Backup: $dump ($(du -h "$dump" | cut -f1), written $(date -r "$dump" -u '+%F %H:%M UTC'))"
sudo -u postgres createdb -O "$(id -un)" "$scratch"
trap 'sudo -u postgres dropdb --if-exists "$scratch" && echo "Scratch database removed."' EXIT

echo "Restoring (a minute or two)..."
restore_ok=yes
pg_restore --no-owner -d "$scratch" "$dump" || restore_ok=no

tables="roll_call member_vote member survey opinion_estimate survey_respondent_profile adult_profile zip_district"
q=""
for t in $tables; do
    q="${q:+$q union all }select '$t', count(*) from core.$t"
done
restored=$(psql -At -F' ' "$scratch" -c "$q")
live=$(psql -At -F' ' "$url" -c "$q")

# Fail a table that is empty in the backup, or below 95% of live.
verdict=$(printf '%s\n' "$restored" | awk -v live="$live" '
    BEGIN { n = split(live, l, "\n"); for (i = 1; i <= n; i++) { split(l[i], f, " "); lv[f[1]] = f[2] } }
    { r = $2; v = lv[$1]; flag = ""
      if (r == 0 || r < 0.95 * v) { flag = "  <-- check"; bad = 1 }
      printf "  %-26s restored %12s   live %12s%s\n", $1, r, v, flag }
    END { exit bad }') && counts_ok=yes || counts_ok=no
printf '%s\n' "$verdict"

if [ "$restore_ok" = yes ] && [ "$counts_ok" = yes ]; then
    echo "PASS: the backup restores, and every table matches live (live may be a little ahead)."
else
    [ "$restore_ok" = yes ] || echo "pg_restore reported errors (see above)."
    [ "$counts_ok" = yes ] || echo "A table is empty or well behind live (marked above)."
    echo "FAIL"
    exit 1
fi

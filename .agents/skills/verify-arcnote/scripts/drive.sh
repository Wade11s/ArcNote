#!/usr/bin/env bash
# Drive one feature test in a real macOS window, with an isolated data dir per app.
# Copies the app's data dir files out before nsh removes them, and keeps all evidence.
set -u
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$root"
skill="$root/.agents/skills/verify-arcnote"
testfile="${1:-capture-page.test.tsx}"
case "$testfile" in
  /*) ;;
  *) if [ -f "$skill/drive/$testfile" ]; then testfile="$skill/drive/$testfile"
     elif [ -f "$skill/$testfile" ]; then testfile="$skill/$testfile"
     else testfile="$root/$testfile"; fi ;;
esac
if [ ! -f "$testfile" ]; then
  echo "no such test file: $1" >&2
  exit 2
fi

evidence="$root/.pstack/verify-arcnote/last-run"
scratch="$root/.pstack/verify-arcnote/scratch"
tmp="${TMPDIR%/}"
rm -rf "$evidence" "$scratch"
mkdir -p "$evidence" "$scratch"
{
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "commit: $(git rev-parse HEAD 2>/dev/null || echo none)"
  echo "nsh: $(nsh --version 2>/dev/null | head -1)"
  echo "test: $testfile"
  echo "command: nsh test --target macos $testfile"
} > "$evidence/meta.txt"

touch "$scratch/start"
: > "$scratch/watching"

copy_new() {
  local d
  for d in "$tmp"/nsh-test-*; do
    [ -d "$d" ] || continue
    [ "$d" -nt "$scratch/start" ] || continue
    if [ -f "$d/browser-state.json" ]; then
      cp "$d/browser-state.json" "$evidence/browser-state.json" 2>/dev/null || true
    fi
    if [ -d "$d/vault" ]; then
      mkdir -p "$evidence/vault"
      cp -R "$d/vault/." "$evidence/vault/" 2>/dev/null || true
    fi
  done
}

(
  while [ -f "$scratch/watching" ]; do
    copy_new
    sleep 0.2
  done
) &
watcher=$!
echo "$watcher" > "$scratch/watcher.pid"

nsh test --target macos "$testfile" 2>&1 | tee "$evidence/run.log"
status=${PIPESTATUS[0]}

copy_new
rm -f "$scratch/watching"
kill "$watcher" 2>/dev/null || true
wait "$watcher" 2>/dev/null || true

assertion="${testfile%.test.tsx}.assert.ts"
if [ "$status" -eq 0 ] && [ -f "$assertion" ]; then
  bun run "$assertion" "$evidence" || status=$?
fi

echo "evidence: $evidence"
find "$evidence" -type f | sort
exit "$status"

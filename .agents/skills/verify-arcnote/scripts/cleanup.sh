#!/usr/bin/env bash
# Remove scratch state from a run. Never removes evidence.
set -u
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
scratch="$root/.pstack/verify-arcnote/scratch"
evidence="$root/.pstack/verify-arcnote/last-run"

if [ -f "$scratch/watcher.pid" ]; then
  pid="$(cat "$scratch/watcher.pid")"
  if ps -p "$pid" -o command= 2>/dev/null | grep -q "verify-arcnote/scripts/drive.sh"; then
    kill "$pid" 2>/dev/null || true
  fi
fi
rm -rf "$scratch"
if [ -d "$evidence" ]; then
  echo "kept evidence: $evidence"
else
  echo "no evidence at $evidence"
fi
exit 0

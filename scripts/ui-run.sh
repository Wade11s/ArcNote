#!/usr/bin/env bash
# Runs the ui-refactor evidence drives and collects their output into design/metrics/ui-refactor/<phase>/.
# Usage: scripts/ui-run.sh <phase> [drive-filter]
#   phase: before | after | experiment
# Every run uses the fixture hooks in the app (fresh data dirs per open), so it is repeatable.
# Functional drives run without -v so timings stay comparable; the fps/memory drive runs with
# --fps -v and its nsh::fps lines are kept in fps.txt.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
phase="${1:-after}"
filter="${2:-}"
out="design/metrics/ui-refactor/$phase"
mkdir -p "$out" design/screenshots/ui-refactor
: > "$out/drives.log"
: > "$out/summary.log"

run_drive() {
  local file="$1"
  local verbose="$2"
  local name
  name="$(basename "$file" .test.tsx)"
  echo "=== $name ===" | tee -a "$out/drives.log"
  local args=(test --target macos)
  if [ "$verbose" = "fps" ]; then args+=(--fps -v); fi
  if [ -n "$filter" ]; then args+=(--filter "$filter"); fi
  nsh "${args[@]}" "$file" 2>&1 | tee -a "$out/drives.log" | grep -E "^(METRIC|MATRIX|LAYOUT|FOCUS|A11Y|CONTRAST|STEP|EXPERIMENT|PREFERENCE|✓|✗|error)" | tee -a "$out/summary.log"
  return "${PIPESTATUS[0]}"
}

status=0
run_drive .agents/skills/verify-arcnote/drive/ui-matrix.test.tsx plain || status=1
run_drive .agents/skills/verify-arcnote/drive/ui-core-loop.test.tsx plain || status=1
run_drive .agents/skills/verify-arcnote/drive/ui-a11y.test.tsx plain || status=1
run_drive .agents/skills/verify-arcnote/drive/ui-fps.test.tsx fps || status=1
if [ "$phase" != "before" ]; then
  run_drive .agents/skills/verify-arcnote/drive/ui-preferences.test.tsx plain || status=1
  run_drive .agents/skills/verify-arcnote/drive/ui-experiments.test.tsx plain || status=1
fi

grep -E "^METRIC " "$out/drives.log" > "$out/metrics.txt" || true
grep -E "^MATRIX |^LAYOUT " "$out/drives.log" > "$out/matrix.txt" || true
grep -E "^FOCUS |^A11Y |^CONTRAST " "$out/drives.log" > "$out/a11y.txt" || true
grep -E "nsh::fps " "$out/drives.log" > "$out/fps.txt" || true
grep -E "^EXPERIMENT " "$out/drives.log" > "$out/experiments.txt" || true
grep -E "^PREFERENCE " "$out/drives.log" > "$out/preferences.txt" || true
echo "wrote $out/{metrics,matrix,a11y,fps,experiments,preferences}.txt"
exit "$status"

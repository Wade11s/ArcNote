#!/usr/bin/env bash
# Read-only check: is this checkout and machine worth driving?
set -u
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$root"
fail=0
ok() { echo "ok   $*"; }
bad() { echo "FAIL $*"; fail=1; }

[ "$(uname -s)" = "Darwin" ] && ok "macOS host" || bad "not macOS: $(uname -s)"
want="$(tr -d '[:space:]' < .nsh_version)"
if nsh --version 2>/dev/null | head -1 | grep -q "^nsh $want "; then
  ok "nsh $want matches .nsh_version"
else
  bad "nsh version $(nsh --version 2>/dev/null | head -1) does not match .nsh_version $want"
fi
if cargo -V 2>/dev/null | grep -q "huacnlee/cargo"; then
  ok "cargo fork"
else
  bad "cargo is not the huacnlee/cargo fork: $(cargo -V 2>/dev/null)"
fi
[ -f nsh.json ] && [ -f App.tsx ] && ok "app entry present" || bad "nsh.json or App.tsx missing"
if pgrep -x WindowServer >/dev/null 2>&1; then
  ok "window server running"
else
  bad "no window server (nsh test --target macos needs a GUI session)"
fi
if nsh check >/dev/null 2>&1; then
  ok "nsh check passes"
else
  bad "nsh check failed (run it to see the error)"
fi
exit $fail

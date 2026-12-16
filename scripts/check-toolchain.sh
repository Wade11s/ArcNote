#!/usr/bin/env bash
# Checks the toolchain rules in AGENTS.md. Exits non-zero on any failure.
set -u
cd "$(dirname "$0")/.."
fail=0
err() { echo "FAIL $*"; fail=1; }

command -v uv >/dev/null || err "uv not found"
command -v bun >/dev/null || err "bun not found"
cargo -V 2>/dev/null | grep -q 'huacnlee/cargo' || err "cargo is not the huacnlee/cargo fork: $(cargo -V 2>&1)"
[ -x .venv/bin/python ] || err "missing .venv. Run uv sync"

banned='(^|[^A-Za-z0-9_./-])(python3?|pip3?|npm|npx|yarn|pnpm)([^A-Za-z0-9_-]|$)'
for f in $(git ls-files --cached --others --exclude-standard scripts pyproject.toml package.json | sort -u); do
	[ -f "$f" ] || continue
	[ "$f" = scripts/check-toolchain.sh ] && continue
	if hits=$(grep -nE "$banned" "$f"); then
		sed "s|^|FAIL banned tool in $f:|" <<<"$hits"
		fail=1
	fi
done

[ $fail = 0 ] && echo "check-toolchain: ok"
exit $fail

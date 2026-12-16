#!/usr/bin/env bash
# Checks the doc rules listed in README.md. Exits non-zero on any failure.
set -u
cd "$(dirname "$0")/.."
fail=0
err() { echo "FAIL $*"; fail=1; }

docs=$(find README.md docs design -name '*.md' -not -name '*_zh.md' | sort)
all=$(find README*.md AGENTS.md docs design -name '*.md' | sort)

for f in $all; do
	if hits=$(grep -n '/var/folders\|/private/tmp\|rex-clipboard' "$f"); then
		sed "s|^|FAIL temp path $f:|" <<<"$hits"
		fail=1
	fi
done

theme=$(cat design/THEME.md design/THEME_zh.md)
for f in $(echo "$all" | grep -v '^design/THEME'); do
	for hex in $(grep -o '#[0-9A-Fa-f]\{6\}\b' "$f" | sort -u); do
		grep -qi -- "$hex" <<<"$theme" || err "color $hex in $f is not defined in design/THEME.md"
	done
done

for en in $docs; do
	zh="${en%.md}_zh.md"
	if [ ! -f "$zh" ]; then err "missing translation $zh"; continue; fi
	a=$(awk '/^```/{c=!c} !c && /^#/{match($0,/^#+/); printf "%d ", RLENGTH}' "$en")
	b=$(awk '/^```/{c=!c} !c && /^#/{match($0,/^#+/); printf "%d ", RLENGTH}' "$zh")
	[ "$a" = "$b" ] || err "heading structure differs: $en [$a] vs $zh [$b]"
done

for f in $all; do
	dir=$(dirname "$f")
	for link in $(grep -o '\](\([^)#]*\)' "$f" | sed 's/^](//'); do
		case "$link" in http*|mailto:*|'') continue ;; esac
		[ -e "$dir/$link" ] || err "broken link $link in $f"
	done
	for path in $(grep -o '`\(docs\|design\|scripts\)/[^` ]*`' "$f" | tr -d '`' | sort -u); do
		case "$path" in *'<'*) continue ;; esac
		[ -e "$path" ] || err "missing path $path in $f"
	done
done

[ $fail = 0 ] && echo "check-docs: ok"
exit $fail

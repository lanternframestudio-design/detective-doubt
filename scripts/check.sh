#!/bin/sh
# Runs every check. Independent ones run side by side, so the whole thing is quick.
d=$(mktemp -d); fail=0
one() { n=$1; shift; if "$@" >"$d/$n" 2>&1; then echo "PASS $n"; else echo "FAIL $n"; touch "$d/bad"; tail -60 "$d/$n"; fi; }
(one lint npm run -s lint; one typecheck npm run -s typecheck; one build npm run -s build; one size npm run -s size) &
(one test npm run -s test; one content:validate npm run -s content:validate) &
wait
grep -h "Tests \|First load\|^G[0-9]\|liars" "$d/test" "$d/size" "$d/content:validate" 2>/dev/null | head -20
[ -e "$d/bad" ] && fail=1; rm -r "$d"; exit $fail

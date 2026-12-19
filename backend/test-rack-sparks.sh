#!/bin/sh
# Checks the postcard rack's sparks (js/merch.js): none when it's still, more the faster it spins, never a flood, and all from one spot on the pole.
# Run: sh backend/test-rack-sparks.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
code=$(grep 'const sparkRate =' ../js/merch.js)
grep -q 'origin: { x: (r.left + r.width / 2) / page.clientWidth' ../js/merch.js || { echo "FAIL sparks no longer start at the pole"; exit 1; }
out=$(osascript -l JavaScript -e "$code"'
const ok = sparkRate(0) === 0 && sparkRate(1) > 0 && sparkRate(-4) === sparkRate(4) && sparkRate(6) > sparkRate(1) && sparkRate(500) <= 5;
ok ? "PASS" : "FAIL spark rate"')
echo "$out"; [ "$out" = PASS ]

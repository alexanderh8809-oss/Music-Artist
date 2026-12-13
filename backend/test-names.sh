#!/bin/sh
# Checks the rude-name filter in Code.gs: normal names show on the wall, rude ones start hidden.
# Run: sh backend/test-names.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs)
const ok = ['Cassandra','Titus','Xander','Maria-José','Hannah','Assia','Harsh Itachi','Ho Chi','@xander.music','Nutella fan'];
const bad = ['sh1t lord','ass hat','Fuuuck','f u c k','B00bs'];
const wrong = ok.filter((n) => rude(n)).concat(bad.filter((n) => !rude(n)));
wrong.length ? 'FAIL: ' + wrong.join(', ') : 'PASS'"

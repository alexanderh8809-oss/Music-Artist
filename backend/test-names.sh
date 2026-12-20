#!/bin/sh
# Checks the rude-name filter in Code.gs: normal names show on the wall, rude ones start hidden.
# Run: sh backend/test-names.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs)
const ok = ['Cassandra','Titus','Xander','Maria-José','Hannah','Assia','Harsh Itachi','Ho Chi','@xander.music','Nutella fan'];
const bad = ['sh1t lord','ass hat','Fuuuck','f u c k','B00bs'];
const wrong = ok.filter((n) => rude(n)).concat(bad.filter((n) => !rude(n)));
wrong.length ? 'FAIL: ' + wrong.join(', ') : 'PASS'"
# Names are capitalized: first and last names, hyphens and apostrophes; McDonald and @handles stay as typed.
osascript -l JavaScript -e "$(cat Code.gs)
const cases = { 'xander hudson': 'Xander Hudson', 'XANDER HUDSON': 'Xander Hudson', \"mary-jane o'brien\": \"Mary-Jane O'Brien\",
  'ronald McDonald': 'Ronald McDonald', 'deShawn mary-Jane': 'DeShawn Mary-Jane', '@xander.music': '@xander.music', 'josé': 'José', '  sam   lee ': 'Sam Lee' };
const wrong = Object.keys(cases).filter((k) => cleanName(k) !== cases[k]).map((k) => k + ' -> ' + cleanName(k));
wrong.length ? 'FAIL: ' + wrong.join(', ') : 'PASS'"

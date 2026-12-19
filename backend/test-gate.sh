#!/bin/sh
# Every fan page loads the password gate before any other script. go.html (song links), admin.html (own key),
# in/ (forwards to the home page), 404.html and the Release Scheduler stay outside it.
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in *.html; do
  case "$f" in go.html|admin.html|404.html|soon.html|"Music Artist Release Scheduler.html") continue;; esac
  grep -m1 '<script' "$f" | grep -q 'src="js/gate.js' || { echo "FAIL: $f doesn't load js/gate.js first"; fail=1; }
done
[ $fail = 0 ] && echo "ok: every fan page is behind the gate"
exit $fail

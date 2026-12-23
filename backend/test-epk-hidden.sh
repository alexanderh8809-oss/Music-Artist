#!/bin/sh
# The EPK is hidden until the first song is out on Spotify (Xander, 2026-12-22): every way in is marked data-epk hidden,
# and only epkHidden: false in content/config.js (or ?epk) shows it. The message form on the same page stays.
# Run: sh backend/test-epk-hidden.sh
cd "$(dirname "$0")/.." || exit 1
bad=""
grep -q '<article class="epk" data-epk hidden>' contact.html || bad="$bad, the EPK is not hidden by default"
grep -E 'href="contact\.html"' *.html js/*.js | grep -qv 'data-epk hidden' && bad="$bad, a link to the EPK is always visible"
grep -q 'S.epkHidden === false' js/site.js && grep -qE '^  epkHidden: (true|false),' content/config.js || bad="$bad, the switch is gone"
grep -q 'id="write"' contact.html && grep -q 'contact.html#write' about.html || bad="$bad, the message form is gone"
[ -z "$bad" ] && echo PASS || { echo "FAIL: ${bad#, }"; exit 1; }

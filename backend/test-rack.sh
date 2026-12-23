#!/bin/sh
# The Music page rack: every song has its own photo, real scanned backs, and "coming soon" is said once.
# Run: sh backend/test-rack.sh
cd "$(dirname "$0")/.." || exit 1
fail=0; no() { echo "FAIL: $1"; fail=1; }
for f in $(sed -n 's/.*number: "0[1-8]".*image: "\([^"]*\)".*/\1/p' content/merch.js); do [ -s "$f" ] || no "photo $f is missing"; done
[ "$(grep -c 'number: "0[1-8]".*image: "images/' content/merch.js)" = 8 ] || no "a song has an empty card"
for f in back-long back-newyork back-photo; do grep -q "$f.webp" css/merch.css || no "the scan $f is gone from the rack"; done
grep -qi 'coming soon' merch.html && no "the page says coming soon again (the rack sign says it)"
grep -q 'pcard__soon' js/merch.js css/merch.css && no "the ribbons are back on the cards"
[ "$(grep -c '^    story: "..*"' content/merch.js)" = 8 ] || no "a postcard has nothing written on its back"
grep -q 'mail__env' js/merch.js css/merch.css && no "the envelope is back (the card itself comes out and turns over)"
grep -q 'class="stack"' js/merch.js && grep -q 'is-back' css/merch.css || no "the card no longer lands on a stack and turns over"
grep -q 'c.play()' js/merch.js && grep -q 'tune__sleeve' css/merch.css || no "the song doesn't play in its airmail sleeve"
[ "$(grep -c 'land();' js/merch.js)" -ge 3 ] || no "the card the rack lands on no longer comes out by itself"
grep -q 'due && e.type === "pointercancel"' js/merch.js || no "scrolling the page over a spinning rack loses the card"
# Xander, 2026-12-23: only the song being released is open; the rest are wrapped, and nothing gives them away
for s in "$(sed -n 's/^    song: "\(.*\)",/\1/p' content/config.js)"; do grep "title: \"$s\"" content/merch.js | grep -qv 'sealed: true' || no "$s, the next song, has no open card"; done
[ -s images/merch/sealed.webp ] && grep -q 'if (m.sealed) return sealed(i);' js/merch.js || no "sealed cards come out of their sleeves"
grep -q '!m.featured && !m.sealed' js/home.js || no "the home page names songs that are still sealed"
grep -q 'home.hidden = !shows.length' js/cards.js || no "the home page shows an empty list of shows"
[ $fail = 0 ] && echo "PASS: the rack holds"
exit $fail

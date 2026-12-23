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
# Xander, 2026-12-23: just the one song for now; Release Engine brings the next ones, and the rack comes back at three
ps=$(sed -n 's/^    song: "\(.*\)",/\1/p' content/config.js)
grep "title: \"$ps\"" content/merch.js | grep -qv 'sealed: true' || no "$ps, the next song, has no postcard"
grep -q 'sealed-\|pcard--blank' js/merch.js js/home.js && no "stand-ins for songs that are not out are back"
osascript -l JavaScript -e "var window = this; $(cat content/config.js content/merch.js)
const S = window.SITE; S.presave = { song: '$ps', kind: '', url: '', release: '2027-01-29T00:00:00-05:00' }; S.out = [{ song: 'Macbook', kind: '', url: 'https://x.test', release: '2026-01-01' }, { song: ' lucia ', release: '2026-01-01' }]; window.XH = {};
$(sed -n '/window.XH.songs = /,/^  };/p' js/site.js)
const l = window.XH.songs(); (l.length === 2 && l[0].image && l[0].waiting && l[0].number === '02' && !l[1].waiting && !l[1].image && !l[1].story && !l[1].spotify) ? 'ok' : JSON.stringify(l)" | grep -qx ok || no "the site names the wrong songs, or uses a draft photo, story or link"
grep -q 'RACK = 3' js/merch.js || no "the rack no longer comes back at three songs"
grep -q 'home.hidden = !shows.length' js/cards.js || no "the home page shows an empty list of shows"
[ $fail = 0 ] && echo "PASS: the rack holds"
exit $fail

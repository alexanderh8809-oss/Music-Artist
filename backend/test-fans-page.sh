#!/bin/sh
# Fans page rule (Xander, 2026-12-18): no boxes. Photos run edge to edge and the words sit straight on them.
cd "$(dirname "$0")/.." || exit 1
fail=0; no() { echo "FAIL: $1"; fail=1; }
sed '/class="write"/,/class="fans-page"/d' fans.html | grep -qE 'class="[^"]*(shot|paper|card)' && no "a card is back on the fans page"
for part in open share unlock; do
  grep -q "class=\"${part}__photo\"" fans.html || no "the $part section lost its photo"
  grep -E "^\.($part|${part}__words|${part}__body|${part}__row) \{" css/fans.css | grep -qE 'background|border|box-shadow' && no "the $part section is drawn as a box"
done
# Xander, 2026-12-18: no vinyl inside the circle, and no fans' names exploding out of the share button
grep -A1 'class="ring"' fans.html | grep -q vinyl && no "the vinyl is back in the circle"
grep -q 'flyers' js/fans.js css/fans.css && no "names fly out of the share button again"
# Xander, 2026-12-19: no strings across the screen; sharing explodes, and the circle's strings can be played
grep -q '"strum"' js/fans.js && no "strings run across the screen again"
grep -q 'className = "picks"' js/fans.js || no "sharing has no explosion"
grep -q 'hole.addEventListener("pointermove"' js/fans.js || no "the strings can't be played"
[ $fail = 0 ] && echo "PASS: fans page rules hold"
exit $fail

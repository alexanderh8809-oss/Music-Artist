#!/bin/sh
# Fans page rule (Xander, 2026-12-18): no boxes. Photos run edge to edge and the words sit straight on them.
cd "$(dirname "$0")/.." || exit 1
fail=0; no() { echo "FAIL: $1"; fail=1; }
grep -qE 'class="[^"]*(shot|paper|card)' fans.html && no "a card is back on the fans page"
for part in open share unlock; do
  grep -q "class=\"${part}__photo\"" fans.html || no "the $part section lost its photo"
  grep -E "^\.($part|${part}__words|${part}__body|${part}__row) \{" css/fans.css | grep -qE 'background|border|box-shadow' && no "the $part section is drawn as a box"
done
[ $fail = 0 ] && echo "PASS: fans page has no boxes"
exit $fail

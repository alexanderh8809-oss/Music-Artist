#!/bin/sh
# Fans who already joined see no Join buttons; the top one says "Invite a friend" and opens the Inner Circle.
cd "$(dirname "$0")/.." || exit 1
fail=0
need() { grep -qF -- "$2" "$1" || { echo "FAIL: $1 is missing: $2"; fail=1; }; }
need js/site.js 'top.href = "fans.html#share";'
need js/site.js 'top.textContent = "Invite a friend";'
need js/site.js 'addEventListener("xh:joined", hideJoin);'
need css/style.css '.is-joined :is([data-join], .if-new) { display: none !important; }'
need fans.html 'id="share"'
# a Join link without data-join would stay on screen (fans.html's top one is swapped by js/site.js)
if grep -n 'href="#join"' ./*.html js/*.js | grep -v 'data-join'; then echo "FAIL: Join link without data-join"; fail=1; fi
[ $fail = 0 ] && echo "ok: joined fans see Invite a friend, no Join buttons"
exit $fail

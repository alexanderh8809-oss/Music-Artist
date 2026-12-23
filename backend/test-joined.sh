#!/bin/sh
# Fans who already joined see no Join buttons; the top one says "My card" and opens their Founding Fan card.
cd "$(dirname "$0")/.." || exit 1
fail=0
need() { grep -qF -- "$2" "$1" || { echo "FAIL: $1 is missing: $2"; fail=1; }; }
need js/site.js 'showCard(); };'
need js/site.js 'top.textContent = "My card";'
need js/site.js 'addEventListener("xh:joined", hideJoin);'
need css/style.css '.is-joined :is([data-join], .if-new) { display: none !important; }'
# a Join link without data-join would stay on screen
if grep -n 'href="#join"' ./*.html js/*.js | grep -v 'data-join'; then echo "FAIL: Join link without data-join"; fail=1; fi
[ $fail = 0 ] && echo "ok: joined fans see My card, no Join buttons"
exit $fail

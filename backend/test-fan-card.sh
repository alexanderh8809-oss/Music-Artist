#!/bin/sh
# Founding Fan card (Xander, 2026-12-19): flies in and spins when someone becomes a Founding Fan, then floats on the right of the Fans page, and opens again when tapped.
cd "$(dirname "$0")/.." || exit 1
fail=0
need() { grep -qF -- "$2" "$1" || { echo "FAIL: $3"; fail=1; }; }
need js/site.js 'if (!r.founding || r.already) return;' "the card flies in for people who aren't new Founding Fans"
need js/site.js 'setTimeout(() => showCard(true), 1900);' "the card doesn't fly in after joining"
need js/site.js 'dock.addEventListener("click", () => showCard());' "the floating card can't be opened again"
need js/site.js 'return joined() && n <= 1000 ? n : 0;' "fans past 1,000 get a Founding Fan card"
need css/style.css '.dock .fcard__turn { animation: dock-turn 14s linear infinite; }' "the floating card doesn't turn"
need css/style.css '.dock, .dock * { animation: none !important; }' "the card keeps moving for people who turned motion off"
# 2026-12-20: the day they joined on the front; his signature on the back; save or share it as a picture
need js/site.js '<span class="fcard__foot">${since()}</span>' "the front doesn't say when they joined"
# 2026-12-20 (later): no Inner Circle on the card; shows they were at are engraved on the back; nobody's name in lowercase
grep -q 'fcard__strings' js/site.js css/style.css && { echo "FAIL: the Inner Circle strings are back on the card"; fail=1; }
need js/site.js 'class="fcard__nights"' "shows aren't engraved on the back"
need js/site.js 'name = titleCase(form.elements.fan_name.value);' "names can be saved in lowercase"
need js/site.js 'data-save>Save or share' "there's no save or share button"
need js/site.js 'data-flip>Turn it over' "the card can't be turned over"
need js/site.js 'c.width = 1080; c.height = 1920;' "the saved picture isn't Stories size"
[ -f images/fans/signature.png ] || { echo "FAIL: the signature is missing"; fail=1; }
[ -f images/fans/reflection.jpg ] || { echo "FAIL: the card's reflection picture is missing"; fail=1; }
[ $fail = 0 ] && echo "PASS: the Founding Fan card holds"
exit $fail

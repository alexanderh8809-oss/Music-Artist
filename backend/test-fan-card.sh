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
[ -f images/fans/reflection.jpg ] || { echo "FAIL: the card's reflection picture is missing"; fail=1; }
[ $fail = 0 ] && echo "PASS: the Founding Fan card holds"
exit $fail

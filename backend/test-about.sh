#!/bin/sh
# Checks the About page: one tap from the footer and home, its pictures exist, and the Journey stays locked except for editing.
# Run: sh backend/test-about.sh
cd "$(dirname "$0")/.." || exit 1
bad=""
# Xander, 2026-12-22: the top row is Music, Fans and Join, nothing else (Tour came out 2026-12-23, until a first show is booked); About is in the footer and on the home page
for f in $(grep -l 'class="site-nav"' *.html); do [ "$f" = admin.html ] && continue
  row=$(sed -n '/class="site-nav"/,/<\/nav>/p' "$f" | sed -n 's/.*href="\([^"]*\)".*/\1/p' | tr '\n' ' ')
  case "$row" in "merch.html fans.html #join ") ;; *) bad="$bad, top row of $f is: $row";; esac; done
grep -q 'follow--head\|floors-btn' js/site.js css/style.css && bad="$bad, icons or the Menu button are back in the top row"
grep -q '<li><a href="about.html">About' js/site.js && grep -q 'href="about.html">Who' index.html || bad="$bad, no way to About"
for i in $(grep -oh 'images/about/[a-z][a-z-]*\.[a-z]*' about.html css/about.css); do [ -f "$i" ] || bad="$bad, missing $i"; done
r=$(osascript -l JavaScript -e '
  const gate = $.NSString.stringWithContentsOfFileEncodingError("journey.html", 4, null).js.match(/<script>(if \(SITE[^<]*)<\/script>/)[1];
  const go = (locked, search) => { let to = ""; new Function("SITE", "location", "URLSearchParams", gate)({ journeyLocked: locked }, { search, replace: (u) => (to = u) }, function (s) { this.has = (k) => s.indexOf(k) > 0; }); return to; };
  go(true, "") === "about.html#journey" && go(undefined, "") === "about.html#journey" && go(true, "?edit") === "" && go(false, "") === "" ? "ok" : "bad"')
[ "$r" = ok ] || bad="$bad, journey lock"
[ -z "$bad" ] && echo PASS || { echo "FAIL: ${bad#, }"; exit 1; }

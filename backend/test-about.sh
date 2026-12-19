#!/bin/sh
# Checks the About page: in every menu, its pictures exist, and the Journey stays locked except for editing.
# Run: sh backend/test-about.sh
cd "$(dirname "$0")/.." || exit 1
bad=""
for f in $(grep -l 'class="floor" href="merch.html"' *.html); do grep -q 'class="floor" href="about.html"' "$f" || bad="$bad, no About link in $f"; done
for i in $(grep -oh 'images/about/[a-z][a-z-]*\.[a-z]*' about.html css/about.css); do [ -f "$i" ] || bad="$bad, missing $i"; done
r=$(osascript -l JavaScript -e '
  const gate = $.NSString.stringWithContentsOfFileEncodingError("journey.html", 4, null).js.match(/<script>(if \(SITE[^<]*)<\/script>/)[1];
  const go = (locked, search) => { let to = ""; new Function("SITE", "location", "URLSearchParams", gate)({ journeyLocked: locked }, { search, replace: (u) => (to = u) }, function (s) { this.has = (k) => s.indexOf(k) > 0; }); return to; };
  go(true, "") === "about.html#journey" && go(undefined, "") === "about.html#journey" && go(true, "?edit") === "" && go(false, "") === "" ? "ok" : "bad"')
[ "$r" = ok ] || bad="$bad, journey lock"
[ -z "$bad" ] && echo PASS || { echo "FAIL: ${bad#, }"; exit 1; }

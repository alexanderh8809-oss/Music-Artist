#!/bin/sh
# Checks the Tour page's fan (js/tour.js): on every possible move, at five screen sizes, each photo fills its slice and nothing jolts.
# Also the city search.
# Run: sh backend/test-tour-motion.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
# every script the Tour page and dashboard share has to at least load
for f in tour cards site grade; do
  osascript -l JavaScript -e 'ObjC.import("Foundation"); function run(a) { new Function($.NSString.stringWithContentsOfFileEncodingError(a[0], 4, null).js); }' "../js/$f.js" >/dev/null || { echo "FAIL: js/$f.js does not load"; exit 1; }
done
# everything shows at once: each stand-in photo has a small copy built in, and nothing waits for the dashboard
osascript -l JavaScript -e 'ObjC.import("Foundation"); function run(a) { const window = {}; a.forEach((f) => new Function("window", $.NSString.stringWithContentsOfFileEncodingError(f, 4, null).js)(window));
  const bare = window.TOUR_PAGE.stops.filter((s) => !window.TOUR_FIRST[s.image]); if (bare.length) throw new Error("run backend/tour-first.sh, no small copy of " + bare.map((s) => s.image)); }' ../content/tourpage.js ../content/tour-first.js >/dev/null || exit 1
grep -q '^  show(saved || window.TOUR_PAGE)' ../js/tour.js || { echo "FAIL: the Tour page waits before showing"; exit 1; }
# a locked photo has to look locked
grep -q 'classList.toggle("is-held", held)' ../js/tour.js && grep -q 'is-held .poster__tags' ../css/tour.css || { echo "FAIL: a locked photo does not show it"; exit 1; }
# "Search your city": the real code, cut out of tour.js
find=$(awk '/const plain =/{on=1} /const asked =/{on=0} /const NICK =/{on=1} /find.addEventListener/{on=0} on' ../js/tour.js)
osascript -l JavaScript -e "const window = { XH: { shows: [{ city: 'Austin, TX' }] } }, box = {}, swap = 0, info = { classList: { remove() {} } }, clearTimeout = () => {}; let said;
const stops = ['New York', 'Paris', 'Bogotá'].map((title) => ({ title })), hold = (i) => (said = i < 0 ? '' : stops[i].title), tell = (s) => (said = '+' + s.title); $find
const bad = Object.entries({ ' paris ': 'Paris', NYC: 'New York', bogota: 'Bogotá', 'Paris, France': 'Paris', austin: '+Austin', 'são paulo': '+São Paulo', '<b>': '+B' }).filter(([q, want]) => { box.value = q; search(); return said !== want; });
box.value = ' , '; if (search()) bad.push('empty'); if (bad.length) throw new Error('city search: ' + bad);" >/dev/null || { echo "FAIL: the city search"; exit 1; }
# the real placement code, cut out of tour.js
code=$(awk '/const bigger =/{on=1} /Everything that moves, as one list/{on=0} on' ../js/tour.js)
osascript -l JavaScript -e "let W, H, ax, ay; $code"'
const photos = [[1206, 658, .54, .35], [1400, 1050, .22, .22], [1050, 1400, .5, .36], [1600, 500, 1, 1], [1050, 1400, .88, .5], [1400, 1050, 0, 0], [1000, 1000, .5, .5]];
const lay = (p) => { const t = p < 0 ? 171 / 7 : 171 * .48 / 6, o = [173.5]; for (let i = 0; i < 7; i++) o.push(o[i] - (i === p ? 171 - t * 6 : t)); return o; };
const exit = (deg) => { const r = deg * Math.PI / 180, x = Math.cos(r), y = Math.sin(r), t = Math.min(x > 1e-6 ? (W - ax) / x : x < -1e-6 ? -ax / x : 1e9, (H - ay) / y); return [ax + x * t, ay + y * t]; };
let gap = 0, jolt = 0;
for ([W, H] of [[979, 836], [390, 570], [700, 560], [1700, 1000], [520, 700]]) {
  const k = Math.min(W / 1040, H * .64 / 664); ax = 500 * k; ay = 520 * k;
  for (let p = -1; p < 7; p++) for (let q = -1; q < 7; q++) photos.forEach(([w, h, fx, fy], i) => {
    const A = lay(p), B = lay(q), path = [];
    for (let n = 0; n <= 400; n++) {
      const a = A[i] + (B[i] - A[i]) * n / 400, b = A[i + 1] + (B[i + 1] - A[i + 1]) * n / 400, [x, y, z] = cover({ w, h, fx, fy }, a, b);
      const now = [x, y, x + w * z, y + h * z], pts = [[ax, ay], exit(a), exit(b)];
      [[0, H], [W, H]].forEach(([X, Y]) => { const c = Math.atan2(Y - ay, X - ax) * 180 / Math.PI; if (c < a && c > b) pts.push([X, Y]); });
      pts.forEach(([X, Y]) => { gap = Math.max(gap, x - X, X - now[2], y - Y, Y - now[3]); });
      path.push(now);
      if (n > 1) now.forEach((v, c) => { jolt = Math.max(jolt, Math.abs(v - 2 * path[n - 1][c] + path[n - 2][c]) / W * 1000); });
    }
  });
}
(gap < 1 && jolt < 0.3 ? "PASS" : "FAIL") + " gap " + gap.toFixed(2) + "px, jolt " + jolt.toFixed(2)'

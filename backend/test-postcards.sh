#!/bin/sh
# Postcards to Xander (Fans page): clean ones go public at once, anything rude or with contact details waits,
# and emails never come out. Also the home page rules from 2026-12-19.
# Run: sh backend/test-postcards.sh   (macOS, no installs needed)
cd "$(dirname "$0")" || exit 1
out=$(osascript -l JavaScript -e "$(cat Code.gs fake-sheet.js)"'
const tabs = { [CARDS]: [CARD_HEAD] }, sent = [];
fakeGoogle(tabs, { NOTIFY_EMAIL: "x@x.test" });
this.MailApp = { sendEmail: (m) => sent.push(m) };
const bad = [], check = (name, ok) => ok || bad.push(name);
const get = () => JSON.parse(doGet({ parameter: { postcards: "1" } }));
const post = (b) => JSON.parse(doPost({ postData: { contents: JSON.stringify({ type: "postcard", visitor: "v" + Math.random(), name: "maya lopez", message: "Your songs got me through finals.", ...b }) } }));
check("empty to start", get().ok && get().cards.length === 0);
check("a clean one goes up", post({ email: "maya@real.test" }).shown === true && get().cards.length === 1);
check("first name only, no email", get().cards[0].name === "Maya" && !JSON.stringify(get()).match(/Lopez|@/));
["call me 917-555-0123", "follow @someone", "go to https://a.test", "see spam.com", "you are shit"].forEach((message) => check("waits: " + message, post({ message }).shown === false));
check("a rude name waits", post({ name: "ass hat" }).shown === false);
check("ordinary numbers are fine", post({ message: "Seen you 3 times since 2024!\nCome to Boston." }).shown === true);
check("only the two clean ones show", get().cards.length === 2 && get().cards[0].text.includes("Boston"));
check("he is told about every one", sent.length === 8 && sent.filter((m) => /waiting/.test(m.subject)).length === 6);
check("no email is fine, a broken one is not", post({ email: "" }).ok && post({ email: "nope" }).error === "fields");
check("too long or empty is refused", post({ message: "x".repeat(501) }).error === "fields" && post({ message: "x".repeat(500) }).ok && post({ message: " " }).error === "fields");
check("no formulas", post({ message: "=IMPORTXML(1)" }).ok && tabs[CARDS].slice(-1)[0][3][0] === "\u0027");
for (let i = 0; i < 5; i++) post({ visitor: "same" });
check("five a day each", post({ visitor: "same" }).error === "many");
const n = tabs[CARDS].length; check("bots are ignored", post({ website: "x" }).ok && tabs[CARDS].length === n);
tabs[CARDS].slice(1).forEach((r) => { r[4] = false; });
onEdit({ range: { getSheet: () => ({ getName: () => CARDS }) } });
check("unticking takes it down at once", get().cards.length === 0);
bad.length ? "FAIL: " + bad.join(", ") : "PASS"')
echo "$out"
cd .. ; fail=0; no() { echo "FAIL: $1"; fail=1; }
[ "$out" = PASS ] || fail=1
grep -q 'everyone can read it' fans.html || no "the form no longer says postcards are public"
[ "$(grep -n 'id="most-played"' index.html | cut -d: -f1)" -lt "$(grep -n 'id="songs"' index.html | cut -d: -f1)" ] || no "TikToks are not right under the opening"
grep -q 'f-scrap: "Nanum Pen Script"' css/message.css && grep -q 'fit(el, size = 4.2' js/message.js || no "the postcard writing is big or wobbly again"
[ "$(grep -o 'MAX = [0-9]*' js/message.js)" = "$(grep -o 'CARD_MAX = [0-9]*' backend/Code.gs | sed 's/CARD_//')" ] && grep -q 'maxlength="500"' fans.html || no "the postcard length limits don't match"
for f in back-long back-newyork back-photo stamp postmark letterbox letterbox-flap; do [ -s images/postcard/$f.webp ] && grep -q "$f.webp" css/message.css js/message.js fans.html || no "the real scan $f is missing from the postcards"; done
grep -q 'class="stamps"' fans.html && ! sed -n '/class="write"/,/class="fans-page"/p' fans.html | grep -q 'btn--hit" type="submit"'  || no "the send button is a plain square again"
grep -q 'await mailing()' js/message.js && grep -q 'unmail()' js/message.js || no "sending a postcard no longer plays, or a failed one doesn't come back"
grep -q 'DanTD' js/message.js || no "the letter box photo lost its credit (CC BY-SA needs it)"
grep -q 'swing(' js/message.js && grep -q 'card__light' fans.html || no "the letter box is a still picture again"
grep -q 'class="next__song"' js/home.js && grep -q 'textContent = "Coming soon"' js/home.js || no "the next song's poster is gone, or shows a date nobody set"
grep -q 'class="board"' index.html && no "the arrival board Xander found bland is back"
grep -q 'places=1' js/globe.js && no "the globe counts site visitors again"
grep -q 'class="globe__open"' merch.html && ! grep -q 'openBtn.hidden' js/globe.js || no "the listening button is gone from the Music page"
# Xander, 2026-12-22: postcards live at the top of Fans, contact is a strip on About, and Contact is out of the menu
grep -q 'class="floor" href="message.html"' *.html && no "Contact is back in the menu"
grep -q 'location.replace("fans.html"' message.html || no "old Contact links don't reach the postcards"
grep -q 'id="contact"' about.html && grep -q 'about.html#contact' js/site.js && grep -q 'id="write"' contact.html && grep -q 'contact.html#write' about.html || no "the contact strip on About doesn't lead anywhere"
# Xander, 2026-12-22 (later): a wall of tiny hanging postcards is the background, one card in front, only real pictures on it
for p in $(grep 'const PICS' js/message.js | grep -oE '"[a-z0-9-]+"' | tr -d '"'); do [ -s "images/wall/$p.webp" ] || no "the wall's picture $p is missing"; done
for f in plaster.webp clip.webp README.txt; do [ -s "images/wall/$f" ] || no "the wall lost $f"; done
[ "$(grep -c 'data-write' fans.html)" = 1 ] || no "the wall needs exactly one main button"
grep -q 'sheet.append(fly)' js/message.js || no "the stamp flies behind the writing window"
# Xander, 2026-12-23: Fans asks for one thing, a postcard, and says up front that it makes you a Founding Fan
sed -n '/id="hang-title"/p' fans.html | grep -q 'become a Founding Fan' || no "the big card doesn't say a postcard makes you a Founding Fan"
grep -q 'await signup({ email: d.email' js/message.js && grep -q ': !joined()) bad.push("email")' js/message.js || no "sending a postcard doesn't sign the fan up"
grep -q 'your Founding Fan number and my new songs' fans.html || no "the form doesn't say the email puts them on the list"
[ "$(sed -n '/<main>/,/<\/main>/p' fans.html | grep '<section' | grep -vc ' hidden')" = 1 ] || no "Fans has more than the postcard wall on it"
grep -rq 'data-fan-send' ./*.html js && no "the site asks fans to send more than a postcard"
grep -q 'content/photos.js' about.html && [ -s content/photos.js ] || no "the photo wall is gone from About"
for p in $(grep -o '^  { src: "[^"]*"' content/photos.js | cut -d'"' -f2); do [ -s "$p" ] || no "the photo wall's $p is missing"; done
[ $fail = 0 ] && echo "PASS: page rules hold"
exit $fail

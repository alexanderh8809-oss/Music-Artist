#!/bin/sh
# Checks tour dates and "Tell me when you come here" in Code.gs: only you can save shows, bad rows drop out,
# each fan counts once per city, and emails never come out without the admin key.
# Run: sh backend/test-shows.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs fake-sheet.js)"'
const props = { ADMIN_KEY: "k" }, tabs = { [SUBS]: [SUB_HEAD], [EVENTS]: [EV_HEAD], [SHARES]: [SHARE_HEAD], [CITIES]: [CITY_HEAD], [NIGHTS]: [NIGHT_HEAD], [INNER]: [INNER_HEAD] };
const ss = fakeGoogle(tabs, props);
Utilities.newBlob = (d) => ({ getBytes: () => unescape(encodeURIComponent(String(d))) });
const bad = [], check = (name, ok) => ok || bad.push(name), asks = () => tabs[CITIES].length - 1;
const get = (p) => JSON.parse(doGet({ parameter: p })), post = (b) => JSON.parse(doPost({ postData: { contents: JSON.stringify(b) } }));

check("never set", get({ shows: "1" }).shows === null);
check("needs the key", !post({ type: "shows", key: "x", shows: [] }).ok && !post({ type: "shows", shows: [] }).ok && !props.SHOWS);
post({ type: "shows", key: "k", shows: [{ date: "2027-05-02", city: " Paris ", venue: "B", tickets: "javascript:alert(1)" }, { date: "2027-03-14", city: "New York, NY", venue: "A", tickets: "https://t.test" },
  { date: "soon", city: "Tokyo" }, { date: "2027-01-01", city: " " }] });
const s = get({ shows: "1" }).shows;
check("soonest first, bad rows dropped", s.map((x) => x.city).join("|") === "New York, NY|Paris");
check("only real ticket links", s[0].tickets === "https://t.test" && s[1].tickets === "");
check("too many is refused, not lost", post({ type: "shows", key: "k", shows: Array(200).fill({ date: "2027-01-01", city: "X".repeat(40), venue: "Y".repeat(80) }) }).error === "long" && get({ shows: "1" }).shows.length === 2);
check("can be emptied", post({ type: "shows", key: "k", shows: [] }).ok && get({ shows: "1" }).shows.length === 0);

check("a stranger is asked to join", post({ type: "city", city: "Paris", visitor: "new" }).error === "join" && post({ type: "city", city: "Paris" }).error === "join" && asks() === 0);
check("joining carries the city", post({ type: "signup", email: "a@a.com", name: "A", visitor: "va", city: "Paris" }).city === true && asks() === 1);
check("plain joining does not", post({ type: "signup", email: "b@b.com", name: "B", visitor: "vb" }).city === false && asks() === 1);
check("one tap once joined", post({ type: "city", city: "Tokyo", visitor: "va" }).ok && asks() === 2);
check("counts once", post({ type: "city", city: "tokyo", visitor: "va" }).ok && asks() === 2);
post({ type: "signup", email: "a@a.com", name: "A", visitor: "phone2", city: "Paris" });
check("same fan, second phone", asks() === 2 && post({ type: "signup", email: "a@a.com", name: "A", visitor: "phone2", city: "Seoul" }).city && post({ type: "city", city: "London", visitor: "phone2" }).ok && tabs[CITIES][4][2] === "a@a.com");
post({ type: "city", city: "=HYPERLINK(1)", visitor: "vb" });
check("no formulas", tabs[CITIES][5][1] === "HYPERLINK1" && !post({ type: "city", city: "==", visitor: "vb" }).ok);
post({ type: "city", city: "PARIS", visitor: "vb" });
const c = cityRequests(ss);
check("most wanted first", c[0].name === "Paris" && c[0].emails.join() === "a@a.com,b@b.com");
check("emails need the key", get({ cities: "1" }).error === "key" && !JSON.stringify(get({ shows: "1" })).includes("@"));

// Concert check-in: only with that show s code, only around the show, once per fan
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
post({ type: "shows", key: "k", shows: [{ date: day(0), city: "New York, NY", venue: "A" }, { date: day(9), city: "Paris" }, { date: day(-9), city: "Rome" }] });
check("codes need the key", !JSON.stringify(get({ shows: "1" })).includes("code") && !JSON.stringify(get({ shows: "1", key: "x" })).includes("code"));
const [rome, ny, paris] = get({ shows: "1", key: "k" }).shows.map((x) => x.code), rows = () => tabs[NIGHTS].length - 1;
check("each show has its own code", new Set([rome, ny, paris]).size === 3 && /^[a-z0-9]{5}$/.test(ny));
check("wrong code", post({ type: "attend", night: "zzzzz", visitor: "va" }).error === "code" && post({ type: "attend", visitor: "va" }).error === "code");
check("not before or after", post({ type: "attend", night: paris, visitor: "va" }).error === "closed" && post({ type: "attend", night: rome, visitor: "va" }).error === "closed" && rows() === 0);
check("a known fan is checked in", post({ type: "attend", night: ny, visitor: "va" }).night.city === "New York, NY" && rows() === 1);
check("once", post({ type: "attend", night: ny, visitor: "va" }).ok && rows() === 1);
check("strangers sign up first", post({ type: "attend", night: ny, visitor: "vz" }).error === "join" && post({ type: "signup", email: "z@z.com", name: "zoe", visitor: "vz", night: ny }).night.date === day(0) && rows() === 2 && tabs[NIGHTS][2][3] === "Zoe");
check("a late signup gets nothing", post({ type: "signup", email: "y@y.com", name: "Y", visitor: "vy", night: rome }).night === null && rows() === 2);
check("only their browser gets the list", circle(ss, { fan: 1, visitor: "va" }).nights.length === 1 && circle(ss, { fan: 1, visitor: "vb" }).nights === undefined);
tabs[NIGHTS][1][4] = false;
check("unticking takes it off", circle(ss, { fan: 1, visitor: "va" }).nights.length === 0 && !post({ type: "attend", night: ny, visitor: "va" }).ok);
bad.length ? "FAIL: " + bad.join(", ") : "PASS"'

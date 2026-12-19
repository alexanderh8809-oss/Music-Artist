#!/bin/sh
# Checks saving the Tour page in Code.gs: needs the key, keeps good photos and links only, skips untitled stops, stays under 9 KB.
# Run: sh backend/test-tour.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs)"'
const store = { ADMIN_KEY: "k" }, made = [];
PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => store[k] || null, setProperty: (k, v) => { store[k] = v; } }) };
Utilities = { newBlob: (d) => ({ getBytes: () => unescape(encodeURIComponent(String(d))) }), base64Decode: (s) => s.split(""), formatDate: () => "now" };
Utilities.base64Encode = (b) => b; DriveApp = { getFileById: (i) => ({ getBlob: () => ({ getBytes: () => "bytes of " + i }) }), Access: { ANYONE_WITH_LINK: "link" }, Permission: { VIEW: "view" },
  createFolder: () => ({ getId: () => "folder", createFile: () => ({ getId: () => "id" + "x".repeat(30), setSharing: (a, p) => made.push(a + p) }) }) };
const bad = [], check = (name, ok) => ok || bad.push(name);
check("never set", tour().tour === null);
check("wrong key", !saveTour({ key: "x", tour: { line: "hi" } }).ok && !saveTourPhoto({ key: "x", file: "abc" }).ok && !saveTour({ tour: {} }).ok && !store.TOUR_PAGE && !made.length);
check("empty photo", !saveTourPhoto({ key: "k", file: "" }).ok);
const id = saveTourPhoto({ key: "k", file: "abc" }).id;
check("photo is viewable", made.join() === "linkview");
saveTour({ key: "k", tour: { line: " Hello ", stops: [{ title: "A", image: id, fx: 0.251, fy: 7, link: "https://t.test" }, { title: " ", image: id },
  { title: "B", image: "https://evil.test/x.jpg", link: "javascript:alert(1)" }, { title: "C", image: "images/tour/keys.jpg" }] } });
const t = tour().tour;
check("only serves photos on the page", tourPhoto(id).file === "bytes of " + id && !tourPhoto("y".repeat(30)).ok && !tourPhoto("images/tour/keys.jpg").ok);
check("point to keep in view", t.stops[0].fx === 0.25 && t.stops[0].fy === 0.4 && t.stops[1].fx === 0.5);
check("trims, skips untitled", t.line === "Hello" && t.stops.map((s) => s.title).join("") === "ABC");
check("photos and links", t.stops[0].image === id && t.stops[0].link === "https://t.test" && !t.stops[1].image && !t.stops[1].link && t.stops[2].image === "images/tour/keys.jpg");
const full = (c) => ({ line: c.repeat(999), stops: Array(12).fill({ title: c.repeat(999), sub: c.repeat(999), text: c.repeat(999), image: id, link: "https://" + "a".repeat(999) }) });
check("a full page fits", saveTour({ key: "k", tour: full("a") }).ok && tour().tour.stops.length === 8);
check("too big is refused, not lost", saveTour({ key: "k", tour: full("\u6771") }).error === "long" && tour().tour.line[0] === "a");
bad.length ? "FAIL: " + bad.join(", ") : "PASS"'

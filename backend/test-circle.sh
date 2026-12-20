#!/bin/sh
# Checks invite codes and the Inner Circle in Code.gs: codes change every time and can't be edited, fake friends don't count,
# and the private link only comes out at 3 friends, in the fan's own browser.
# Run: sh backend/test-circle.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs fake-sheet.js)"'
const props = {}, tabs = { [SUBS]: [SUB_HEAD], [EVENTS]: [EV_HEAD], [SHARES]: [SHARE_HEAD], [INNER]: [INNER_HEAD, ["Night Train", "https://x.test/demo"]], [UNLOCK]: [UNLOCK_HEAD] };
const ss = fakeGoogle(tabs, props);
const bad = [], check = (name, ok) => ok || bad.push(name);
const join = (email, visitor, ref, screen) => addSubscriber(ss, { email, visitor, ref, name: visitor, screen, device: "phone", tz: "NY", lang: "en" });
const why = () => tabs[SHARES][tabs[SHARES].length - 1][5], rows = () => tabs[SHARES].length;
const mine = (v = "owner") => circle(ss, { fan: 1, visitor: v });
join("owner@gmail.com", "owner", "", "1x1");

const codes = Array.from({ length: 200 }, () => makeCode(1));
check("a new code each time", new Set(codes).size === 200);
check("every code reads back", codes.every((c) => readCode(c) === 1) && [2, 999, 123456].every((f) => readCode(makeCode(f)) === f));
check("an edited code is refused", codes.every((c) => [...c].every((ch, i) => readCode(c.slice(0, i) + (ch === "a" ? "b" : "a") + c.slice(i + 1)) === 0)));
check("the fan number is not in the code", new Set(codes.map((c) => c.slice(6, 11))).size > 190);

const n = rows();
join("edited@a.com", "edited", codes[0].slice(0, 15) + (codes[0][15] === "a" ? "b" : "a"), "0x0");
check("a fake code credits no one", rows() === n);
join("o.wner+1@gmail.com", "v1", codes[0], "2x2"); check("same inbox", why() === "Same inbox as another fan");
join("a@mailinator.com", "v2", codes[0], "3x3"); check("throwaway", why() === "Throwaway email");
join("old@a.com", "v3", "1", "4x4"); check("old number link", why() === "Old number link");
join("again@a.com", "v3", codes[1], "5x5"); check("same browser", why() === "Same browser as another fan");
const n2 = rows(); join("self@a.com", "owner", codes[1], "5x5"); check("own browser", rows() === n2);
check("none of those count", mine().joins === 0 && mine().title === "_____ _____");

join("f1@a.com", "Maya", codes[2], "6x6"); check("a real friend counts", why() === "" && mine().joins === 1);
join("f1b@a.com", "v6", codes[3], "6x6"); check("same device minutes apart", /Same device/.test(why()) && mine().joins === 1);
join("f2@a.com", "f2", codes[4], "7x0");
check("no link at 2", mine().goal === 3 && mine().joins === 2 && mine().url === "" && mine().title.includes("_"));
join("f5@a.com", "f5", codes[9], "8x8");
check("3 opens it", mine().url === "https://x.test/demo" && mine().title === "Night Train" && mine().friends.includes("Maya"));
check("only in their browser", mine("stranger").url === "" && mine("stranger").friends.length === 0 && mine("").url === "");
tabs[SHARES][tabs[SHARES].length - 1][4] = false;
check("unticking takes it back", mine().joins === 2 && mine().url === "" && wall().shares[1][1] === 2);
check("the card gets the day they joined", Math.abs(mine().since - Date.now()) < 60000);
check("not a fan", circle(ss, { fan: 999 }).ok === false);
bad.length ? "FAIL: " + bad.join(", ") : "PASS"'

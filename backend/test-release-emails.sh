#!/bin/sh
# Checks the release emails in Code.gs: 3 days before and on the day (from 9am New York), each fan once,
# the date can move, "Stop these emails" works, and the day's email limit is respected.
# Run: sh backend/test-release-emails.sh   (macOS, no installs needed; nothing is really sent)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs fake-sheet.js)"'
const props = { ADMIN_KEY: "k" }, tabs = { [SUBS]: [SUB_HEAD], [EVENTS]: [EV_HEAD], [SHARES]: [SHARE_HEAD], [CITIES]: [CITY_HEAD], [NIGHTS]: [NIGHT_HEAD], [MAILS]: [MAIL_HEAD] };
const ss = fakeGoogle(tabs, props), bad = [], check = (name, ok) => ok || bad.push(name);
const post = (b) => JSON.parse(doPost({ postData: { contents: JSON.stringify(b) } })), real = Date;
const at = (t) => { const ms = real.parse(t); Date = class extends real { constructor(...a) { a.length ? super(...a) : super(ms); } static now() { return ms; } }; };
const run = (t) => { at(t); MailApp.sent.length = 0; MailApp.quota = 100; sendReleaseEmails(); return MailApp.sent.map((m) => m.to).join(); };
at("2027-01-20T12:00:00-05:00");
["ann lee", "bo", "cy"].forEach((n, i) => post({ type: "signup", email: "abc"[i] + "@x.com", name: n, visitor: "v" + i }));
post({ type: "signup", email: "bad@x.com", name: "Bad", visitor: "v9" });
const mail = { type: "release", key: "k", id: "r1", title: "Lucia", date: "2027-01-30", link: "https://pre.save/l?a=1&b=2", address: "PO Box 1, New York", api: "https://script.google.com/macros/s/x/exec",
  soon: { subject: "{song} is out {date}", body: "Hi {name},\n{link}" }, out: { subject: "{song} is out", body: "Hi {name}, listen: {link}" } };
check("needs the key", post({ ...mail, key: "x" }).error === "key" && !props.RELEASES);
check("needs link and address", post({ ...mail, link: "" }).error === "fields" && post({ ...mail, address: " " }).error === "fields");
check("nothing before it is on", run("2027-01-27T10:00:00-05:00") === "");
at("2027-01-20T12:00:00-05:00"); MailApp.sent.length = 0;
check("test goes only to me", post({ ...mail, test: true }).ok && MailApp.sent.map((m) => m.to).join() === "me@me.com,me@me.com" && !props.RELEASES);
check("turns on", post(mail).ok);
check("4 days before", run("2027-01-26T10:00:00-05:00") === "");
check("not at night", run("2027-01-27T08:00:00-05:00") === "");
check("3 days before", run("2027-01-27T09:05:00-05:00") === "a@x.com,b@x.com,c@x.com");
const m = MailApp.sent[0];
check("filled in", m.subject === "Lucia is out Saturday, January 30" && m.body.startsWith("Hi Ann,\nhttps://pre.save/l?a=1&b=2") && m.body.includes("PO Box 1") && m.htmlBody.includes("a=1&amp;b=2\">"));
check("once each", run("2027-01-27T10:05:00-05:00") === "" && run("2027-01-28T10:05:00-05:00") === "");
check("bad address given up after 3", tabs[MAILS].filter((r) => r[1] === "bad@x.com" && r[4]).length === 3 && run("2027-01-28T12:00:00-05:00") === "" && tabs[MAILS].length === 7);
const code = m.body.match(/code=(\w+)/)[1], page = (p) => doGet({ parameter: p });
check("opening the link only asks", page({ leave: "a@x.com", code }).includes("yes=1") && !tabs[SUBS][1][12]);
check("cannot stop someone else", page({ leave: "b@x.com", code, yes: "1" }).includes("work") && !tabs[SUBS][2][12]);
check("stops", page({ leave: "a@x.com", code, yes: "1" }).includes("Done") && tabs[SUBS][1][12] === "Yes");
check("moved date waits", post({ ...mail, date: "2027-02-05" }).ok && run("2027-01-30T10:00:00-05:00") === "");
MailApp.sent.length = 0; at("2027-02-05T10:00:00-05:00"); MailApp.quota = 11; sendReleaseEmails();
check("keeps to the daily limit", MailApp.sent.map((x) => x.to).join() === "b@x.com");
check("the rest next day, not the one who left", run("2027-02-06T10:00:00-05:00") === "c@x.com");
check("over after 3 days", run("2027-02-08T10:00:00-05:00") === "" && dueMail("2027-02-05", new Date()) === "");
const s = releaseMail(ss, tabs[SUBS].slice(1));
check("counts", s.fans === 3 && s.sent["r1 soon"] === 3 && s.sent["r1 out"] === 2 && s.on.join() === "r1");
check("joining again turns emails on", post({ type: "signup", email: "a@x.com", name: "Ann", visitor: "v0" }).already && !tabs[SUBS][1][12]);
check("turns off", post({ type: "release", key: "k", id: "r1", off: true }).ok && props.RELEASES === "{}");

// The next song on the site follows Release Engine
at("2027-01-20T12:00:00-05:00");
const next = () => JSON.parse(doGet({ parameter: { next: "1" } })).next, songs = [
  { song: "Secret", release: "2027-04-02T00:00:00-04:00" }, { song: "Lucia", release: "2027-01-29T00:00:00-05:00", url: "https://pre.save/l", listen: "https://open.spotify.com/track/1" }, { song: "Bad", release: "soon" }];
check("never sent", next() === null);
check("next needs the key", post({ type: "next", key: "x", songs }).error === "key" && next() === null);
check("soonest song only", post({ type: "next", key: "k", songs }).ok && next().song === "Lucia" && next().url === "https://pre.save/l" && !JSON.stringify(next()).includes("Secret"));
at("2027-01-29T00:00:01-05:00"); check("out: the link plays it", next().url.includes("spotify"));
at("2027-02-13T00:00:00-05:00"); check("two weeks later, the next one", next().song === "Secret" && next().url === "");
check("no bad links", post({ type: "next", key: "k", songs: [{ song: "X", release: "2027-04-02T00:00:00-04:00", url: "javascript:alert(1)" }] }).ok && next().url === "");
check("nothing planned hides it", post({ type: "next", key: "k", songs: [] }).ok && next().song === "");
// Songs that are out stay on the Music page; Tour is in the menu while a show is coming
const site = () => JSON.parse(doGet({ parameter: { next: "1" } })), rel = (song, release, x) => ({ song, release: release + "T00:00:00-05:00", ...x });
at("2027-12-01T12:00:00-05:00");
post({ type: "next", key: "k", songs: [rel("Two", "2027-06-01", { listen: "https://open.spotify.com/track/2" }), rel("Lucia", "2027-01-29"), rel("Postcards", "2027-12-20", { kind: "EP" }), rel("Secret", "2028-02-01")] });
check("songs that are out, newest first", site().out.map((s) => s.song).join() === "Two,Lucia" && site().out[0].url.includes("spotify"));
check("an EP says so, and later ones stay secret", site().next.song === "Postcards" && site().next.kind === "EP" && !JSON.stringify(site()).includes("Secret"));
post({ type: "next", key: "k", songs: Array.from({ length: 30 }, (_, i) => rel("S" + i, "20" + (10 + i % 17) + "-01-0" + (1 + i % 9))).concat(rel("New", "2027-12-05")) });
check("an old catalogue never pushes out the next song", site().next.song === "New" && site().out.length === 16);
check("no Tour without a show", site().tour === false);
post({ type: "shows", key: "k", shows: [{ date: "2027-12-01", city: "New York", venue: "V" }] }); check("Tour with one", site().tour === true);
at("2027-12-02T12:00:00-05:00"); check("gone the day after", site().tour === false);
bad.length ? "FAIL: " + bad.join(", ") : "PASS"'

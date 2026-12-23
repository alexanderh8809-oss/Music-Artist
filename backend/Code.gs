/* ============================================================
   XANDER HUDSON - website backend (Google Apps Script)

   Lives inside a Google Sheet. It does five jobs:
   1. Saves every mailing-list email to the "Subscribers" tab and
      numbers it. The first 1,000 are Founding Fans, for life.
   2. Saves every visit and click to the "Events" tab.
   3. Saves industry messages to the "Inquiries" tab and emails
      them to you.
   4. Sends the private dashboard (admin.html) its numbers,
      but only when the request carries your admin key. The
      Founding Fans register (names only, never emails) is public.
   5. Counts who fans' share links bring in ("Shares" tab), opens the
      demo fans break open together ("Unlock" tab), and gives a fan the
      secret Inner Circle demo once 3 friends joined ("Inner Circle" tab).
   6. Keeps the lines of the home page's announcement strip, which
      you edit on the dashboard (admin.html).
   8. Keeps the follower numbers shown on the EPK ("socials"): TikTok is sent
      by the My Label app after each sync; the rest you set on the dashboard.
   9. Keeps the words on the EPK that you change on the dashboard ("EPK words").
   10. Keeps the Tour page's photos and words. Photos you upload on the dashboard
      go to the "Tour page photos" folder in your Drive, viewable by link so the site can show them.
   11. Keeps your tour dates, which you edit on the dashboard, and which fans asked
      to hear when you play their city ("City requests" tab).
   12. Keeps the postcards fans write on the Fans page ("Postcards" tab) and shows them there.
   13. Checks fans in at your shows with a QR code ("Concerts" tab), for the back of their Founding Fan card.
   14. Emails the mailing list 3 days before a song comes out and again on release day. You set it up
      in Release Engine (Releases > Fan emails); it checks every hour, and logs to the "Release emails" tab.
   15. Keeps the next song's name, date and link for the home and Music pages. Release Engine sends them on every save.
   7. Takes fan wall uploads ("Send yours" on the home page): the file
      goes to the "Fan wall uploads" folder in your Drive, a row goes to
      the "Submissions" tab, and you get an email.

   Setup steps are in backend/SETUP.md.
   ============================================================ */

const TZ = "America/New_York";
const SUBS = "Subscribers", EVENTS = "Events", INQ = "Inquiries", SHARES = "Shares", UNLOCK = "Unlock", INNER = "Inner Circle", SUBMIT = "Submissions", CITIES = "City requests", CARDS = "Postcards", NIGHTS = "Concerts", MAILS = "Release emails";
// Fan wall uploads. "Posted" is yours to tick once it's on the wall.
const SUBMIT_HEAD = ["Time", "Name or @", "What", "Message", "File", "Link", "Page", "Visitor", "Posted"];
const FOUNDING = 1000; // the first this-many signups are Founding Fans, for life
// Fan # and Founding never change once written. "Show on wall" is a checkbox: untick it to hide a name.
// It ticks itself for normal names; names that look rude start unticked, so tick them only if they're fine.
const SUB_HEAD = ["Time", "Email", "Source", "Page", "Visitor", "How", "Fan #", "Founding", "Wall name", "Show on wall", "Key", "Ref", "Emails off"];
// One row per new person a fan's share link brought: "listen" (opened it) or "join" (joined the list).
// "Counts" is a checkbox on joins: it unticks itself when a join looks faked ("Why not" says why). Tick or untick it to overrule.
const SHARE_HEAD = ["Time", "Fan #", "Visitor", "Kind", "Counts", "Why not", "Friend", "Device"];
// Row 2: the demo only the Inner Circle hears. Its title uncovers a bit per friend; the link stays here until a fan has all 3.
// One row per fan and city: they tapped "Tell me when you come here" on the Tour page.
const CITY_HEAD = ["Time", "City", "Email", "Visitor"];
// One row per fan and show: they scanned that night's QR code. Untick "Counts" to take it off their Founding Fan card.
const NIGHT_HEAD = ["Time", "Show", "Fan #", "Name", "Counts"];
// Postcards fans write on the Fans page. "Show on site" is a checkbox: untick it to take one down.
// It starts unticked when the words look rude or carry a link, handle or number ("Why not" says why).
const CARD_HEAD = ["Time", "Name", "Email", "Message", "Show on site", "Why not", "Page", "Visitor"];
// One row per release email sent (or that failed: "Problem" says why). It's how nobody gets the same one twice.
const MAIL_HEAD = ["Time", "Email", "Song", "Which", "Problem"];
const INNER_HEAD = ["Demo title", "Private link"];
const CIRCLE = 3; // friends who must join through a fan's links
// Row 2: the demo fans break open by sharing. Preview plays for everyone; the full link stays secret until the goal.
const UNLOCK_HEAD = ["Song", "Goal", "Full track link", "Preview clip", "Counting from"];
const INQ_HEAD = ["Time", "Name", "Company", "Role", "Email", "Phone", "About", "Message", "Page", "Source", "Visitor"];
const EV_HEAD = ["Time", "Visitor", "Session", "Event", "Page", "Source", "Referrer", "Detail", "Device", "Timezone", "Language", "Screen"];

/* Run this from the editor (Run > setup) once, and again after pasting a new version.
   It makes the tabs and your admin key, and numbers anyone who joined before fan numbers existed. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [[SUBS, SUB_HEAD], [EVENTS, EV_HEAD], [INQ, INQ_HEAD], [SHARES, SHARE_HEAD], [UNLOCK, UNLOCK_HEAD], [INNER, INNER_HEAD], [SUBMIT, SUBMIT_HEAD], [CITIES, CITY_HEAD], [MAILS, MAIL_HEAD]].forEach(([name, head]) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold");
    sh.setFrozenRows(1);
  });
  const subs = ss.getSheetByName(SUBS), n = subs.getLastRow() - 1;
  if (n > 0) {
    const range = subs.getRange(2, 7, n, 2), vals = range.getValues();
    vals.forEach((v, i) => { if (!v[0]) { v[0] = i + 1; v[1] = i + 1 <= FOUNDING ? "Yes" : "No"; } });
    range.setValues(vals);
  }
  // "Show on wall" becomes a checkbox; old Yes/No/blank values carry over
  if (n > 0) {
    const show = subs.getRange(2, 10, n, 1), names = subs.getRange(2, 9, n, 1).getValues();
    const vals = show.getValues().map((v, i) => [!!names[i][0] && String(v[0]).toLowerCase() !== "no" && v[0] !== false]);
    show.insertCheckboxes().setValues(vals);
  }
  MailApp.getRemainingDailyQuota(); // asks for permission to email you industry messages
  uploadFolder(); // asks for permission to save fan uploads to your Drive
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "sendReleaseEmails")) {
    ScriptApp.newTrigger("sendReleaseEmails").timeBased().everyHours(1).create();
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_KEY")) props.setProperty("ADMIN_KEY", Utilities.getUuid().replace(/-/g, "").slice(0, 20));
  Logger.log("Your admin key (paste it into the dashboard): " + props.getProperty("ADMIN_KEY"));
}

/* ---------- Writes from the website ---------- */
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (body.type === "signup") return json(addSubscriber(ss, body));
    if (body.type === "wall") return json(signWall(ss, body));
    if (body.type === "postcard") return json(addPostcard(ss, body));
    if (body.type === "inquiry") return json(addInquiry(ss, body));
    if (body.type === "fanwall") return json(addSubmission(ss, body));
    if (body.type === "ref") return json(addRef(ss, body));
    if (body.type === "circle") return json(circle(ss, body));
    if (body.type === "announcements") return json(saveAnnouncements(body));
    if (body.type === "socials") return json(saveSocials(body));
    if (body.type === "epkwords") return json(saveEpkWords(body));
    if (body.type === "tourphoto") return json(saveTourPhoto(body));
    if (body.type === "tour") return json(saveTour(body));
    if (body.type === "shows") return json(saveShows(body));
    if (body.type === "city") return json(wantCity(ss, body));
    if (body.type === "next") return json(saveNext(body));
    if (body.type === "release") return json(saveRelease(body));
    if (body.type === "attend") return json(attend(ss, body));
    if (body.type === "events" && Array.isArray(body.events)) {
      const rows = body.events.slice(0, 50).map(eventRow);
      if (rows.length) {
        const sh = ss.getSheetByName(EVENTS);
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, EV_HEAD.length).setValues(rows);
      }
      return json({ ok: true, saved: rows.length });
    }
    return json({ ok: false });
  } finally { lock.releaseLock(); }
}

const clip = (v, n) => String(v == null ? "" : v).slice(0, n);

function addSubscriber(ss, b) {
  const email = clip(b.email, 120).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "email" };
  const sh = ss.getSheetByName(SUBS);
  const dupe = sh.getRange("B:B").createTextFinder(email).matchEntireCell(true).findNext();
  if (dupe) {
    sh.getRange(dupe.getRow(), 13).setValue(""); // joining again turns their emails back on
    const fan = Number(sh.getRange(dupe.getRow(), 7).getValue()) || dupe.getRow() - 1;
    return { ok: true, already: true, fan, founding: fan <= FOUNDING, city: addCity(ss, b.city, email, b.visitor), night: addNight(ss, b.night, fan) };
  }
  // numbered in the order they joined; under the lock, so no two people get the same number
  const fan = sh.getLastRow(), founding = fan <= FOUNDING;
  const key = Utilities.getUuid().replace(/-/g, "");
  const ref = referrer(sh, b.ref, b.visitor), name = cleanName(b.name);
  const shares = ss.getSheetByName(SHARES), device = [b.device, b.screen, b.tz, b.lang].map((v) => clip(v, 40)).join(" ");
  // checked before this person's own row is added
  const why = ref ? whyNot({ email, visitor: clip(b.visitor, 40), device, ref, code: b.ref }, rowsOf(sh), rowsOf(shares), Date.now()) : "";
  // the name they typed goes straight onto the wall, unless it looks rude; untick "Show on wall" to hide it
  sh.appendRow([new Date(), email, clip(b.source, 40), clip(b.page, 80), clip(b.visitor, 40), clip(b.how, 20),
    fan, founding ? "Yes" : "No", name, "", key, ref || ""]);
  sh.getRange(sh.getLastRow(), 10).insertCheckboxes().setValue(!!name && !rude(name));
  if (ref) {
    shares.appendRow([new Date(), ref, clip(b.visitor, 40), "join", "", why, name, device]);
    shares.getRange(shares.getLastRow(), 5).insertCheckboxes().setValue(!why);
    CacheService.getScriptCache().remove("wall");
  }
  if (founding) CacheService.getScriptCache().remove("wall");
  // the signup also counts as an event, so the dashboard can see where it happened
  const ev = ss.getSheetByName(EVENTS);
  ev.appendRow(eventRow({ event: "join_list", visitor: b.visitor, session: b.session, page: b.page, source: b.source, detail: b.how }));
  return { ok: true, fan, founding, key: founding ? key : "", named: !!name, city: addCity(ss, b.city, email, b.visitor), night: addNight(ss, b.night, fan) };
}

const rowsOf = (sh) => (sh ? sh.getDataRange().getValues().slice(1) : []);

/* ---------- Invite codes ----------
   Every share gets a new 16-character code: 6 random + 5 for the fan's number, scrambled + 5 signature.
   Only this script holds the secret, so a code can't be guessed, edited or pointed at another fan. */
const B36 = Math.pow(36, 5);
const to36 = (n) => ("0000" + n.toString(36)).slice(-5);
function mac(text) { // a number below 36^5 that only the secret can produce
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty("INVITE_SECRET");
  if (!secret) { secret = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("INVITE_SECRET", secret); }
  return Utilities.computeHmacSha256Signature(text, secret).slice(0, 6).reduce((n, b) => n * 256 + (b & 255), 0) % B36;
}
function makeCode(fan) {
  const salt = ("000000" + parseInt(Utilities.getUuid().replace(/-/g, "").slice(0, 12), 16).toString(36)).slice(-6);
  const body = salt + to36((fan + mac("fan" + salt)) % B36);
  return body + to36(mac("sign" + body));
}
function readCode(code) { // the fan #, or 0 if it isn't one of ours
  if (!/^[a-z0-9]{16}$/.test(code)) return 0;
  const salt = code.slice(0, 6), body = code.slice(0, 11);
  if (to36(mac("sign" + body)) !== code.slice(11)) return 0;
  return (parseInt(code.slice(6, 11), 36) - mac("fan" + salt) + B36) % B36;
}
const oldLink = (ref) => /^\d{1,7}$/.test(String(ref)); // the first links, ?ref=42: anyone can type one

/* The fan # a share link credits, or 0: it must be a real fan, and not the fan's own browser. */
function referrer(subs, ref, visitor) {
  const fan = oldLink(ref) ? Number(ref) : readCode(clip(ref, 20));
  if (!Number.isInteger(fan) || fan < 1 || fan > subs.getLastRow() - 1) return 0;
  return String(subs.getRange(fan + 1, 5).getValue()) === String(visitor) ? 0 : fan;
}

/* Why a join shouldn't count toward the Inner Circle, or "" if it looks like a real friend.
   It's still saved with the box unticked, so you can overrule it.
   shortcut: someone with five real inboxes on different devices still gets through; emailing a confirm link would stop that. */
const THROWAWAY = /(^|\.)(mailinator|guerrillamail|sharklasers|yopmail|temp-?mail|tempmailo|10minutemail|throwaway|trashmail|getnada|maildrop|dispostable|fakeinbox|moakt|mohmal|emailondeck|mail\.tm|mintemail|discard\.email)(\.|$)/;
const inbox = (email) => { // me+1@gmail.com and m.e@gmail.com are the same inbox as me@gmail.com
  const [user, host] = String(email).toLowerCase().split("@"), plain = user.split("+")[0];
  return /^(gmail|googlemail)\.com$/.test(host) ? plain.replace(/\./g, "") + "@gmail.com" : plain + "@" + host;
};
function whyNot(j, subs, shares, now) {
  if (oldLink(j.code)) return "Old number link";
  if (THROWAWAY.test(j.email.split("@")[1])) return "Throwaway email";
  if (subs.some((r) => inbox(r[1]) === inbox(j.email))) return "Same inbox as another fan";
  if (!j.visitor || subs.some((r) => String(r[4]) === j.visitor)) return "Same browser as another fan";
  if (shares.some((r) => Number(r[1]) === j.ref && r[3] === "join" && r[7] === j.device && now - new Date(r[0]).getTime() < 15 * 6e4)) return "Same device as their last friend, minutes apart";
  return "";
}

/* One fan's Inner Circle: friends in so far, fresh invite codes, the demo title uncovered a bit per friend.
   Friends' names and the private link only go to the browser that fan joined with. */
function circle(ss, b) {
  const subs = ss.getSheetByName(SUBS), fan = Number(b.fan);
  if (!Number.isInteger(fan) || fan < 1 || fan > subs.getLastRow() - 1) return { ok: false };
  const joins = rowsOf(ss.getSheetByName(SHARES)).filter((r) => Number(r[1]) === fan && r[3] === "join" && r[4] !== false);
  const me = clip(b.visitor, 40), mine = !!me && String(subs.getRange(fan + 1, 5).getValue()) === me;
  const demo = rowsOf(ss.getSheetByName(INNER))[0] || [], n = joins.length;
  return {
    ok: true, goal: CIRCLE, joins: n, nights: mine ? nightsOf(ss, fan) : undefined, since: new Date(subs.getRange(fan + 1, 1).getValue()).getTime() || 0, mine, title: cover(String(demo[0] || ""), n),
    friends: mine ? joins.map((r) => String(r[6] || "")).filter((f) => f && !rude(f)).slice(0, 20) : [],
    url: mine && n >= CIRCLE && /^https:\/\//.test(demo[1]) ? String(demo[1]) : "",
    codes: Array.from({ length: 6 }, () => makeCode(fan))
  };
}
/* Letters still hidden come out as "_", a third fewer with each friend. */
const cover = (title, n) => title.split("").map((c, i) => (c === " " || (i * 2) % CIRCLE < n ? c : "_")).join("");

/* Someone opened a fan's share link. It counts once per browser, and only for a browser
   the site has never seen before, so reopening your own link doesn't add up.
   shortcut: a private window looks like a new browser; the "join" count is the one that can't be faked cheaply. */
function addRef(ss, b) {
  const visitor = clip(b.visitor, 40);
  if (!/^[a-z0-9]{6,20}$/.test(visitor)) return { ok: false };
  const fan = referrer(ss.getSheetByName(SUBS), b.ref, visitor);
  if (!fan) return { ok: false };
  const seen = (name, col) => ss.getSheetByName(name).getRange(col + ":" + col).createTextFinder(visitor).matchEntireCell(true).findNext();
  if (seen(EVENTS, "B") || seen(SHARES, "C")) return { ok: false, error: "seen" };
  ss.getSheetByName(SHARES).appendRow([new Date(), fan, visitor, "listen"]);
  CacheService.getScriptCache().remove("wall");
  return { ok: true };
}

/* A Founding Fan puts a name in the register. The key came back with their signup,
   so only the browser that joined can name that line. */
/* Names that look rude start hidden. Long words are caught anywhere in the name (also with 0/1/3/4/5/@/$ for letters);
   short ones only as a whole word, so "Cassandra" or "Titus" still show. Add words to either list. */
const RUDE_ANY = ["fuck", "shit", "bitch", "cunt", "dick", "cock", "pussy", "nigg", "fagg", "whore", "slut", "penis", "vagina",
  "porn", "rape", "nazi", "hitler", "retard", "wank", "twat", "boob", "dildo", "anal", "jizz", "kkk"];
const RUDE_WORD = ["ass", "cum", "fag", "tit", "tits", "sex", "hoe", "fap", "nut", "poop", "pee", "butt"];
function rude(name) {
  const t = String(name).toLowerCase().replace(/[0134@5$]/g, (c) => ({ 0: "o", 1: "i", 3: "e", 4: "a", "@": "a", 5: "s", $: "s" })[c]);
  // each word, plus spaced-out letters joined ("f u c k"), each also with repeats cut ("fuuuck")
  const words = t.replace(/\b([a-z])[^a-z]+(?=[a-z]\b)/g, "$1").split(/[^a-z]+/).filter(Boolean);
  const forms = words.concat(words.map((w) => w.replace(/(.)\1+/g, "$1")));
  return forms.some((w) => RUDE_WORD.includes(w) || RUDE_ANY.some((r) => w.includes(r)));
}
const shown = (v) => v === true || String(v).toLowerCase() === "yes";

/* Ticking or unticking "Show on wall" (or "Counts" on the Shares tab) updates the site right away (no two-minute wait). */
function onEdit(e) {
  if (e && e.range.getSheet().getName() === CARDS) CacheService.getScriptCache().remove("cards");
  if (e && e.range.getSheet().getName() === SHARES) CacheService.getScriptCache().remove("wall");
  if (e && e.range.getSheet().getName() === SUBS && e.range.getColumn() <= 10 && e.range.getLastColumn() >= 9) CacheService.getScriptCache().remove("wall");
}

const cleanName = (v) => titleCase(clip(v, 40).replace(/[^\p{L}\p{N} @._'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24));
/* "xander hudson" / "XANDER HUDSON" -> "Xander Hudson", "mary-jane o'brien" -> "Mary-Jane O'Brien".
   Mixed case they chose ("McDonald", "DeShawn") keeps its capitals, and every name starts with one. @handles stay as typed.
   js/site.js has the same rule for the sign-up forms. */
const titleCase = (name) => String(name).split(" ").map((w) =>
  w[0] === "@" ? w
    : (w !== w.toLowerCase() && w !== w.toUpperCase() ? w : w.toLowerCase()).replace(/(^|[-'])(\p{L})/gu, (m, a, c) => a + c.toUpperCase())).join(" ");

function signWall(ss, b) {
  const name = cleanName(b.name);
  const key = clip(b.key, 40);
  if (!name || !/^[0-9a-f]{32}$/.test(key)) return { ok: false };
  const sh = ss.getSheetByName(SUBS);
  const hit = sh.getRange("K:K").createTextFinder(key).matchEntireCell(true).findNext();
  if (!hit || sh.getRange(hit.getRow(), 8).getValue() !== "Yes") return { ok: false };
  sh.getRange(hit.getRow(), 9).setValue(name);
  sh.getRange(hit.getRow(), 10).insertCheckboxes().setValue(!rude(name));
  CacheService.getScriptCache().remove("wall");
  return { ok: true, name };
}

/* A message from the Industry page: saved to the sheet and emailed to you, with Reply going to them. */
function addInquiry(ss, b) {
  if (b.website) return { ok: true }; // the hidden field only bots fill in
  const email = clip(b.email, 120).trim();
  const f = { name: clip(b.name, 80).trim(), company: clip(b.company, 100).trim(), role: clip(b.role, 60).trim(), email,
    phone: clip(b.phone, 40).trim(), about: clip(b.about, 40), message: clip(b.message, 4000).trim() };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !f.name || f.message.length < 2) return { ok: false, error: "fields" };
  ss.getSheetByName(INQ).appendRow([new Date(), f.name, f.company, f.role, f.email, f.phone, f.about, f.message,
    clip(b.page, 80), clip(b.source, 40), clip(b.visitor, 40)]);
  ss.getSheetByName(EVENTS).appendRow(eventRow({ event: "industry_inquiry", visitor: b.visitor, session: b.session, page: b.page, source: b.source, detail: f.about }));
  try {
    const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL") || Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({
      to, replyTo: email,
      subject: "Industry inquiry: " + (f.about || "General") + " from " + (f.company || f.name),
      body: [f.name + (f.role ? ", " + f.role : "") + (f.company ? ", " + f.company : ""), email + (f.phone ? " / " + f.phone : ""),
        "About: " + (f.about || "General"), "", f.message, "", "Sent from the Industry page of your website. Reply to this email to answer them."].join("\n")
    });
  } catch (err) { /* it's still in the Inquiries tab */ }
  return { ok: true };
}

/* ---------- Postcards to Xander (Fans page) ----------
   Public: first name, words and day. The email never leaves the Sheet. */
const CARD_MAX = 500;
const plain = (v) => (/^[=+@-]/.test(v) ? "'" + v : v); // a cell starting like this would run as a formula
function cardTab(ss) {
  const sh = ss.getSheetByName(CARDS) || ss.insertSheet(CARDS);
  if (!sh.getLastRow()) sh.appendRow(CARD_HEAD);
  return sh;
}
function holdCard(name, message) { // why it waits for you, or ""
  if (rude(name) || rude(message)) return "Might be rude";
  if (/@|https?:|www\.|\w\.[a-z]{2,}(\/|\b)|\d([\s().-]*\d){6,}/i.test(name + " " + message)) return "Has a link, handle or number";
  return "";
}
function addPostcard(ss, b) {
  if (b.website) return { ok: true, shown: false }; // the hidden field only bots fill in
  const name = cleanName(b.name), email = clip(b.email, 120).trim(), visitor = clip(b.visitor, 40);
  const message = clip(b.message, 2000).replace(/\s*\n\s*/g, "\n").trim();
  if (!name || message.length < 2 || message.length > CARD_MAX || !visitor || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { ok: false, error: "fields" };
  const sh = cardTab(ss);
  if (rowsOf(sh).filter((r) => String(r[7]) === visitor && Date.now() - new Date(r[0]).getTime() < 864e5).length >= 5) return { ok: false, error: "many" };
  const why = holdCard(name, message);
  sh.appendRow([new Date(), plain(name), plain(email), plain(message), "", why, clip(b.page, 80), visitor]);
  sh.getRange(sh.getLastRow(), 5).insertCheckboxes().setValue(!why);
  CacheService.getScriptCache().remove("cards");
  try {
    const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL") || Session.getEffectiveUser().getEmail();
    const mail = { to, subject: (why ? "Postcard waiting for you: " : "New postcard from ") + name,
      body: [message, "", name + (email ? " / " + email : ""), "",
        why ? "It's not on the site yet: " + why.toLowerCase() + ". Tick \"Show on site\" in the Postcards tab to put it up." : "It's on your Fans page now. Untick \"Show on site\" in the Postcards tab to take it down."].join("\n") };
    if (email) mail.replyTo = email;
    MailApp.sendEmail(mail);
  } catch (err) { /* it's still in the Postcards tab */ }
  return { ok: true, shown: !why };
}
function postcards() {
  const cache = CacheService.getScriptCache(), hit = cache.get("cards");
  if (hit) return JSON.parse(hit);
  const rows = rowsOf(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CARDS)).filter((r) => r[4] === true && r[3]);
  const out = { ok: true, cards: rows.slice(-60).reverse().map((r) => ({ name: String(r[1]).split(" ")[0], text: String(r[3]), date: new Date(r[0]).toISOString() })) };
  cache.put("cards", JSON.stringify(out), 120);
  return out;
}

/* A Drive folder, made the first time and remembered in Script Properties. */
function driveFolder(prop, name) {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty(prop);
  if (id) try { return DriveApp.getFolderById(id); } catch (err) { /* deleted: make a new one */ }
  const f = DriveApp.createFolder(name);
  props.setProperty(prop, f.getId());
  return f;
}
const uploadFolder = () => driveFolder("UPLOAD_FOLDER", "Fan wall uploads");

/* "Send yours" on the home page: a selfie, drawing, video, cover or comment for the fan wall. */
function addSubmission(ss, b) {
  if (b.website) return { ok: true }; // the hidden field only bots fill in
  const name = clip(b.name, 60).trim(), what = clip(b.what, 30), message = clip(b.message, 2000).trim(), link = clip(b.link, 300).trim();
  if (!name || (!b.file && !link)) return { ok: false, error: "fields" };
  let url = "";
  if (b.file) {
    const type = clip(b.mime, 80);
    if (!/^(image|video|audio)\//.test(type)) return { ok: false, error: "type" };
    const bytes = Utilities.base64Decode(String(b.file));
    if (bytes.length > 30 * 1024 * 1024) return { ok: false, error: "size" };
    const stamp = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HHmm");
    const file = uploadFolder().createFile(Utilities.newBlob(bytes, type, `${stamp} ${name.replace(/[\\/:*?"<>|]/g, "")} - ${clip(b.filename, 80)}`));
    url = file.getUrl();
  }
  const sh = ss.getSheetByName(SUBMIT);
  sh.appendRow([new Date(), name, what, message, url, link, clip(b.page, 80), clip(b.visitor, 40), false]);
  sh.getRange(sh.getLastRow(), 9).insertCheckboxes();
  try {
    const to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL") || Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({ to, subject: "Fan wall: " + (what || "something") + " from " + name,
      body: [name + " sent " + (what || "something") + " for the fan wall.", "", message || "(no message)", "", url ? "File: " + url : "", link ? "Link: " + link : "",
        "", "It's in the Submissions tab too. Add it to content/fanwall.js to put it up."].join("\n") });
  } catch (err) { /* it's still in the Submissions tab */ }
  return { ok: true };
}

/* The Founding Fans register: line numbers and names only, never emails.
   Also each fan's share counts ({ "42": [listeners, joins] }) and the demo unlock. Cached for two minutes. */
function wall() {
  const cache = CacheService.getScriptCache(), hit = cache.get("wall");
  if (hit) return JSON.parse(hit);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rows = ss.getSheetByName(SUBS).getDataRange().getValues().slice(1);
  const shareSheet = ss.getSheetByName(SHARES), unlockSheet = ss.getSheetByName(UNLOCK);
  const shareRows = shareSheet ? shareSheet.getDataRange().getValues().slice(1) : [];
  const shares = {};
  shareRows.forEach((r) => { const s = (shares[r[1]] = shares[r[1]] || [0, 0]); if (r[4] !== false) s[r[3] === "join" ? 1 : 0]++; });
  let unlock = null;
  const u = unlockSheet && unlockSheet.getLastRow() >= 2 ? unlockSheet.getRange(2, 1, 1, 5).getValues()[0] : [];
  const https = (v) => (/^https:\/\//.test(v) ? String(v) : "");
  if (u[0] && Number(u[1]) > 0) {
    const from = u[4] instanceof Date ? u[4] : new Date(0), goal = Number(u[1]);
    // every new person any fan's link brought counts once, whether they only listened or also joined
    const total = new Set(shareRows.filter((r) => r[0] >= from && r[4] !== false).map((r) => r[2])).size;
    unlock = { song: String(u[0]), goal, total, preview: https(u[3]) || String(u[3] || "").replace(/^\/+/, ""), url: total >= goal ? https(u[2]) : "" };
  }
  const out = {
    ok: true, limit: FOUNDING, taken: Math.min(rows.length, FOUNDING),
    names: rows.filter((r) => r[7] === "Yes" && r[8] && shown(r[9])).map((r) => ({ n: Number(r[6]), name: titleCase(r[8]) })),
    shares, unlock
  };
  cache.put("wall", JSON.stringify(out), 120);
  return out;
}

function eventRow(x) {
  return [new Date(), clip(x.visitor, 40), clip(x.session, 40), clip(x.event, 40), clip(x.page, 80), clip(x.source, 40),
    clip(x.referrer, 80), clip(x.detail, 120), clip(x.device, 12), clip(x.tz, 40), clip(x.lang, 12), clip(x.screen, 12)];
}

/* ---------- The home page's announcement strip ---------- */
// Saved in Script Properties. null = never set (the site uses content/config.js); [] = strip hidden.
function announcements() {
  const raw = PropertiesService.getScriptProperties().getProperty("ANNOUNCEMENTS");
  return { ok: true, lines: raw ? JSON.parse(raw) : null };
}
function saveAnnouncements(b) {
  const props = PropertiesService.getScriptProperties();
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 8)
    .map((l) => ({ text: clip(l && l.text, 80).trim(), link: clip(l && l.link, 300).trim() }))
    .filter((l) => l.text);
  props.setProperty("ANNOUNCEMENTS", JSON.stringify(lines));
  return { ok: true, lines };
}

/* ---------- Follower numbers for the EPK ---------- */
// { tiktok, spotify, instagram, youtube, at }: whole numbers. Saved in Script Properties.
const SOCIALS = ["tiktok", "spotify", "instagram", "youtube"];
function socials() {
  const raw = PropertiesService.getScriptProperties().getProperty("SOCIALS");
  return { ok: true, socials: raw ? JSON.parse(raw) : {} };
}
function saveSocials(b) {
  const props = PropertiesService.getScriptProperties();
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const cur = socials().socials, given = b.socials || {};
  SOCIALS.forEach((k) => {
    if (given[k] === undefined || given[k] === null || given[k] === "") return;
    const n = Number(String(given[k]).replace(/[^0-9.]/g, ""));
    if (isFinite(n) && n >= 0) cur[k] = Math.round(n);
  });
  cur.at = new Date().toISOString();
  props.setProperty("SOCIALS", JSON.stringify(cur));
  return { ok: true, socials: cur };
}

/* ---------- The words on the EPK ---------- */
// Only boxes you changed are kept; a blank box goes back to what's printed on the design.
// Each gets its own longest length, so the whole set fits in one Script Property (9 KB).
const EPK_WORDS = { bio: 1400, highlights: 500, song1: 60, song2: 60, handle: 40, site: 60, email: 80, manager: 80,
  hMusic: 30, hBio: 30, hSocials: 30, hLive: 30, hHighlights: 30, hPlaylists: 30 };
function epkWords() {
  const raw = PropertiesService.getScriptProperties().getProperty("EPK_WORDS");
  return { ok: true, words: raw ? JSON.parse(raw) : {} };
}
function saveEpkWords(b) {
  const props = PropertiesService.getScriptProperties();
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const given = b.words || {}, words = {};
  Object.keys(EPK_WORDS).forEach((k) => { const t = clip(given[k], EPK_WORDS[k]).trim(); if (t) words[k] = t; });
  props.setProperty("EPK_WORDS", JSON.stringify(words));
  return { ok: true, words };
}

/* ---------- The Tour page ---------- */
// { line, stops: [{ image, fx, fy, title, sub, text, link }] }. fx, fy: the point to keep in view, 0 to 1. image is a Drive id from saveTourPhoto, or a file on the site.
// null = never set (the site uses content/tourpage.js). Lengths keep it all inside one Script Property (9 KB).
function tour() {
  const raw = PropertiesService.getScriptProperties().getProperty("TOUR_PAGE");
  return { ok: true, tour: raw ? JSON.parse(raw) : null };
}
const part = (v, usual) => (typeof v === "number" && v >= 0 && v <= 1 ? Math.round(v * 100) / 100 : usual);
function saveTour(b) {
  const props = PropertiesService.getScriptProperties();
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const given = b.tour || {};
  const page = { line: clip(given.line, 160).trim(), stops: (Array.isArray(given.stops) ? given.stops : []).slice(0, 8).map((s) => ({
    image: /^([\w-]{20,80}|images\/[\w .\/-]{1,80})$/.test(s.image) ? s.image : "",
    fx: part(s.fx, 0.5), fy: part(s.fy, 0.4), title: clip(s.title, 24).trim(), sub: clip(s.sub, 60).trim(), text: clip(s.text, 220).trim(),
    link: /^https?:\/\//.test(s.link) ? clip(s.link, 200).trim() : ""
  })).filter((s) => s.title) };
  const raw = JSON.stringify(page);
  if (Utilities.newBlob(raw).getBytes().length > 9000) return { ok: false, error: "long" };
  props.setProperty("TOUR_PAGE", raw);
  return { ok: true, tour: page };
}
/* A photo on the Tour page, for when Google Drive won't hand it straight to the site. Only ones that are on the page. */
function tourPhoto(id) {
  const t = tour().tour;
  if (!t || /\//.test(id) || !t.stops.some((s) => s.image === id)) return { ok: false };
  return { ok: true, file: Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()) };
}
/* One photo from the dashboard, already graded there. Returns its Drive id; saveTour puts it on the page. */
function saveTourPhoto(b) {
  if (!b.key || b.key !== PropertiesService.getScriptProperties().getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const bytes = Utilities.base64Decode(String(b.file || ""));
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) return { ok: false, error: "size" };
  const stamp = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HHmmss");
  const file = driveFolder("TOUR_FOLDER", "Tour page photos").createFile(Utilities.newBlob(bytes, "image/jpeg", stamp + ".jpg"));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // the website has to be able to show it
  return { ok: true, id: file.getId() };
}

/* ---------- Tour dates ---------- */
// [{ date: "2027-03-14", city, venue, tickets }], soonest first. null = never set (the site uses content/tour.js).
// The site hides a show once its day has passed.
function shows(key) { // the check-in codes only come with the admin key
  const props = PropertiesService.getScriptProperties(), raw = props.getProperty("SHOWS"), admin = props.getProperty("ADMIN_KEY");
  return { ok: true, shows: raw ? JSON.parse(raw).map((s) => (admin && key === admin ? { ...s, code: nightCode(s) } : s)) : null };
}
function saveShows(b) {
  const props = PropertiesService.getScriptProperties();
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const list = (Array.isArray(b.shows) ? b.shows : []).map((s) => ({
    date: /^\d{4}-\d\d-\d\d$/.test(s.date) ? s.date : "", city: clip(s.city, 40).trim(), venue: clip(s.venue, 80).trim(),
    tickets: /^https?:\/\//.test(s.tickets) ? clip(s.tickets, 300).trim() : ""
  })).filter((s) => s.date && s.city).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
  const raw = JSON.stringify(list);
  if (Utilities.newBlob(raw).getBytes().length > 9000) return { ok: false, error: "long" }; // one Script Property holds 9 KB
  props.setProperty("SHOWS", raw);
  return shows(b.key);
}

/* ---------- Concerts: each show has a QR code to put up that night. Scanning it engraves the show on the fan's card. ---------- */
// The code comes from the date and city, so changing either makes a new one.
const nightCode = (s) => to36(mac("night" + s.date + s.city.toLowerCase()));
function nightTab(ss) {
  const sh = ss.getSheetByName(NIGHTS) || ss.insertSheet(NIGHTS);
  if (!sh.getLastRow()) sh.appendRow(NIGHT_HEAD);
  return sh;
}
/* The show a code opens, or null. Only around the show: from midnight UTC on its date for 36 hours, which covers
   an evening anywhere from Tokyo to Los Angeles.
   shortcut: someone at the show can text the code to a friend that same night; untick them on the Concerts tab. */
function tonight(code, now) {
  if (!/^[a-z0-9]{5}$/.test(String(code))) return null;
  const s = (shows().shows || []).find((x) => nightCode(x) === code);
  if (!s) return null;
  const from = Date.parse(s.date + "T00:00:00Z");
  return { show: s, open: now >= from && now < from + 36 * 36e5 };
}
function addNight(ss, code, fan) { // { date, city } once it's saved, else null
  const t = tonight(code, Date.now());
  if (!t || !t.open) return null;
  const sh = nightTab(ss), label = [t.show.date, t.show.city, t.show.venue].join(" · "), old = rowsOf(sh).find((r) => Number(r[2]) === fan && String(r[1]).startsWith(t.show.date + " · " + t.show.city + " · "));
  if (old) return old[4] === false ? null : { date: t.show.date, city: t.show.city };
  sh.appendRow([new Date(), label, fan, ss.getSheetByName(SUBS).getRange(fan + 1, 9).getValue(), ""]);
  sh.getRange(sh.getLastRow(), 5).insertCheckboxes().setValue(true);
  return { date: t.show.date, city: t.show.city };
}
const nightsOf = (ss, fan) => rowsOf(ss.getSheetByName(NIGHTS)).filter((r) => Number(r[2]) === fan && r[4] !== false)
  .map((r) => { const [date, city] = String(r[1]).split(" · "); return { date, city }; }).sort((a, b) => (a.date < b.date ? -1 : 1));
/* Fans are known by their browser. Anyone else gets error "join": the site asks for their email and the signup carries the code. */
function attend(ss, b) {
  const t = tonight(b.night, Date.now());
  if (!t) return { ok: false, error: "code" };
  if (!t.open) return { ok: false, error: "closed" };
  const me = clip(b.visitor, 40), row = me ? rowsOf(ss.getSheetByName(SUBS)).findIndex((r) => String(r[4]) === me) : -1;
  if (row < 0) return { ok: false, error: "join" };
  const night = addNight(ss, b.night, row + 1);
  return night ? { ok: true, night } : { ok: false, error: "code" };
}

/* "Tell me when you come here". Fans already on the list are known by their browser, so it's one tap;
   anyone else gets error "join" and the site asks for their email (the signup then carries the city). */
function cityTab(ss) {
  const sh = ss.getSheetByName(CITIES) || ss.insertSheet(CITIES);
  if (!sh.getLastRow()) sh.appendRow(CITY_HEAD);
  return sh;
}
function wantCity(ss, b) {
  const me = clip(b.visitor, 40), known = (rows, at, email) => { const r = me && rows.find((x) => String(x[at]) === me); return r ? r[email] : ""; };
  const email = known(rowsOf(ss.getSheetByName(SUBS)), 4, 1) || known(rowsOf(cityTab(ss)), 3, 2);
  return email ? { ok: addCity(ss, b.city, email, me) } : { ok: false, error: "join" };
}
function addCity(ss, city, email, visitor) {
  // letters first: a cell starting with = + or - would run as a formula
  const name = clip(city, 40).replace(/[^\p{L}\p{N} .,'-]/gu, "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
  if (!name) return false;
  const sh = cityTab(ss), mine = rowsOf(sh).filter((r) => r[2] === email);
  if (mine.some((r) => String(r[1]).toLowerCase() === name.toLowerCase())) return true;
  if (mine.length >= 20) return false;
  sh.appendRow([new Date(), name, email, clip(visitor, 40)]);
  return true;
}
/* For the dashboard: each city, most wanted first, with the emails to write to when you book it. */
function cityRequests(ss) {
  const m = {};
  rowsOf(ss.getSheetByName(CITIES)).forEach((r) => { const k = String(r[1]).toLowerCase(); (m[k] = m[k] || { name: String(r[1]), emails: [] }).emails.push(String(r[2])); });
  return Object.keys(m).map((k) => m[k]).sort((a, b) => b.emails.length - a.emails.length);
}

/* ---------- The next song, for the home page's poster and the Music page ---------- */
// Script Property NEXT: every release in Release Engine, [{ song, kind, release, url, listen }], soonest first.
// Given out: the current one, and those already out (the Music page). Songs planned after the current one stay secret.
function saveNext(b) {
  const props = PropertiesService.getScriptProperties(), link = (v) => (/^https:\/\/\S+$/.test(v) ? clip(v, 500) : "");
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  const list = (Array.isArray(b.songs) ? b.songs : []).map((s) => ({ song: clip(s.song, 120).trim(), kind: clip(s.kind, 10), release: clip(s.release, 30), url: link(s.url), listen: link(s.listen) }))
    .filter((s) => s.song && Date.parse(s.release)).sort((x, y) => Date.parse(x.release) - Date.parse(y.release));
  const isOut = list.filter((s) => Date.parse(s.release) <= Date.now()).length;
  list.splice(isOut + 8); // the next 8, and the newest 16 that are out
  list.splice(0, Math.max(0, isOut - 16));
  const raw = JSON.stringify(list);
  if (Utilities.newBlob(raw).getBytes().length > 9000) return { ok: false, error: "long" };
  props.setProperty("NEXT", raw);
  return { ok: true };
}
function nextSong(now) { // null = never sent (the site uses content/config.js). A song stays for two weeks after it's out.
  const raw = PropertiesService.getScriptProperties().getProperty("NEXT");
  if (!raw) return null;
  const s = JSON.parse(raw).find((x) => Date.parse(x.release) + 14 * 864e5 > now);
  return s ? { song: s.song, kind: s.kind || "", url: (Date.parse(s.release) <= now && s.listen) || s.url, release: s.release } : { song: "", kind: "", url: "", release: "" };
}
function outSongs(now) { // newest first
  return JSON.parse(PropertiesService.getScriptProperties().getProperty("NEXT") || "[]").filter((x) => Date.parse(x.release) <= now).reverse()
    .map((s) => ({ song: s.song, kind: s.kind || "", url: s.listen || s.url, release: s.release }));
}
function onTour(now) { // the site's menu shows Tour while there's a show to come
  const today = Utilities.formatDate(new Date(now), TZ, "yyyy-MM-dd");
  return (shows().shows || []).some((s) => s.date >= today);
}

/* ---------- Release emails: 3 days before a song, and the day it's out ---------- */
// Script Property RELEASES: { id: { title, date, link, address, api, soon: { subject, body }, out: { subject, body } } }.
// Release Engine sends it when you turn the emails on, and again whenever the date, name or link changes.
// shortcut: a normal Gmail account may email about 100 people a day; leftovers go out over the next days while the email
// is still true. Past roughly 90 fans, move the sending to an email service.
const SEND_HOUR = 9, SPARE = 10; // New York time; SPARE keeps some of the day's emails for postcards and messages to you
const releases = () => JSON.parse(PropertiesService.getScriptProperties().getProperty("RELEASES") || "{}");
const nyc = (d, f) => Utilities.formatDate(d, TZ, f);
const daysTo = (date, now) => Math.round((Date.parse(date) - Date.parse(nyc(now, "yyyy-MM-dd"))) / 864e5);
function dueMail(date, now) { // "soon", "out" or ""
  const n = daysTo(date, now);
  return Number(nyc(now, "H")) < SEND_HOUR ? "" : n > 0 && n <= 3 ? "soon" : n <= 0 && n > -3 ? "out" : "";
}
function saveRelease(b) {
  const props = PropertiesService.getScriptProperties(), all = releases(), id = clip(b.id, 40);
  if (!b.key || b.key !== props.getProperty("ADMIN_KEY")) return { ok: false, error: "key" };
  if (!id) return { ok: false, error: "id" };
  if (!b.off && !SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MAILS)) return { ok: false, error: "setup" }; // setup also makes the hourly timer
  if (b.off) delete all[id];
  else {
    const words = (m) => ({ subject: clip(m && m.subject, 150).replace(/\s+/g, " ").trim(), body: clip(m && m.body, 1500).trim() });
    const r = { title: clip(b.title, 120).trim(), date: clip(b.date, 10), link: clip(b.link, 500), address: clip(b.address, 200).trim(),
      api: clip(b.api, 300), soon: words(b.soon), out: words(b.out) };
    if (!r.title || !/^\d{4}-\d\d-\d\d$/.test(r.date) || !/^https:\/\/\S+$/.test(r.link) || !r.address
      || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(r.api)
      || !r.soon.subject || !r.soon.body || !r.out.subject || !r.out.body) return { ok: false, error: "fields" };
    if (b.test) {
      const to = props.getProperty("NOTIFY_EMAIL") || Session.getEffectiveUser().getEmail();
      ["soon", "out"].forEach((which) => { const m = letter(r, which, "", to); m.subject = "[Test] " + m.subject; MailApp.sendEmail(m); });
      return { ok: true, tested: true };
    }
    all[id] = r;
  }
  Object.keys(all).forEach((k) => { if (daysTo(all[k].date, new Date()) < -30) delete all[k]; });
  const raw = JSON.stringify(all);
  if (Utilities.newBlob(raw).getBytes().length > 9000) return { ok: false, error: "long" }; // one Script Property holds 9 KB
  props.setProperty("RELEASES", raw);
  return { ok: true };
}
const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const leaveCode = (email) => to36(mac("leave" + String(email).toLowerCase()));
function letter(r, which, name, to) {
  const date = nyc(new Date(r.date + "T17:00:00Z"), "EEEE, MMMM d");
  const fill = (t) => t.replace(/ ?\{name\}/g, (m) => (name ? m.replace("{name}", () => name) : "")).replace(/\{song\}/g, () => r.title)
    .replace(/\{date\}/g, () => date).replace(/\{link\}/g, () => r.link);
  const off = r.api + "?leave=" + encodeURIComponent(to) + "&code=" + leaveCode(to), text = fill(r[which].body);
  const why = "You're getting this because you joined Xander Hudson's mailing list.";
  return { to, name: "Xander Hudson", subject: fill(r[which].subject),
    body: text + "\n\n--\n" + why + "\nStop these emails: " + off + "\n" + r.address,
    htmlBody: '<div style="font:16px/1.5 sans-serif">' + escHtml(text).replace(/https:\/\/[^\s<]+/g, (u) => '<a href="' + u + '">' + u + "</a>").replace(/\n/g, "<br>")
      + '</div><p style="font:12px/1.5 sans-serif;color:#777">' + why + ' <a href="' + escHtml(off) + '">Stop these emails</a><br>' + escHtml(r.address) + "</p>" };
}
/* Runs every hour (setup makes the timer). Each email is logged as it goes, so a stopped run carries on where it left off. */
function sendReleaseEmails() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), all = releases(), now = new Date(), start = Date.now();
  let left = MailApp.getRemainingDailyQuota() - SPARE;
  Object.keys(all).forEach((id) => {
    const r = all[id], which = dueMail(r.date, now);
    if (!which) return;
    const log = ss.getSheetByName(MAILS), tag = id + " " + which, tries = {};
    rowsOf(log).filter((x) => x[3] === tag).forEach((x) => { tries[x[1]] = (tries[x[1]] || 0) + (x[4] ? 1 : 3); }); // sent, or failed 3 times: done
    rowsOf(ss.getSheetByName(SUBS)).forEach((s) => {
      const email = String(s[1]).toLowerCase();
      if (!email || s[12] || tries[email] >= 3 || left <= 0 || Date.now() - start > 27e4) return; // Google stops a run at 6 minutes
      let problem = "";
      try { MailApp.sendEmail(letter(r, which, rude(s[8]) ? "" : String(s[8] || "").split(" ")[0], email)); } catch (err) { problem = clip(err, 200) || "failed"; }
      left--;
      log.appendRow([new Date(), email, plain(r.title), tag, plain(problem)]);
    });
  });
}
function releaseMail(ss, subs) { // for Release Engine: who will get them, and how many went out
  if (!ss.getSheetByName(MAILS)) return undefined; // setup hasn't been run since this was added
  const sent = {};
  rowsOf(ss.getSheetByName(MAILS)).filter((x) => !x[4]).forEach((x) => { sent[x[3]] = (sent[x[3]] || 0) + 1; });
  return { fans: subs.filter((s) => s[1] && !s[12]).length, perDay: MailApp.getRemainingDailyQuota() - SPARE, sent, on: Object.keys(releases()) };
}
/* The "Stop these emails" link. It asks once, because mail apps open links by themselves to check them. */
function leave(p) {
  const email = clip(p.leave, 120).trim().toLowerCase(), good = p.code === leaveCode(email);
  const hit = good && SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SUBS).getRange("B:B").createTextFinder(email).matchEntireCell(true).findNext();
  if (hit && p.yes) SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SUBS).getRange(hit.getRow(), 13).setValue("Yes");
  const api = ScriptApp.getService().getUrl();
  return HtmlService.createHtmlOutput('<div style="font:18px/1.5 sans-serif;text-align:center;padding:15vh 20px">' + (!hit ? "This link doesn't work. Reply to the email and Xander will take you off."
    : p.yes ? "Done. You won't get any more emails."
    : "Stop getting Xander Hudson's emails?<br><br><a target=\"_top\" href=\"" + escHtml(api + "?leave=" + encodeURIComponent(email) + "&code=" + p.code + "&yes=1") + '">Yes, stop them</a>') + "</div>").setTitle("Xander Hudson");
}

/* ---------- Reads for the private dashboard ---------- */
function doGet(e) {
  const p = e.parameter || {};
  if (p.leave) return leave(p);
  if (p.wall) return json(wall());
  if (p.postcards) return json(postcards());
  if (p.announcements) return json(announcements());
  if (p.next) return json({ ok: true, next: nextSong(Date.now()), out: outSongs(Date.now()), tour: onTour(Date.now()) });
  if (p.socials) return json(socials());
  if (p.epkwords) return json(epkWords());
  if (p.tour) return json(tour());
  if (p.shows) return json(shows(p.key));
  if (p.tourphoto) return json(tourPhoto(p.tourphoto));
  const key = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY");
  if (!key || p.key !== key) return json({ ok: false, error: "key" });
  const days = Math.min(365, Math.max(1, Number(p.days) || 30));
  return json(stats(days, p.members === "1"));
}

/* withMembers: also return the full mailing list (every subscriber, not just the latest 100).
   Encore, the artist-manager app, asks for this with the same admin key to show all members. */
function stats(days, withMembers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const since = new Date(Date.now() - days * 864e5);
  const day = (d) => Utilities.formatDate(d, TZ, "yyyy-MM-dd");

  const ev = ss.getSheetByName(EVENTS).getDataRange().getValues().slice(1).filter((r) => r[0] instanceof Date && r[0] >= since);
  const subs = ss.getSheetByName(SUBS).getDataRange().getValues().slice(1).filter((r) => r[0] instanceof Date);
  const subsIn = subs.filter((r) => r[0] >= since);
  const inqSheet = ss.getSheetByName(INQ);
  const inq = (inqSheet ? inqSheet.getDataRange().getValues().slice(1) : []).filter((r) => r[0] instanceof Date);

  const count = (rows, fn) => {
    const m = {};
    rows.forEach((r) => { const k = fn(r); if (k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map((k) => ({ name: k, value: m[k] })).sort((a, b) => b.value - a.value);
  };
  const of = (name) => ev.filter((r) => r[3] === name);
  const visits = of("visit");
  const visitors = new Set(visits.map((r) => r[1]).filter(String));

  // one row per day in the range, oldest first
  const daily = [];
  for (let i = days - 1; i >= 0; i--) daily.push({ date: day(new Date(Date.now() - i * 864e5)), visits: 0, visitors: 0, signups: 0 });
  const byDay = {}; daily.forEach((d) => (byDay[d.date] = d));
  const seen = {};
  visits.forEach((r) => {
    const d = byDay[day(r[0])]; if (!d) return;
    d.visits++;
    const k = d.date + r[1]; if (!seen[k]) { seen[k] = 1; d.visitors++; }
  });
  subsIn.forEach((r) => { const d = byDay[day(r[0])]; if (d) d.signups++; });

  // deepest journey stage each visit reached
  const depth = {};
  of("journey_stage").forEach((r) => {
    const s = Number(String(r[7]).replace(/\D/g, "")) || 0;
    depth[r[2]] = Math.max(depth[r[2]] || 0, s);
  });
  const journey = count(Object.keys(depth).map((k) => [depth[k]]), (r) => (r[0] === 0 ? "Start only" : "Reached stage " + r[0]));

  const place = (tz) => (tz ? String(tz).split("/").pop().replace(/_/g, " ") : "");
  const leaves = of("leave").map((r) => Number(r[7]) || 0).filter((s) => s > 0 && s < 3600).sort((a, b) => a - b);

  return {
    ok: true, days, sheetUrl: ss.getUrl(), generated: new Date().toISOString(),
    totals: {
      visits: visits.length,
      visitors: visitors.size,
      signups: subsIn.length,
      subscribersAllTime: subs.length,
      founding: subs.filter((r) => r[7] === "Yes").length,
      inquiries: inq.filter((r) => r[0] >= since).length,
      spotify: of("outbound_click").filter((r) => r[7] === "spotify").length,
      tiktok: of("outbound_click").filter((r) => r[7] === "tiktok").length,
      medianSeconds: leaves.length ? leaves[Math.floor(leaves.length / 2)] : 0
    },
    daily,
    sources: count(visits, (r) => r[5] || "direct"),
    referrers: count(visits, (r) => r[6]),
    pages: count(visits, (r) => r[4]),
    places: count(visits, (r) => place(r[9])),
    devices: count(visits, (r) => r[8]),
    cities: cityRequests(ss),
    releaseMail: releaseMail(ss, subs),
    clicks: count(of("outbound_click"), (r) => r[7]),
    postcards: count(ev.filter((r) => r[3] === "song_play" || r[3] === "postcard_flip"), (r) => (r[3] === "song_play" ? "Played: " : "Flipped: ") + r[7]),
    journey,
    popup: { shown: of("popup_shown").length, joined: subsIn.filter((r) => r[5] === "popup").length, dismissed: of("popup_dismiss").length },
    scroll: count(of("scroll_depth"), (r) => r[4] + " \u00b7 " + r[7] + "%"),
    // smart links made in Encore (go.html): clicks per bio link (source) and campaign
    smartlinks: (() => { const m = {}; of("smartlink_click").forEach((r) => { const k = (r[5] || "direct") + "\u0001" + String(r[7]).split(" ")[0]; m[k] = (m[k] || 0) + 1; });
      return Object.keys(m).map((k) => ({ source: k.split("\u0001")[0], campaign: k.split("\u0001")[1], value: m[k] })).sort((a, b) => b.value - a.value); })(),
    // per source per day, so Encore can credit visits and signups to the posts that drove them
    bySourceDay: (() => { const m = {};
      const add = (d, src, f) => { const k = day(d) + "\u0001" + (src || "direct"); m[k] = m[k] || { date: day(d), source: src || "direct", visits: 0, signups: 0, clicks: 0 }; m[k][f]++; };
      visits.forEach((r) => add(r[0], r[5], "visits")); subsIn.forEach((r) => add(r[0], r[2], "signups")); of("smartlink_click").forEach((r) => add(r[0], r[5], "clicks"));
      return Object.keys(m).map((k) => m[k]); })(),
    members: withMembers ? subs.slice().reverse().map((r) => ({ time: r[0].toISOString(), email: r[1], source: r[2], page: r[3], how: r[5], fan: r[6], founding: r[7] === "Yes", name: r[8] })) : undefined,
    subscribers: subs.slice(-100).reverse().map((r) => ({ time: r[0].toISOString(), email: r[1], source: r[2], page: r[3], how: r[5], fan: r[6], founding: r[7] === "Yes", name: r[8] })),
    inquiries: inq.slice(-50).reverse().map((r) => ({ time: r[0].toISOString(), name: r[1], company: r[2], role: r[3], email: r[4], phone: r[5], about: r[6], message: r[7] })),
    recent: ev.slice(-40).reverse().map((r) => ({ time: r[0].toISOString(), event: r[3], page: r[4], source: r[5], detail: r[7], place: place(r[9]) }))
  };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

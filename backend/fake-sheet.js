/* A pretend Google Sheet, so the tests can run the real Code.gs on this Mac. Not used by the website. */
function fakeGoogle(tabs, props) {
  const grid = (rows, r, c, nr, nc) => ({
    getValue: () => (rows[r - 1] || [])[c - 1] ?? "", getRow: () => r,
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, k) => (rows[r - 1 + i] || [])[c - 1 + k] ?? "")),
    setValue(v) { (rows[r - 1] = rows[r - 1] || [])[c - 1] = v; return this; },
    setValues(vs) { vs.forEach((v, i) => v.forEach((x, k) => { (rows[r - 1 + i] = rows[r - 1 + i] || [])[c - 1 + k] = x; })); return this; },
    insertCheckboxes() { return this; },
    createTextFinder: (t) => ({ matchEntireCell: () => ({ findNext: () => {
      const i = rows.findIndex((row) => String(row[c - 1] ?? "").toLowerCase() === String(t).toLowerCase());
      return i < 0 ? null : grid(rows, i + 1, c, 1, 1);
    } }) })
  });
  const sheet = (rows) => ({
    getLastRow: () => rows.length, appendRow: (r) => rows.push(r),
    getDataRange: () => grid(rows, 1, 1, rows.length, Math.max(...rows.map((r) => r.length))),
    getRange: (a, c, nr, nc) => (typeof a === "string" ? grid(rows, 1, a.charCodeAt(0) - 64, rows.length, 1) : grid(rows, a, c, nr || 1, nc || 1))
  });
  const hash = (s, seed) => { let h = seed; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
  const cache = {}, ss = { getSheetByName: (n) => (tabs[n] ? sheet(tabs[n]) : null) };
  this.SpreadsheetApp = { getActiveSpreadsheet: () => ss };
  this.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
  this.CacheService = { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) };
  this.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  this.ContentService = { createTextOutput: (t) => ({ setMimeType: () => t }), MimeType: {} };
  this.Utilities = { // the real one is HMAC-SHA256; any keyed hash does for a test
    getUuid: () => "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)),
    computeHmacSha256Signature: (t, k) => Array.from({ length: 32 }, (_, i) => (hash(k + i + t, 2166136261 + i) & 255) - 128)
  };
  const pad = (n) => String(n).padStart(2, "0");
  this.Utilities.newBlob = (d) => ({ getBytes: () => unescape(encodeURIComponent(String(d))) });
  this.Utilities.formatDate = (d, tz, f) => { // New York in winter
    const n = new Date(d.getTime() - 5 * 36e5);
    return f === "H" ? String(n.getUTCHours()) : f === "yyyy-MM-dd" ? n.getUTCFullYear() + "-" + pad(n.getUTCMonth() + 1) + "-" + pad(n.getUTCDate())
      : n.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  };
  this.MailApp = { sent: [], quota: 100, getRemainingDailyQuota() { return this.quota; },
    sendEmail(m) { if (/^bad@/.test(m.to)) throw "Invalid email"; this.quota--; this.sent.push(m); } };
  this.Session = { getEffectiveUser: () => ({ getEmail: () => "me@me.com" }) };
  this.ScriptApp = { getService: () => ({ getUrl: () => "https://script.google.com/macros/s/x/exec" }) };
  this.HtmlService = { createHtmlOutput: (t) => ({ setTitle: () => t }) };
  return ss;
}

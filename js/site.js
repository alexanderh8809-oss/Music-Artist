/* Shared behavior: analytics, the mailing list (dialog + pop-up), footer,
   postcard flips. No settings in here — they live in content/config.js.
   Data goes to the Google Sheet backend (backend/Code.gs). */
(function () {
  const S = window.SITE || {};
  const API = (S.backend || "").trim();

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.XH = { $, esc };

  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  /* ---------- What Release Engine and the Shows list say (backend ?next=1): the next song, the ones that are out, and whether
     a show is coming. content/config.js presave is the backup. What this browser saw last shows at once; a change is swapped in through "xh:next". ---------- */
  const song = (n) => ({ song: n.song || "", kind: n.kind || "", url: n.url || "", release: n.release || "" });
  S.presave = song(S.presave || {}); S.out = []; S.tour = false;
  const setNext = (d) => {
    if (!d) return false;
    const now = () => JSON.stringify([S.presave, S.out, S.tour]), was = now();
    if (d.next && typeof d.next.song === "string") S.presave = song(d.next);
    S.out = (Array.isArray(d.out) ? d.out : []).map(song); S.tour = d.tour === true;
    return was !== now();
  };
  // Tour is in the menu only while a show is coming
  const tourLink = () => {
    const nav = $(".site-nav"), has = nav && $('[href="tour.html"]', nav), music = nav && $('[href="merch.html"]', nav);
    if (has && !S.tour) has.remove();
    if (!has && S.tour && music) music.insertAdjacentHTML("afterend", `<a class="floor" href="tour.html"${/tour\.html$/.test(location.pathname) ? ' aria-current="page"' : ""}><i>T</i>Tour</a>`);
  };
  /* Every song the site may name: the next one, then those that are out, newest first. Photo and story come from content/merch.js,
     but never from a song still marked sealed there: those are drafts. */
  window.XH.songs = () => {
    const key = (t) => String(t).trim().toLowerCase();
    const list = [...(S.presave.song ? [S.presave] : []), ...S.out.filter((o) => key(o.song) !== key(S.presave.song))];
    return list.map((s, i) => {
      const m = (window.MERCH || []).find((x) => !x.sealed && !x.featured && key(x.title) === key(s.song)) || {};
      return { price: 5, ...m, id: m.id || key(s.song).replace(/[^a-z0-9]+/g, "-"), title: s.song, kind: s.kind, number: String(list.length - i).padStart(2, "0"),
        url: s.url, release: s.release, waiting: !(Date.parse(s.release) <= Date.now()), spotify: m.spotify || (/open\.spotify\.com\/.*(track|album)\//.test(s.url) ? s.url : "") };
    });
  };
  try { setNext(JSON.parse(store("xh_site"))); } catch {}
  tourLink();
  if (API && $(".site-nav")) fetch(API + "?next=1").then((r) => r.json()).then((d) => {
    if (!d.ok || !("next" in d)) return;
    store("xh_site", JSON.stringify({ next: d.next, out: d.out, tour: d.tour }));
    if (setNext(d)) { tourLink(); dispatchEvent(new Event("xh:next")); }
  }).catch(() => {});

  const page = location.pathname.replace(/^.*\//, "") || "index.html";
  const editing = new URLSearchParams(location.search).has("edit");

  /* ---------- Who is this, and where did they come from? ---------- */
  function visitSource() {
    const p = new URLSearchParams(location.search);
    if (p.get("i")) return "fan";
    if (p.get("utm_source")) return p.get("utm_source").toLowerCase();
    const ref = document.referrer;
    if (!ref) return "direct";
    try {
      const host = new URL(ref).hostname.replace(/^www\./, "");
      if (host === location.hostname) return "internal";
      if (/tiktok/.test(host)) return "tiktok";
      if (/instagram/.test(host)) return "instagram";
      if (/spotify/.test(host)) return "spotify";
      if (/youtube|youtu\.be/.test(host)) return "youtube";
      if (/(^|\.)t\.co$|twitter|x\.com/.test(host)) return "x";
      if (/facebook|fb\.com/.test(host)) return "facebook";
      if (/google\./.test(host)) return "google";
      return host;
    } catch { return "unknown"; }
  }
  // the first source of the visit sticks, so a signup three pages later still credits TikTok
  let source = "direct";
  try {
    const tagged = /[?&](utm_source|i)=/.test(location.search);
    source = (!tagged && sessionStorage.getItem("xh_src")) || visitSource();
    if (source !== "internal") sessionStorage.setItem("xh_src", source);
  } catch { source = visitSource(); }
  const rid = () => Math.random().toString(36).slice(2, 12);
  const fresh = !store("xh_vid"); // first time this browser has been here
  const visitor = store("xh_vid") || (store("xh_vid", rid()), store("xh_vid") || rid());
  let session;
  try { session = sessionStorage.getItem("xh_sid") || (sessionStorage.setItem("xh_sid", rid()), sessionStorage.getItem("xh_sid")); } catch { session = rid(); }
  const refHost = (() => { try { const h = new URL(document.referrer).hostname.replace(/^www\./, ""); return h === location.hostname ? "" : h; } catch { return ""; } })();
  const device = matchMedia("(pointer: coarse)").matches ? (Math.min(screen.width, screen.height) >= 700 ? "tablet" : "phone") : "computer";
  const base = { visitor, session, page, source, referrer: refHost, device, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "", lang: navigator.language || "", screen: `${screen.width}x${screen.height}` };

  /* ---------- Fan share links: ?i=<invite code> credits the fan who sent it (backend/Code.gs reads the code) ----------
     A new browser counts as a listener for them; if it later joins the list, it counts as a join.
     The first fan whose link brought this browser keeps the credit. The first links were ?ref=42. */
  const params = new URLSearchParams(location.search);
  const refParam = (/^[a-z0-9]{16}$/.exec(params.get("i") || "") || /^\d{1,7}$/.exec(params.get("ref") || "") || [""])[0];
  if (refParam && !store("xh_ref")) store("xh_ref", refParam);
  if (refParam) { // off the address bar, so it isn't seen or passed on by accident
    params.delete("i"); params.delete("ref");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : "") + location.hash);
  }
  if (refParam && fresh && API) {
    const body = JSON.stringify({ type: "ref", ref: refParam, visitor });
    if (!(navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: "text/plain" })))) {
      fetch(API, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body }).catch(() => {});
    }
  }

  /* ---------- Analytics: batched, sent with sendBeacon so it never slows the page ---------- */
  const queue = [];
  let timer = 0;
  function flush() {
    clearTimeout(timer); timer = 0;
    if (!API || !queue.length) return;
    const body = JSON.stringify({ type: "events", events: queue.splice(0, 50) });
    if (!(navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: "text/plain" })))) {
      fetch(API, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body }).catch(() => {});
    }
  }
  window.XH.track = function (event, detail = "") {
    if (editing) return;
    queue.push({ ...base, event, detail: typeof detail === "object" ? Object.values(detail).join(" ") : String(detail) });
    if (!timer) timer = setTimeout(flush, 2000);
  };
  window.XH.track("visit");

  // outbound links: Spotify, TikTok, tickets, buy buttons
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-track]");
    if (a) window.XH.track("outbound_click", a.dataset.track);
  });
  // how far down each page people get, and how long they stay
  const marks = [25, 50, 75, 100], hit = new Set();
  addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    const pct = (scrollY / max) * 100;
    marks.forEach((m) => { if (pct >= m - 2 && !hit.has(m)) { hit.add(m); window.XH.track("scroll_depth", m); } });
  }, { passive: true });
  const started = Date.now();
  let left = false;
  const leave = () => { if (left) return; left = true; window.XH.track("leave", Math.round((Date.now() - started) / 1000)); flush(); };
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  /* ---------- Mailing list ---------- */
  const joined = () => store("xh_joined") === "1";
  // Already on the list: the top button opens their Founding Fan card, and every other Join button goes (.is-joined in css/style.css)
  function hideJoin() {
    if (!joined()) return;
    document.documentElement.classList.add("is-joined");
    const top = $(".site-nav .btn--hit");
    if (!top) return;
    top.removeAttribute("data-join");
    top.href = "fans.html";
    top.hidden = !cardFan(); // joined after the first 1,000: there's no card to open
    top.textContent = "My card";
    top.onclick = (e) => { e.preventDefault(); showCard(); };
  }
  // posts to the sheet and reads its reply ({} if an older backend doesn't send one)
  const send = (body) => fetch(API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...body, ...base }) })
    .then((r) => r.json()).catch((err) => { if (err instanceof SyntaxError) return {}; throw err; });
  window.XH.send = send;
  window.XH.api = API;
  const pad = (n) => String(n).padStart(3, "0");
  window.XH.pad = pad;

  // After joining: the first 1,000 get their Founding Fan number.
  function welcome(msg, res, onDone) {
    const fan = Number(res.fan) || 0;
    if (res.founding && fan) msg.innerHTML = `<b>${res.already ? "You're already" : "You're"} Founding Fan No.&nbsp;${pad(fan)}.</b> New songs first, for life.`;
    else msg.innerHTML = res.already ? "You're already on the list." : `You're on the list. <span class="scrap">see you soon</span>`;
    onDone && onDone();
  }

  // Officially in: the orange Join button becomes their number and beats twice, like a heart.
  // Only for new sign-ups. Hidden from screen readers because the message under it says the same.
  function beat(msg, res) {
    const fan = Number(res.fan) || 0;
    msg.insertAdjacentHTML("beforebegin", `<div class="joined" aria-hidden="true">You're in${fan ? `<b>No.&nbsp;${pad(fan)}</b>` : ""}</div>`);
    if (navigator.vibrate) navigator.vibrate([40, 660, 40, 660, 40]); // Android phones feel the landing and each beat
  }

  // Names get their capitals as they're typed. Same rule as titleCase in backend/Code.gs.
  const capital = (w) => (w[0] === "@" ? w : w.replace(/(^|[-'’])(\p{L})/gu, (m, a, c) => a + c.toUpperCase()));
  const titleCase = (name) => name.trim().split(/\s+/).map((w) => capital(w[0] !== "@" && w === w.toUpperCase() ? w.toLowerCase() : w)).join(" ");
  document.addEventListener("input", (e) => {
    const i = e.target;
    if (e.isComposing || !i.matches("input[name=fan_name], .write input[name=name]")) return;
    const v = i.value.split(" ").map(capital).join(" "), at = i.selectionStart;
    if (v !== i.value) { i.value = v; i.setSelectionRange(at, at); }
  });

  // Puts someone on the list and remembers them in this browser. Used by the join forms and the postcard (js/message.js).
  window.XH.joined = joined;
  const signup = window.XH.signup = async ({ email, name, how, city = "", night = "" }) => {
    const res = await send({ type: "signup", email, name: titleCase(name), how, city, night, ref: store("xh_ref") || "" });
    if (res.ok === false) throw new Error("signup");
    if (!res.already || String(res.fan) !== store("xh_fan")) { // the card's date and shows; a fan coming back gets theirs from the Sheet
      store("xh_since", res.already ? "" : String(Date.now())); store("xh_nights", "");
    }
    store("xh_joined", "1"); store("xh_name", titleCase(name));
    if (res.fan) store("xh_fan", String(res.fan));
    if (res.night) addNight(res.night);
    dispatchEvent(new CustomEvent("xh:joined", { detail: { ...res, city: res.city ? city : "" } }));
    return res;
  };

  // Just joined: which city they're in, so Xander knows where to play. Lands in the Sheet's "City requests" tab.
  function askCity(msg, who, onDone) {
    const f = document.createElement("form");
    f.className = "field ask-city";
    f.innerHTML = `<label for="ask-city">What city are you in? I'll write when I play there.</label>
      <input id="ask-city" name="city" maxlength="40" autocomplete="address-level2" autocapitalize="words" placeholder="Your city" required>
      <button class="btn" type="submit">Send</button>`;
    msg.after(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const city = f.elements.city.value.trim(), btn = $("button", f);
      if (!city) return;
      btn.disabled = true;
      // the same sign-up again: they're already on the list, so it only adds the city
      send({ type: "signup", ...who, how: "city", city }).then((r) => {
        if (!r.city) throw new Error("city");
        f.innerHTML = `<p role="status">Got it. I'll write when I play there.</p>`;
        onDone && onDone();
      }).catch(() => { btn.disabled = false; btn.textContent = "Try again"; });
    });
  }

  // one form, used by the dialog and the pop-up
  function wireForm(root, how, onDone, city = "", night = "") {
    const form = $("form", root), msg = $(".form-msg", root), btn = $("button[type=submit]", root);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = form.elements.email.value.trim(), name = titleCase(form.elements.fan_name.value);
      msg.className = "form-msg";
      if (!name) { msg.textContent = "Add your name."; msg.classList.add("err"); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "That email doesn't look right."; msg.classList.add("err"); return; }
      if (!API) { // until the Google Sheet is connected
        location.href = `mailto:${S.contactEmail}?subject=${encodeURIComponent("Add me to the mailing list")}&body=${encodeURIComponent(name + "\n" + email)}`;
        return;
      }
      btn.disabled = true; msg.textContent = "Adding you…";
      signup({ email, name, how, city, night }).then((res) => {
        form.hidden = true;
        if (!res.already) beat(msg, res);
        welcome(msg, res, onDone);
        if (!city && !night) askCity(msg, { email, name }, onDone);
      }).catch(() => {
        msg.textContent = "Something went wrong. Try again in a moment."; msg.classList.add("err");
      }).finally(() => { btn.disabled = false; });
    });
  }
  window.XH.wireForm = wireForm;

  // Fan names, share counts and the demo unlock, fetched once per page (again = fetch again)
  let wallP = null;
  window.XH.wall = (again) => {
    if (!API) return Promise.resolve(null);
    if (again || !wallP) wallP = fetch(`${API}?wall=1&t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    return wallP;
  };
  /* This fan's Inner Circle (friends in, demo title so far) and a few invite codes, fetched together.
     Each share uses up one code, so the link is different every time. Codes are kept ready because
     phones only open the share sheet straight after a tap, not after waiting for the Sheet. */
  let codes = [], circleP = null;
  window.XH.circle = (again) => {
    const fan = Number(store("xh_fan")) || 0;
    if (!API || !fan) return Promise.resolve(null);
    if (again || !circleP) circleP = send({ type: "circle", fan }).then((c) => { if (c.ok) { codes = c.codes; cardFacts(c); } return c; }).catch(() => null);
    return circleP;
  };
  function copy(text) {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    const t = document.createElement("textarea"); // older browsers; never shows the link
    t.value = text; t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t); t.select();
    const ok = document.execCommand("copy"); t.remove();
    return ok ? Promise.resolve() : Promise.reject();
  }
  /* Copies a new link, then opens a row of apps to send it through. The link itself is never put on the page as text.
     Resolves true once it's copied or the row is open. */
  window.XH.share = async (btn, text) => {
    const label = $("[data-label]", btn) || btn, was = btn.dataset.was || (btn.dataset.was = label.textContent);
    const say = (t) => { label.textContent = t; clearTimeout(btn.sayT); btn.sayT = setTimeout(() => (label.textContent = was), 2600); };
    if (!codes.length) {
      label.textContent = "One second…";
      const c = await window.XH.circle(circleP && (await circleP) === null); // try again if the last fetch failed
      // shortcut: the plain number link until the new Code.gs is deployed, remove once it is
      if (c && !c.ok) codes = [""];
      if (!codes.length) { say("Try again"); return false; }
    }
    const code = codes.shift();
    if (code && codes.length < 2) window.XH.circle(true);
    window.XH.track("share_click", page);
    const url = new URL(code ? `in/?i=${code}` : `./?utm_source=fan&ref=${store("xh_fan")}`, location.href).href;
    const copied = await copy(url).then(() => true, () => false);
    say(copied ? "Copied. Send it" : "Pick where to send it");
    sendRow(btn, text, url, copied);
    return true;
  };
  const SEND = {
    Messages: '<path d="M12 3C6.5 3 2 6.6 2 11c0 2.5 1.5 4.8 3.8 6.2-.2 1.3-.9 2.6-2 3.6 2 0 3.9-.7 5.3-1.9.9.2 1.9.3 2.9.3 5.5 0 10-3.6 10-8.1S17.5 3 12 3Z"/>',
    WhatsApp: '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>',
    Snapchat: '<path d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"/>',
    X: '<path d="M18.2 2.2h3.3l-7.2 8.3 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.200 2.2H8l4.7 6.2 5.5-6.2Zm-1.200 17.6h1.8L7 4.1H5.1l11.9 15.7Z"/>',
    Email: '<path d="M2 5h20v1.6l-10 6.2L2 6.600V5Zm0 4 10 6.2L22 9v10H2V9Z"/>',
    More: '<path d="M3 10h4v4H3v-4Zm7 0h4v4h-4v-4Zm7 0h4v4h-4v-4Z"/>'
  };
  function sendRow(btn, text, url, copied) {
    const t = encodeURIComponent(`${text} ${url}`), u = encodeURIComponent(url);
    const to = [["Messages", `sms:?&body=${t}`], ["Instagram", "https://www.instagram.com/direct/inbox/"], ["WhatsApp", `https://wa.me/?text=${t}`],
      ["Snapchat", `https://www.snapchat.com/share?link=${u}`], ["X", `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${u}`],
      ["Email", `mailto:?subject=${encodeURIComponent("You've been pulled in")}&body=${t}`]].filter(([n]) => copied || n !== "Instagram"); // Instagram can't be pre-filled, so it needs the copy
    let row = btn.nextElementSibling;
    if (!row || !row.classList.contains("send")) {
      row = document.createElement("div");
      row.className = "send"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Send your link with");
      btn.after(row);
    }
    const svg = (n) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SEND[n] || icons[n.toLowerCase()]}</svg>${n}`;
    row.innerHTML = to.map(([n, href]) => `<a href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ""} data-to="${n}">${svg(n)}</a>`).join("")
      + (navigator.share ? `<button type="button" data-to="More">${svg("More")}</button>` : "")
      + (copied ? `<p>On Instagram, paste it into a chat. It's already copied.</p>` : "");
    row.onclick = (e) => {
      const b = e.target.closest("[data-to]");
      if (!b) return;
      window.XH.track("share_to", b.dataset.to);
      if (b.dataset.to === "More") navigator.share({ title: "Xander Hudson", text, url }).catch(() => {});
    };
  }
  /* ---------- The Founding Fan card: metal that reflects the city lights from the stage photo (css/style.css, .fcard) ----------
     A new Founding Fan sees it fly in and spin, then it goes to the Fans page, where it floats on the right. Tapping it there opens it again.
     Front: their number, name and the day they joined. Back: Xander's signature, and each show they were at, engraved under it. */
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const PICK = '<svg viewBox="0 0 30 34" aria-hidden="true"><path fill="currentColor" d="M15 33C10 33 1 15 1 7.5 1 2 7 1 15 1s14 1 14 6.5C29 15 20 33 15 33Z"/></svg>';
  const cardFan = () => { const n = Number(store("xh_fan")) || 0; return joined() && n <= 1000 ? n : 0; };
  // [{ date: "2027-03-14", city }], oldest first. shortcut: the card has room for the latest 8
  const nights = () => { try { return JSON.parse(store("xh_nights")) || []; } catch { return []; } };
  const engraved = () => nights().slice(-8).map((n) => { const [y, m, d] = n.date.split("-"); return { ...n, city: n.city.split(",")[0], day: `${+m}.${+d}.${y.slice(2)}` }; });
  let justNow = null; // checked in on this page: kept even if a slower, older list from the Sheet lands after it
  const addNight = (n) => { justNow = n; store("xh_nights", JSON.stringify([...nights().filter((o) => o.date !== n.date || o.city !== n.city), n].sort((a, b) => (a.date < b.date ? -1 : 1)))); };
  const since = () => { // "One of the first 1,000" until the Sheet has sent the date
    const t = Number(store("xh_since"));
    return t ? `Here since ${new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : "One of the first 1,000";
  };
  function cardFacts(c) {
    const was = since() + store("xh_nights");
    if (c.since) store("xh_since", String(c.since));
    if (c.nights) { store("xh_nights", JSON.stringify(c.nights)); if (justNow) addNight(justNow); } // only the browser they joined with gets the list
    if (since() + store("xh_nights") !== was) drawDock();
  }
  function cardHTML(fresh) { // fresh: the show being engraved right now
    const name = titleCase(store("xh_name") || ""), list = engraved(), metal = `<span class="fcard__light"></span><span class="fcard__sheen"></span>`;
    return `<span class="fcard" aria-hidden="true"><span class="fcard__turn">
      <i></i><i></i><i></i>
      <span class="fcard__face">${metal}
        <span class="fcard__top"><span>${PICK}Founding Fan</span><span>For life</span></span>
        <b class="fcard__n"${cardFan() > 999 ? ' style="font-size:calc(var(--w) * .42)"' : ""}>${pad(cardFan())}</b>
        <span class="fcard__name" style="--fit:${Math.min(1, 11 / Math.max(1, name.length))}">${esc(name)}</span>
        <span class="fcard__foot">${since()}</span>
      </span>
      <span class="fcard__face fcard__back${list.length ? " has-nights" : ""}">${metal}<b>Xander<br>Hudson</b><img class="fcard__sig" src="images/fans/signature.png" alt=""><span class="fcard__nights">${list.map((n) => `<span${fresh && n.date === fresh.date && fresh.city.split(",")[0] === n.city ? ' class="is-new"' : ""}><em>${esc(n.city)}</em> ${n.day}</span>`).join("")}</span><span class="fcard__foot">You were here early.</span></span>
    </span></span>`;
  }

  /* The side they're looking at as a 1080x1920 picture, for Stories. Places and sizes match .fcard in css/style.css: change both together. */
  async function cardPicture(back) {
    const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
    const name = titleCase(store("xh_name") || "");
    const [light, sig] = await Promise.all([load("images/fans/reflection.jpg"), load("images/fans/signature.png"),
      document.fonts.load("50px Anton"), document.fonts.load("600 50px Archivo"), document.fonts.load("50px Archivo"), document.fonts.load('50px "XH Hand"', name || "a")]);
    const c = document.createElement("canvas"), g = c.getContext("2d"), w = 760, h = w * 1.56, x = 160, y = 250;
    c.width = 1080; c.height = 1920;
    const text = (t, tx, ty, size, font, weight = 400) => { g.font = `${weight} ${size}px ${font}`; g.fillText(t, tx, ty); };
    const shade = (x0, y0, x1, y1, stops) => { const s = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, color]) => s.addColorStop(at, color)); return s; };
    g.fillStyle = "#131417"; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(x, y); g.beginPath(); g.roundRect(0, 0, w, h, w * 0.065);
    g.shadowColor = "rgba(255,106,61,.45)"; g.shadowBlur = 160; g.fill(); g.shadowBlur = 0;
    g.save(); g.clip();
    g.drawImage(light, -0.6 * w, 0, 2.6 * w, h);
    g.fillStyle = shade(w * 0.1, h * 0.35, w * 0.75, h * 0.52, [[0, "rgba(255,240,222,0)"], [0.5, "rgba(255,240,222,.3)"], [0.62, "rgba(255,240,222,.1)"], [1, "rgba(255,240,222,0)"]]); g.fillRect(0, 0, w, h);
    g.fillStyle = shade(0, h * 0.45, 0, h, [[0, "rgba(19,20,23,0)"], [1, "rgba(19,20,23,.72)"]]); g.fillRect(0, 0, w, h);
    g.restore();
    g.strokeStyle = "rgba(255,226,196,.5)"; g.lineWidth = w * 0.005; g.stroke();
    g.fillStyle = "#f2ece2";
    if (back) {
      text("XANDER", w * 0.07, h * 0.05 + w * 0.276, w * 0.3, "Anton"); text("HUDSON", w * 0.07, h * 0.05 + w * 0.576, w * 0.3, "Anton");
      const list = engraved(), sw = w * (list.length ? 0.5 : 0.6);
      g.drawImage(sig, (w - sw) / 2, h * 0.43, sw, sw * sig.height / sig.width);
      g.save(); g.fillStyle = "#eac392"; g.shadowColor = "rgba(0,0,0,.85)"; g.shadowOffsetY = -w * 0.004; // a dark top edge, so it looks cut in
      list.forEach((n, i) => {
        const nx = w * (i % 2 ? 0.52 : 0.07), ny = h * 0.748 + w * (0.037 + (i >> 1) * 0.052);
        g.font = `${w * 0.037}px Archivo`; const room = w * 0.40 - g.measureText(n.day).width;
        g.font = `600 ${w * 0.037}px Archivo`; g.fillText(n.city, nx, ny, room);
        text(n.day, nx + Math.min(room, g.measureText(n.city).width) + w * 0.02, ny, w * 0.037, "Archivo");
      });
      g.restore();
      text("You were here early.", w * 0.07, h * 0.94 - w * 0.012, w * 0.05, "Archivo");
    } else {
      g.shadowColor = "#131417"; g.shadowBlur = w * 0.026;
      g.save(); g.translate(w * 0.07, h * 0.06 + w * 0.004); g.scale(w * 0.0494 / 30, w * 0.0494 / 30); g.fill(new Path2D(PICK.match(/ d="([^"]+)/)[1])); g.restore();
      text("Founding Fan", w * 0.143, h * 0.06 + w * 0.05, w * 0.052, "Archivo", 600);
      g.textAlign = "right"; text("For life", w * 0.93, h * 0.06 + w * 0.05, w * 0.052, "Archivo", 600); g.textAlign = "left";
      g.shadowBlur = 0;
      const n = w * (cardFan() > 999 ? 0.42 : 0.56);
      text(pad(cardFan()), w * 0.06, h * 0.73 - n * 0.05, n, "Anton");
      const size = w * 0.115 * Math.min(1, 11 / Math.max(1, name.length));
      text(name, w * 0.07, h * 0.865 - size * 0.4, size, getComputedStyle(document.documentElement).getPropertyValue("--f-scrap"));
      text(since(), w * 0.07, h * 0.94 - w * 0.012, w * 0.05, "Archivo");
    }
    g.restore();
    if (!back) { g.fillStyle = "#f2ece2"; g.textAlign = "center"; text("XANDER HUDSON", 540, 1630, 92, "Anton"); } // the back already has it
    const blob = await new Promise((done) => c.toBlob(done, "image/png"));
    return new File([blob], "xander-hudson-founding-fan.png", { type: "image/png" });
  }

  let dock = null;
  function drawDock() {
    const home = $(".hang");
    if (!home || !cardFan()) return;
    if (!dock) {
      dock = document.createElement("button");
      dock.type = "button"; dock.className = "dock";
      dock.addEventListener("click", () => showCard());
      home.append(dock);
    }
    dock.setAttribute("aria-label", `Open your Founding Fan card, number ${cardFan()}`);
    dock.innerHTML = cardHTML();
  }

  // auto: just joined, so it leaves by itself. Opened from the Fans page it stays until they close it.
  // night: they just checked in at a show, so it turns over by itself and the show is engraved.
  function showCard(auto, night) {
    if (!cardFan() || $(".show")) return;
    const d = document.createElement("dialog");
    d.className = "show";
    d.setAttribute("aria-label", `Your Founding Fan card, number ${cardFan()}`);
    d.innerHTML = `<span class="show__dim"></span>${cardHTML(night)}<p aria-live="polite">${auto ? "This is yours. It lives on the Fans page." : ""}</p><div class="show__row"><button class="btn btn--hit btn--sm" type="button" data-save>Save or share</button><button class="btn btn--sm" type="button" data-flip>Turn it over</button></div><button class="show__close" type="button" aria-label="Close">&times;</button>`;
    document.body.append(d);
    d.showModal(); // a dialog, so it can sit over the join window
    const card = $(".fcard", d), turn = $(".fcard__turn", d), small = [$(".show__dim", d), $("p", d), $(".show__row", d), $(".show__close", d)];
    const metal = d.querySelectorAll(".fcard__light, .fcard__sheen");
    const spin = (from, to, o) => {
      turn.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }], o);
      metal.forEach((m) => m.animate([{ transform: "translateX(-50%)" }, { transform: "none" }], o)); // the reflection slides as it turns
    };
    // where it lives: the floating card, or the Fans link in the menu on other pages
    const home = () => [dock, $('.site-nav a[href="fans.html"]')].find((el) => el && el.offsetWidth);
    const away = () => {
      const a = card.getBoundingClientRect(), el = home(), b = el ? el.getBoundingClientRect() : { left: innerWidth, top: 0, width: 0, height: 0 };
      return `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${el === dock && dock ? b.width / a.width : 0.06})`;
    };
    const tucked = (on) => { if (dock) dock.classList.toggle("is-out", on); };
    let gone = false, timer = 0, side = 0, x = 0, y = 0; // side: degrees turned, 180 is the back
    const lean = () => { turn.style.cssText = `--rx:${-y * 24}deg;--ry:${side + x * 44}deg;--x:${x}`; };
    // drawn ahead of time, because phones only open the share sheet straight after a tap
    const draw = () => { const p = cardPicture(side === 180); p.catch(() => {}); return p; };
    let picture = draw();
    const flip = (say) => {
      if (gone) return;
      clearTimeout(timer);
      const from = side;
      side = 180 - side; lean(); picture = draw();
      if (!calm.matches) spin(from, from + 180, { duration: 800, easing: "cubic-bezier(.3,.7,.2,1)" });
      $("p", d).textContent = !side ? "" : say || (nights().length ? "" : "Shows you come to get engraved here.");
    };
    const save = async (e) => {
      const b = e.currentTarget, phone = matchMedia("(pointer: coarse)").matches;
      clearTimeout(timer);
      try {
        const file = await picture;
        window.XH.track("card_save", side ? "back" : "front");
        if (phone && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { return await navigator.share({ files: [file] }); } catch (err) { if (err.name === "AbortError") return; } // closed the sheet; anything else downloads it
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        b.textContent = "Saved";
      } catch { b.textContent = "Try again"; picture = draw(); }
      setTimeout(() => { b.textContent = "Save or share"; }, 2600);
    };
    const end = () => { d.close(); d.remove(); drawDock(); tucked(false); if (dock && !auto) dock.focus({ preventScroll: true }); }; // drawn again so its slow spin starts face-on, where this one stopped
    const leave = () => {
      if (gone) return;
      gone = true; clearTimeout(timer);
      if (calm.matches) return end();
      const o = { duration: auto ? 1500 : 900, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" };
      spin(side, auto ? 1080 : 360, o);
      small.forEach((el) => el.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }));
      const to = away();
      card.animate([{ transform: "none" }, ...(auto ? [{ transform: "scale(1.06)", offset: 0.3 }] : []), { transform: to }], o).finished.then(end, end);
    };
    const from = auto ? "translate(-70vw,60vh) rotate(-40deg) scale(.35)" : away();
    tucked(true);
    if (!calm.matches) {
      const o = { duration: auto ? 1900 : 1000, easing: "cubic-bezier(.16,.8,.3,1)" };
      spin(auto ? -1080 : -360, 0, o);
      card.animate([{ transform: from }, { transform: "none" }], o);
      small.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "backwards" }));
      if (auto) timer = setTimeout(leave, 4600);
    }
    if (night) timer = setTimeout(() => flip(`${night.city.split(",")[0]} is on your card for good.`), calm.matches ? 0 : 1200); // the engraving starts as it lands (.is-new)
    d.addEventListener("cancel", (e) => { e.preventDefault(); leave(); });
    d.addEventListener("click", (e) => {
      if (e.target.closest("[data-flip], .fcard")) flip();
      else if (!e.target.closest(".show__row")) leave();
    });
    $("[data-save]", d).addEventListener("click", save);
    d.addEventListener("pointermove", (e) => { // it leans toward the cursor or finger and the light moves across it
      x = e.clientX / innerWidth - 0.5; y = e.clientY / innerHeight - 0.5;
      lean();
    });
  }
  hideJoin();
  addEventListener("xh:joined", hideJoin);
  drawDock();
  // the name in the Sheet is the one the Sheet tidied up (and the only one a fan has who joined before names were saved here)
  function wallName() {
    if (!dock) return;
    window.XH.wall().then((w) => {
      const me = w && w.names && w.names.find((f) => f.n === cardFan());
      if (me && me.name !== store("xh_name")) { store("xh_name", me.name); drawDock(); }
    });
  }
  wallName();
  addEventListener("xh:joined", ({ detail: r }) => {
    drawDock();
    setTimeout(wallName, 900); // js/fans.js fetches the names again at 400
    if (r.night) return void setTimeout(() => showNight(r.night), 1900);
    if (!r.founding || r.already) return;
    if (dock) dock.classList.add("is-out");
    setTimeout(() => showCard(true), 1900); // after "You're in" has had its two beats
  });

  const formHTML = (id) => `
    <form class="field" novalidate>
      <label class="visually-hidden" for="${id}-name">Your name</label>
      <input id="${id}-name" name="fan_name" maxlength="24" autocapitalize="words" autocomplete="given-name" placeholder="Your name" required>
      <label class="visually-hidden" for="${id}">Email address</label>
      <input id="${id}" type="email" name="email" autocomplete="email" inputmode="email" placeholder="you@email.com" required>
      <button class="btn btn--hit" type="submit">Join the list</button>
    </form>
    <div class="form-msg" role="status" aria-live="polite"></div>`;

  /* ---------- At a show: the QR code there opens fans.html?at=<code> ---------- */
  function note(title, text) {
    const d = document.createElement("dialog");
    d.className = "dialog";
    d.innerHTML = `<div class="dialog__card paper"><button class="dialog__close" type="button" aria-label="Close">&times;</button><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`;
    document.body.append(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".dialog__close")) d.close(); });
    d.addEventListener("close", () => d.remove());
    d.showModal();
  }
  function showNight(n) {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    drawDock();
    if (cardFan()) showCard(false, n);
    else note("You're checked in.", `${n.city.split(",")[0]}. Thanks for coming out tonight.`);
  }
  const at = /^[a-z0-9]{5}$/.exec(params.get("at") || "");
  if (at) {
    params.delete("at"); // off the address bar, so it isn't passed on by accident
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : "") + location.hash);
    send({ type: "attend", night: at[0] }).then((r) => {
      if (r.ok) { addNight(r.night); showNight(r.night); }
      else if (r.error === "join") window.XH.join("", at[0]);
      else if (r.error === "closed") note("Not right now.", "This code only works on the night of the show.");
      else note("That code didn't work.", "Scan the one at the show again.");
    }).catch(() => note("No signal.", "Scan the code again in a moment. It works all night."));
  }

  function buildDialog(city, night) {
    const d = document.createElement("dialog");
    d.className = "dialog";
    d.setAttribute("aria-labelledby", "join-title");
    d.innerHTML = `
      <div class="dialog__card paper">
                <button class="dialog__close" type="button" aria-label="Close">&times;</button>
        <h2 id="join-title">${night ? "You made it tonight." : city ? `Hear first when I play ${esc(city)}.` : "Get the next postcard first."}</h2>
        <p>${night ? "Add your name and tonight goes on your card. Already on the list? Use the same email." : city ? "You'll also get new songs and postcard drops." : "New songs, postcard drops and shows near you."} The first 1,000 on the list are Founding Fans: new songs first, for life.</p>
        ${formHTML("join-email")}
      </div>`;
    document.body.appendChild(d);
    $(".dialog__close", d).addEventListener("click", () => d.close());
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    wireForm(d, night ? "show" : city ? "city" : "button", () => hidePop(), city, night);
    return d;
  }
  let dialog, dialogFor = "";
  // city: they asked to hear when Xander plays there (Tour page), so the sign-up carries it
  // night: the code they scanned at a show
  window.XH.join = (city = "", night = "") => {
    if (dialog && (city || night || dialogFor)) { dialog.remove(); dialog = null; }
    dialogFor = city || night;
    dialog = dialog || buildDialog(city, night);
    dialog.showModal();
    window.XH.track("open_join", city);
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-join]")) return;
    e.preventDefault();
    window.XH.join();
  });

  /* ---------- The pop-up: a ticket that slides up on its own, once ----------
     Shows 8 seconds in. Never blocks the page,
     never comes back for 7 days after it's closed, never after joining. */
  let pop = null;
  function hidePop() { if (pop) pop.classList.remove("is-in"); }
  function showPop() {
    if (pop || joined() || editing || ["admin.html", "404.html", "fans.html", "contact.html"].includes(page)) return;
    if (page === "index.html" && matchMedia("(max-width: 760px)").matches) return; // phones: the home page already asks twice
    const until = Number(store("xh_pop_until") || 0);
    if (Date.now() < until) return;
    pop = document.createElement("aside");
    pop.className = "pop";
    pop.setAttribute("aria-label", "Join the mailing list");
    pop.innerHTML = `
      <button class="pop__close" type="button" aria-label="Close">&times;</button>
            <h2>Get the next postcard first.</h2>
      <p>The first 1,000 are Founding Fans, for life.</p>
      ${formHTML("pop-email")}`;
    document.body.appendChild(pop);
    let done = 0; // it stays up to ask for their city, and leaves once they've answered
    wireForm(pop, "popup", () => { if (done++) setTimeout(hidePop, 2400); });
    $(".pop__close", pop).addEventListener("click", () => {
      hidePop();
      store("xh_pop_until", String(Date.now() + 7 * 864e5));
      window.XH.track("popup_dismiss");
    });
    void pop.offsetWidth; // lay it out off-screen first so it slides in
    pop.classList.add("is-in");
    window.XH.track("popup_shown");
    const foot = $(".site-footer");
    if (foot) new IntersectionObserver(([e]) => pop.classList.toggle("is-tucked", e.isIntersecting)).observe(foot);
  }
  if (!joined() && !editing) {
    // 8 seconds in, and only once they've scrolled past the first screen
    setTimeout(function wait() {
      if (scrollY > innerHeight) return showPop();
      addEventListener("scroll", wait, { once: true, passive: true });
    }, 8000);
  }

  /* ---------- Social icons (footer) ---------- */
  const L = S.links || {};
  const icons = window.XH.icons = {
    spotify: '<path d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm4.8 15.1a.65.65 0 0 1-.9.22c-2.46-1.5-5.56-1.84-9.2-1.01a.65.65 0 1 1-.3-1.27c3.99-.91 7.4-.52 10.17 1.17.31.19.4.59.23.89Zm1.28-2.85a.82.82 0 0 1-1.12.27c-2.82-1.73-7.12-2.23-10.45-1.22a.82.82 0 1 1-.47-1.57c3.8-1.15 8.54-.6 11.77 1.39.38.23.5.74.27 1.13Zm.11-2.97C14.8 8.77 9.2 8.58 5.96 9.56a.98.98 0 1 1-.57-1.88c3.72-1.13 9.9-.91 13.81 1.41a.98.98 0 0 1-1 1.69Z"/>',
    instagram: '<path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/>',
    tiktok: '<path d="M16.6 2h-3.3v13.3a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.3 6.2V8.6a7.7 7.7 0 0 0 4.4 1.4V6.7a4.4 4.4 0 0 1-4.4-4.4Z"/>',
    youtube: '<path d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.8 12 4.8 12 4.8s-6.8 0-8.5.4a2.8 2.8 0 0 0-2 2C1 8.9 1 12 1 12s0 3.1.5 4.8a2.8 2.8 0 0 0 2 2c1.7.4 8.5.4 8.5.4s6.8 0 8.5-.4a2.8 2.8 0 0 0 2-2c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8ZM9.8 15.1V8.9l5.7 3.1-5.7 3.1Z"/>'
  };
  // one square button per platform that has a link in content/config.js
  const socials = [["spotify", "Spotify"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]]
    .filter(([k]) => L[k])
    .map(([k, n]) => `<a class="follow__btn" href="${esc(L[k])}" target="_blank" rel="noopener" data-track="${k}" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icons[k]}</svg></a>`).join("");

  /* ---------- Footer ---------- */
  const footer = $(".site-footer");
  if (footer) {
    footer.innerHTML = `
      <div>
        <h2><a href="./" style="text-decoration:none">Xander Hudson</a></h2>
        <p class="scrap" style="margin:6px 0 0">written in New York</p>
      </div>
      <div>
        <span class="label">Directory</span>
        <ul class="directory">
          <li><a href="merch.html"><b>1</b>Music</a></li>
          <li><a href="fans.html"><b>2</b>Fans</a></li>
          <li><a href="./#shows"><b>X</b>Shows</a></li>
          <li><a href="about.html">About</a></li>
          <li><a href="about.html#contact">Contact</a></li>
        </ul>
      </div>
      <div>
        <span class="label">Labels, booking, press</span>
        <span data-epk hidden><a href="contact.html">EPK</a><br></span>
        <a href="mailto:${esc(S.industryEmail || S.contactEmail)}">${esc(S.industryEmail || S.contactEmail)}</a>
      </div>
      ${socials ? `<nav class="follow" aria-label="Follow Xander">${socials}</nav>` : ""}
      <small>&copy; ${new Date().getFullYear()} Xander Hudson · New York, NY</small>`;
  }

  /* ---------- The EPK stays hidden while epkHidden is true (content/config.js); contact.html?epk previews it ---------- */
  if (S.epkHidden === false || new URLSearchParams(location.search).has("epk")) document.querySelectorAll("[data-epk]").forEach((el) => (el.hidden = false));

  /* ---------- Fill link-in-bio buttons from config ---------- */
  document.querySelectorAll("[data-link]").forEach((a) => {
    const url = (S.links || {})[a.dataset.link];
    if (url) a.href = url; else a.remove();
  });
})();

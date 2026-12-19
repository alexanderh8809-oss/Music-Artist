/* Industry: the message slip sends to the Google Sheet ("Inquiries" tab), which
   emails it to you. If the Sheet can't take it, the visitor's email app opens instead.
   The fact sheet reads its numbers from content/config.js. */
(function () {
  const S = window.SITE || {};
  const { $, esc, send } = window.XH;
  const API = window.XH.api;
  const to = (S.industryEmail || S.contactEmail || "").trim();

  /* ---------- The EPK: click spots on the design (content/epk.js) ---------- */
  const E = window.EPK || {}, L = S.links || {};
  // a spot with no link yet still lights up and says "Coming soon", so the design never feels dead
  const soon = (el) => { el.classList.add("is-soon"); if (el.tagName === "A") el.tabIndex = 0; el.onclick = (e) => { e.preventDefault(); el.classList.add("is-ping"); clearTimeout(el.pingT); el.pingT = setTimeout(() => el.classList.remove("is-ping"), 1400); }; };
  const out = (a, u) => { if (u) { a.href = u; a.target = "_blank"; a.rel = "noopener"; } else soon(a); };
  document.querySelectorAll(".epk [data-social]").forEach((a) => { out(a, (E.socials || {})[a.dataset.social] || L[a.dataset.social]); a.dataset.track = a.dataset.social; });
  document.querySelectorAll(".epk [data-word]").forEach((a) => out(a, (E.words || {})[a.dataset.word]));
  const mails = { music: to, manager: E.manager };
  document.querySelectorAll(".epk [data-mail]").forEach((a) => { const m = mails[a.dataset.mail]; if (m) a.href = "mailto:" + m; else soon(a); });

  // playlists: the cover you point at grows and says what the playlist is; on phones the first tap opens it, the second follows the link
  const touch = matchMedia("(hover: none)").matches;
  document.querySelectorAll(".epk .pl").forEach((a) => {
    const p = (E.playlists || [])[a.dataset.playlist] || {};
    a.setAttribute("aria-label", p.name || "Playlist");
    $(".pl__card", a).innerHTML = `<b>${esc(p.name || "Playlist")}</b>${p.about ? `<span>${esc(p.about)}</span>` : ""}<i>${p.url ? "Open on Spotify ↗" : "Coming soon"}</i>`;
    out(a, p.url);
    a.addEventListener("click", (e) => {
      if (!touch || a.classList.contains("is-open")) return;
      e.preventDefault();
      document.querySelectorAll(".epk .pl").forEach((o) => o.classList.toggle("is-open", o === a));
    });
  });

  // songs and the live video play in the side player (bottom right): songs on Spotify, the video on YouTube.
  // A song's record spins while it plays. A clip in music/ (audio) plays without a player.
  const player = $(".epk__player"), ytWrap = $(".epk__ytwrap", player), spWrap = $(".epk__spwrap", player);
  const audio = new Audio(), discs = [...document.querySelectorAll(".epk [data-song]")], vbox = $(".epk__video"), V = E.video || "";
  let yt = null, ytLoad = null, sp = null, spLoad = null, now = "", mode = "";
  const spin = (id) => { discs.forEach((d) => d.classList.toggle("is-playing", !!id && d.dataset.song === id)); vbox.classList.toggle("is-playing", id === "video"); };
  const ytId = (u) => (String(u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const spUri = (u) => { const m = String(u || "").match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|episode)\/(\w+)/); return m && `spotify:${m[1]}:${m[2]}`; };
  const script = (src) => { const js = document.createElement("script"); js.src = src; js.async = true; document.head.appendChild(js); };
  const loadYT = () => ytLoad || (ytLoad = new Promise((ok) => { window.onYouTubeIframeAPIReady = ok; script("https://www.youtube.com/iframe_api"); }));
  const loadSP = () => spLoad || (spLoad = new Promise((ok) => { window.onSpotifyIframeApiReady = ok; script("https://open.spotify.com/embed/iframe-api/v1"); }));
  // switch the side player to one source, pausing the others
  function use(m) {
    mode = m;
    player.hidden = m === "audio";
    ytWrap.hidden = m !== "yt"; spWrap.hidden = m !== "sp";
    if (m !== "yt" && yt) yt.pauseVideo();
    if (m !== "sp" && sp) sp.pause();
    if (m !== "audio") audio.pause();
  }
  audio.onplay = () => spin(now);
  audio.onpause = audio.onended = () => spin("");
  $(".epk__player > button").onclick = () => { if (yt) yt.stopVideo(); if (sp) sp.pause(); player.hidden = true; spin(""); };

  function play(id, s) {
    window.XH.track("epk_play", id);
    const again = now === id; now = id;
    const vid = ytId(s.youtube), uri = spUri(s.spotify);
    if (s.audio) {
      use("audio");
      if (again && !audio.paused) return audio.pause();
      if (!again || !audio.src) audio.src = s.audio;
      return audio.play();
    }
    if (uri) { // Spotify, in the side player
      if (again && mode === "sp" && !player.hidden && sp) return sp.togglePlay();
      use("sp");
      return loadSP().then((API) => {
        if (sp) { sp.loadUri(uri); return sp.play(); }
        API.createController($(".epk__sp", player), { uri, width: "100%", height: 152 }, (c) => {
          sp = c;
          c.addListener("ready", () => c.play());
          c.addListener("playback_update", (e) => spin(e.data.isPaused ? "" : now));
        });
      });
    }
    if (vid) { // YouTube, in the side player
      if (again && mode === "yt" && !player.hidden && yt) return yt.getPlayerState() === 1 ? yt.pauseVideo() : yt.playVideo();
      use("yt");
      return loadYT().then(() => {
        if (yt) return yt.loadVideoById(vid);
        yt = new YT.Player($(".epk__yt", player), { videoId: vid, playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
          events: { onReady: (e) => e.target.playVideo(), onStateChange: (e) => spin(e.data === 1 ? now : "") } });
      });
    }
  }
  discs.forEach((b) => {
    const s = (E.songs || {})[b.dataset.song] || {};
    if (!s.audio && !spUri(s.spotify) && !ytId(s.youtube)) return soon(b);
    b.addEventListener("pointerenter", () => (spUri(s.spotify) ? loadSP() : ytId(s.youtube) && loadYT()), { once: true });
    b.onclick = () => play(b.dataset.song, s);
  });
  document.querySelectorAll(".epk [data-play]").forEach((a) => a.onclick = (e) => { e.preventDefault(); $(`.epk [data-song="${a.dataset.play}"]`)?.click(); });

  // live performance: the video's picture sits in the gray box. Tap = it pops up in the side player; ⤢ = full screen.
  // An .mp4 instead of a YouTube link plays inside the box.
  const vid = ytId(V);
  if (!V) soon($("button", vbox));
  else {
    const go = $("button", vbox);
    if (vid) {
      go.innerHTML = `<img src="https://i.ytimg.com/vi/${vid}/maxresdefault.jpg" alt=""><span class="epk__playmark" aria-hidden="true"></span>`;
      // no big picture for this video: YouTube sends a tiny gray one, so use the standard picture (cropped past its black bars)
      $("img", go).onload = function () { if (this.naturalWidth < 200) { this.onload = null; this.classList.add("is-hq"); this.src = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`; } };
      vbox.insertAdjacentHTML("beforeend", `<button class="epk__full" type="button" aria-label="Watch full screen">⤢</button>`);
      $(".epk__full", vbox).onclick = () => {
        const fs = ytWrap.requestFullscreen || ytWrap.webkitRequestFullscreen;
        if (!fs) return window.open(V, "_blank", "noopener"); // phones without full screen for this: open it on YouTube
        if (!(now === "video" && mode === "yt" && !player.hidden)) play("video", { youtube: V });
        fs.call(ytWrap);
      };
    }
    vbox.addEventListener("pointerenter", () => vid && loadYT(), { once: true });
    go.onclick = () => {
      if (vid) return play("video", { youtube: V });
      window.XH.track("epk_video", "");
      vbox.innerHTML = `<video src="${esc(V)}" controls autoplay playsinline></video>`;
    };
  }

  // follower numbers: the design prints these; when the real number has moved on, a fresh one is drawn over it
  const printed = { tiktok: "38k", spotify: "112k", instagram: "17K", youtube: "23K" };
  const short = (n, big) => {
    const k = big ? "K" : "k";
    if (n >= 1e6) return (Math.floor(n / 1e5) / 10).toString() + "M";
    if (n >= 1e3) return Math.floor(n / 1e3) + k;
    return String(n);
  };
  const words = E.text || {};
  let counts = {}, handle = words.handle;
  const drawStats = () => document.querySelectorAll(".epk__stat").forEach((el) => {
    const k = el.dataset.stat, n = Number(counts[k]), num = n ? short(n, "big" in el.dataset) : printed[k];
    el.hidden = num === printed[k] && (k !== "tiktok" || handle === words.handle);
    el.innerHTML = `<span>${esc(num + (k === "tiktok" ? " " + handle : el.dataset.suffix || ""))}</span>`;
    if (!el.hidden) fit(el);
  });
  if (API) fetch(`${API}?socials=1`).then((r) => r.json()).then((d) => { counts = d.socials || {}; drawStats(); }).catch(() => {});

  /* ---------- Words changed on the dashboard ("EPK words") ---------- */
  // A box whose words match the design stays as printed; a changed one is drawn live, shrunk to fit its box.
  const spots = [...document.querySelectorAll(".epk [data-find]")];
  // the bio's pop-out words, found again wherever they now sit in the new text
  function popWords(box) {
    spots.forEach((spot) => {
      const find = new RegExp(`(?<![\\w@])(?:${spot.dataset.find})(?!\\w)`), walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let t; (t = walk.nextNode());) {
        const m = !t.parentElement.closest("a") && t.data.match(find);
        if (!m) continue;
        const a = spot.cloneNode(false);
        a.hidden = false; a.removeAttribute("style"); a.textContent = m[0];
        a.className = "epk__word epk__word--live";
        if (spot.classList.contains("is-soon")) soon(a); else a.onclick = spot.onclick;
        // the quotes or comma touching the word stay on its line
        const end = m.index + m[0].length, pre = t.data.slice(0, m.index).match(/\S*$/)[0], post = t.data.slice(end).match(/^\S*/)[0];
        const keep = document.createElement("span");
        keep.style.whiteSpace = "nowrap"; keep.append(pre, a, post);
        t.after(keep, t.data.slice(end + post.length)); t.data = t.data.slice(0, m.index - pre.length);
        break;
      }
    });
  }
  function fit(el) {
    const inner = el.firstElementChild;
    for (let s = 1; s > 0.4; s -= 0.02) {
      el.style.setProperty("--fit", s);
      if (inner.offsetWidth <= el.clientWidth && inner.offsetHeight <= el.clientHeight) return;
    }
  }
  function drawWords(saved) {
    document.querySelectorAll(".epk [data-text]").forEach((el) => {
      const k = el.dataset.text, text = (saved[k] || words[k] || "").trim(), live = text !== words[k], link = el.tagName === "A";
      el.classList.toggle("is-live", live);
      if (!link) el.hidden = !live;
      if (k === "bio") spots.forEach((s) => (s.hidden = live));
      el.innerHTML = !live ? "" : k === "highlights" ? `<ul>${text.split(/\n+/).map((l) => `<li>${esc(l.trim())}</li>`).join("")}</ul>` : `<span>${esc(text)}</span>`;
      if (link) el.setAttribute("aria-label", text);
      if (el.dataset.mail) { const m = text.match(/[^\s@:<]+@[^\s@>]+\.[^\s@>]+/); if (m) el.href = "mailto:" + m[0]; }
      if (!live) return;
      if (k === "bio") popWords(el);
      fit(el);
    });
    handle = (saved.handle || words.handle || "").trim();
    drawStats();
  }
  if (API) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("xh_epk_words")) || {}; } catch {}
    drawWords(saved);
    fetch(`${API}?epkwords=1`).then((r) => r.json()).then((d) => {
      if (!d.ok) return;
      saved = d.words || {};
      try { localStorage.setItem("xh_epk_words", JSON.stringify(saved)); } catch {}
      drawWords(saved);
    }).catch(() => {});
    const refit = () => document.querySelectorAll(".epk .is-live, .epk__stat:not([hidden])").forEach(fit);
    document.fonts.addEventListener("loadingdone", refit);
    window.addEventListener("resize", refit);
  }

  /* ---------- The slip ---------- */
  const form = $(".slip__form"), msg = $(".form-msg", form), btn = $("button[type=submit]", form);
  const val = (n) => (form.elements[n].value || "").trim();
  const data = () => ({
    about: (form.querySelector("[name=about]:checked") || {}).value || "",
    name: val("name"), company: val("company"), role: val("role"), email: val("email"), phone: val("phone"), message: val("message"), website: val("website")
  });

  // when the Sheet isn't available: the same message, ready to send from their email app
  function byEmail(d) {
    const subject = `Industry inquiry: ${d.about || "General"} from ${d.company || d.name}`;
    const body = [`${d.name}${d.role ? ", " + d.role : ""}${d.company ? ", " + d.company : ""}`, d.email + (d.phone ? " / " + d.phone : ""), "", d.message].join("\n");
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function sent(d) {
    form.innerHTML = `<div class="slip__done" tabindex="-1">
      <h3>Message received.</h3>
      <p>Thanks, ${esc(d.name.split(" ")[0])}. It's on Xander's desk, and the reply will come to ${esc(d.email)}.</p>
    </div>`;
    $(".slip__done", form).focus();
  }

  form.addEventListener("input", (e) => e.target.closest(".line, .slip__msg")?.classList.remove("is-bad"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = data();
    msg.className = "form-msg";
    const bad = [];
    if (!d.name) bad.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) bad.push("email");
    if (d.message.length < 2) bad.push("message");
    bad.forEach((n) => form.elements[n].closest(".line, .slip__msg").classList.add("is-bad"));
    if (bad.length) {
      msg.textContent = `Add your ${bad.map((n) => (n === "email" ? "email address" : n)).join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
      msg.classList.add("err");
      form.elements[bad[0]].focus();
      return;
    }
    if (!API) return byEmail(d);
    btn.disabled = true; msg.textContent = "Sending…";
    send({ type: "inquiry", ...d }).then((res) => {
      if (res.ok) return sent(d); // the Sheet logs it as an event itself
      if (res.error === "fields") { msg.textContent = "Check your name, email and message."; msg.classList.add("err"); return; }
      byEmail(d); // an older Sheet that doesn't know this form yet
    }).catch(() => byEmail(d)).finally(() => { btn.disabled = false; });
  });
})();

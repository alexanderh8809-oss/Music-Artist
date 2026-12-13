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

  // songs: a clip plays right here, or a YouTube link plays in the small player at the bottom. The record spins while it plays.
  const player = $(".epk__player"), audio = new Audio(), discs = [...document.querySelectorAll(".epk [data-song]")];
  let yt = null, ytLoad = null, now = "";
  const spin = (id) => discs.forEach((d) => d.classList.toggle("is-playing", !!id && d.dataset.song === id));
  const ytId = (u) => (String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const loadYT = () => ytLoad || (ytLoad = new Promise((ok) => {
    window.onYouTubeIframeAPIReady = ok;
    const js = document.createElement("script"); js.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(js);
  }));
  audio.onplay = () => spin(now);
  audio.onpause = audio.onended = () => spin("");
  $(".epk__player button").onclick = () => { player.hidden = true; if (yt) yt.stopVideo(); spin(""); };
  function play(id) {
    const s = (E.songs || {})[id] || {}, vid = ytId(s.youtube);
    window.XH.track("epk_play", id);
    const same = now === id; now = id;
    if (s.audio) {
      if (yt) yt.pauseVideo();
      player.hidden = true;
      if (same && !audio.paused) return audio.pause();
      if (!same) audio.src = s.audio;
      return audio.play();
    }
    audio.pause();
    if (same && yt && player.hidden === false) return yt.getPlayerState() === 1 ? yt.pauseVideo() : yt.playVideo();
    player.hidden = false;
    loadYT().then(() => {
      if (yt) return yt.loadVideoById(vid);
      yt = new YT.Player($(".epk__yt", player), { videoId: vid, playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
        events: { onReady: (e) => e.target.playVideo(), onStateChange: (e) => spin(e.data === 1 ? now : "") } });
    });
  }
  discs.forEach((b) => {
    const s = (E.songs || {})[b.dataset.song] || {};
    if (!s.audio && !ytId(s.youtube)) return soon(b);
    b.addEventListener("pointerenter", () => { if (s.youtube) loadYT(); }, { once: true });
    b.onclick = () => play(b.dataset.song);
  });
  document.querySelectorAll(".epk [data-play]").forEach((a) => a.onclick = (e) => { e.preventDefault(); play(a.dataset.play); });

  // live performance: plays inside the gray box
  const vbox = $(".epk__video"), V = E.video || "";
  if (!V) soon($("button", vbox));
  else $("button", vbox).onclick = () => {
    window.XH.track("epk_video", "");
    const id = (V.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
    vbox.innerHTML = id
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="Live performance"></iframe>`
      : `<video src="${esc(V)}" controls autoplay playsinline></video>`;
  };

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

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
  document.querySelectorAll(".epk [data-social]").forEach((a) => { out(a, L[a.dataset.social]); a.dataset.track = a.dataset.social; });
  document.querySelectorAll(".epk [data-playlist]").forEach((a) => out(a, (E.playlists || [])[a.dataset.playlist]));
  const mails = { music: to, manager: E.manager };
  document.querySelectorAll(".epk [data-mail]").forEach((a) => { const m = mails[a.dataset.mail]; if (m) a.href = "mailto:" + m; else soon(a); });

  // songs: a clip plays right here; otherwise the Spotify player opens at the bottom
  const player = $(".epk__player"), audio = new Audio();
  $(".epk__player button").onclick = () => { player.hidden = true; player.querySelector("iframe")?.remove(); };
  document.querySelectorAll(".epk [data-song]").forEach((b) => {
    const s = (E.songs || {})[b.dataset.song] || {};
    if (!s.audio && !s.spotify) return soon(b);
    b.onclick = () => {
      window.XH.track("epk_play", b.dataset.song);
      if (s.audio) {
        const same = audio.src.endsWith(s.audio);
        document.querySelectorAll(".epk [data-song]").forEach((o) => o.classList.remove("is-playing"));
        if (same && !audio.paused) return audio.pause();
        if (!same) audio.src = s.audio;
        audio.play(); b.classList.add("is-playing");
        audio.onended = audio.onpause = () => b.classList.remove("is-playing");
      } else {
        player.querySelector("iframe")?.remove();
        player.insertAdjacentHTML("afterbegin", `<iframe src="${esc(s.spotify.replace("open.spotify.com/", "open.spotify.com/embed/"))}?autoplay=1" allow="autoplay; encrypted-media" title="Spotify player"></iframe>`);
        player.hidden = false;
      }
    };
  });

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

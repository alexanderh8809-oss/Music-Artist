/* Lobby: the opening,
   song postcards and the subway line of shows. */
(function () {
  const { $, esc } = window.XH;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Scrolling pulls you toward the door ---------- */
  const stage = $(".stage"), header = $(".site-header");
  let raf = 0;
  function paint() {
    raf = 0;
    const span = stage.offsetHeight - innerHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, scrollY / span)) : 0;
    stage.style.setProperty("--p", p.toFixed(3));
    header.classList.toggle("is-solid", scrollY > stage.offsetHeight - innerHeight * 0.6);
  }
  if (!reduced) addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  paint();

  /* ---------- Top TikToks: each one loads only when tapped ---------- */
  const tiks = ((window.SITE || {}).tiktoks || []).map((t) => ({ ...t, id: (String(t.video || "").match(/video\/(\d+)/) || [])[1] })).filter((t) => t.id);
  const list = $(".tiks");
  if (!tiks.length) $(".played").hidden = true;
  else {
    const esc = (v) => String(v || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    list.innerHTML = tiks.map((t) => `<li>
      <div class="phone"><button class="phone__play" type="button" data-id="${t.id}" aria-label="Play ${esc(t.title)} (${esc(t.views)} views)">
        ${t.poster ? `<img class="phone__poster" src="${esc(t.poster)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
        <span class="phone__btn" aria-hidden="true">&#9654;</span>
        <span class="phone__rail" aria-hidden="true"><span><b>&#9654;</b>${esc(t.views)}</span><span><b>&#9825;</b></span><span><b>&#10150;</b></span></span>
        <span class="phone__text" aria-hidden="true"><strong>@xanderhudsonnyc</strong><em>&#9835; ${esc(t.title)}</em></span>
      </button></div>
    </li>`).join("");
    // start centred on the middle video, so the row peeks out on both sides
    const mid = list.children[Math.floor(tiks.length / 2)];
    list.scrollLeft = mid.offsetLeft - (list.clientWidth - mid.offsetWidth) / 2;
    // Opened by a tap, so it plays with the sound on: once TikTok's player says
    // it's ready, tell it to unmute and play (TikTok's embed postMessage API).
    const tell = (f, type) => f.contentWindow && f.contentWindow.postMessage({ type, value: null, "x-tiktok-player": true }, "*");
    addEventListener("message", (e) => {
      const d = e.data;
      if (!d || !d["x-tiktok-player"] || !/tiktok\.com$/.test(new URL(e.origin).hostname)) return;
      const f = [...document.querySelectorAll("iframe")].find((x) => x.contentWindow === e.source);
      if (!f) return;
      if (d.type === "onPlayerReady") { tell(f, "unMute"); tell(f, "play"); }
      if (d.type === "onMute" && d.value === true && !f.dataset.unmuted) { f.dataset.unmuted = "1"; tell(f, "unMute"); }
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest(".phone__play");
      if (!b) return;
      const t = tiks.find((x) => x.id === b.dataset.id);
      // only one plays at a time
      document.querySelectorAll(".tiks iframe").forEach((f) => f.replaceWith(f._btn));
      const f = document.createElement("iframe");
      f.src = `https://www.tiktok.com/player/v1/${t.id}?autoplay=1&rel=0&description=0&music_info=0`;
      f.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
      f.title = `${t.title} on TikTok`;
      f._btn = b;
      b.replaceWith(f);
      window.XH.track("tiktok_play", t.id);
    });
  }

  /* ---------- Listen: Spotify's player in the opening ----------
     The Spotify link in content/config.js (an artist page, album or playlist) plays
     here with its own track list. */
  const S = window.SITE || {};
  const sp = String((S.links || {}).spotify || "").match(/open\.spotify\.com\/(?:intl-\w+\/)?(artist|album|playlist|track)\/(\w+)/);
  const listen = $(".listen");
  if (sp) {
    listen.innerHTML = `<div class="listen__player"></div>`;
    listen.hidden = false;
    document.body.classList.add("has-listen");
    // phones: the player moves under the opening, where there's room for it
    const narrow = matchMedia("(max-width: 960px)"), pin = $(".stage__pin"), slot = $(".listen-slot");
    const seat = () => (narrow.matches ? slot : pin).appendChild(listen);
    seat(); narrow.addEventListener("change", seat);

    // the full player with its track list where there's room (phones, big screens); the slim one on laptops, so it clears the name
    const tall = narrow.matches || matchMedia("(min-width: 1280px) and (min-height: 880px)").matches;
    document.body.style.setProperty("--listen-h", (tall ? 352 : 152) + "px");
    window.onSpotifyIframeApiReady = (API) => {
      API.createController($(".listen__player", listen), { uri: `spotify:${sp[1]}:${sp[2]}`, width: "100%", height: tall ? 352 : 152 }, (c) => {
        // Spotify makes its frame lazy-load, which never starts inside the pinned opening
        const f = $("iframe", listen);
        if (f && f.loading === "lazy") { f.loading = "eager"; f.src = f.src; }
        c.addListener("playback_update", (e) => {
          const d = e.data || {};
          if (d.playingURI && !d.isPaused && d.playingURI !== c.lastURI) window.XH.track("song_play", c.lastURI = d.playingURI);
        });
      });
    };
    const js = document.createElement("script");
    js.src = "https://open.spotify.com/embed/iframe-api/v1";
    js.async = true;
    document.body.appendChild(js);
  }

  /* ---------- The fan wall: two belts drifting opposite ways (content/fanwall.js) ---------- */
  const send = $("[data-fan-send]");
  send.href = `mailto:${S.contactEmail}?subject=${encodeURIComponent("For the fan wall")}&body=${encodeURIComponent("Attach your photo, drawing or video, and tell me your @ so I can credit you.\n\n")}`;

  const pieces = (window.FAN_WALL || []).filter((f) => f && (f.src || f.text));
  const waiting = ["your selfie with Xander", "your drawing", "your cover", "the comment you left", "your concert photo", "your edit"];
  // while the wall is young, empty frames fill it out and ask for more
  const items = pieces.slice();
  for (let i = 0; items.length < 8; i++) items.push({ type: "empty", text: waiting[i % waiting.length] });
  const piece = (f) => {
    const by = esc(f.by || "");
    if (f.type === "comment") return `<blockquote class="fw fw--note"><p>“${esc(f.text)}”</p><cite>${by}${f.from ? " on " + esc(f.from) : ""}</cite></blockquote>`;
    if (f.type === "empty") return `<div class="fw fw--empty${f.text.length > 14 ? " is-wide" : ""}"><span>${esc(f.text)}</span></div>`;
    const art = f.type === "art";
    return `<figure class="fw fw--${art ? "art" : "photo"}">
      <img src="${esc(f.src)}" alt="${art ? "Fan art" : "Fan photo"}${by ? " from " + by : ""}" decoding="async">
      <figcaption>${by ? `<b>${art ? "art by " : ""}${by}</b>` : ""}${f.note ? `<span>${esc(f.note)}</span>` : ""}</figcaption></figure>`;
  };
  const belts = $(".belts");
  function buildBelts() {
    const one = pieces.length < 8 && matchMedia("(max-width: 560px)").matches;
    const rows = one ? [items] : [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)];
    belts.innerHTML = rows.map((row, r) => {
      let set = row.slice();
      while (set.length < 8) set = set.concat(row); // long enough to cross a wide screen
      const html = set.map(piece).join("");
      return `<div class="belt${r ? " belt--back" : ""}"><div class="belt__track">
        <div class="belt__set">${html}</div><div class="belt__set" aria-hidden="true">${html}</div></div></div>`;
    }).join("");
    // a steady walking pace whatever the length: about 35px a second
    const pace = () => belts.querySelectorAll(".belt__track").forEach((t) => t.style.setProperty("--dur", `${Math.max(30, t.scrollWidth / 2 / 35)}s`));
    pace();
    belts.querySelectorAll("img").forEach((img) => img.addEventListener("load", pace, { once: true }));
    // stop moving while it's off screen
    new IntersectionObserver(([e]) => belts.classList.toggle("is-paused", !e.isIntersecting)).observe(belts);
  }
  // build it as it comes near, so the photos load right then
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries, io) => {
      if (entries[0].isIntersecting) { io.disconnect(); buildBelts(); }
    }, { rootMargin: "800px 0px" }).observe(belts);
  } else buildBelts();

  /* ---------- Song postcards ---------- */
  const songs = (window.MERCH || []).filter((m) => !m.featured);
  $(".music__grid").innerHTML = songs.map((m) => `
    <a class="tile" href="merch.html">
      ${m.image ? `<img src="${esc(m.image)}" alt="" decoding="async">` : `<span class="tile__blank" aria-hidden="true">${esc(m.number)}</span>`}
      <span class="tile__title">${esc(m.title)}</span>
    </a>`).join("");

  /* ---------- Shows: every date, soonest first ---------- */
  const dates = (window.TOUR || []).flatMap((r) => r.dates || []).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  $(".shows__list").innerHTML = dates.length
    ? `<ul class="gigs">${dates.map((d) => {
        const dt = new Date(d.date + "T12:00:00"), ok = !isNaN(dt);
        return `<li><time>${ok ? dt.toLocaleString("en-US", { month: "short", day: "numeric" }) : esc(d.date)}</time>
          <span class="gigs__where"><b>${esc(d.city)}</b>${esc(d.venue || "")}</span>
          ${d.tickets ? `<a class="btn btn--sm" href="${esc(d.tickets)}" target="_blank" rel="noopener" data-track="tickets">Tickets</a>` : `<span class="gigs__soon">Tickets soon</span>`}</li>`;
      }).join("")}</ul>`
    : `<p class="shows__none">No shows announced yet. <a href="#join" data-join>Join the list</a> to hear first.</p>`;
})();

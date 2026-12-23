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

  /* ---------- The opening photo is colour graded as the page opens (js/grade.js), whatever photo is in index.html ---------- */
  (async () => {
    const photo = $(".stage__door img");
    if (!photo) return;
    const graded = photo.cloneNode();
    graded.src = URL.createObjectURL(await window.gradePhoto(await (await fetch(photo.src)).blob(), 0));
    await graded.decode();
    photo.after(graded);
  })().catch(() => {}); // the plain photo stays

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
    // Rubber band: pushing past either end drags with growing resistance, then eases back.
    // The curve is Apple's, from @use-gesture (MIT, pmndrs). Wheel/trackpad only: phones do this themselves.
    const rubberband = (d, dim, c = 0.55) => (d * dim * c) / (dim + c * d);
    let push = 0, x = 0, last = 0, going = false;
    // Browsers don't say when the fingers let go, so: no scrolling for a moment, or a steady fade (the trackpad coasting)
    let heard = -1e9, dir = 0, prev = 0, top = 0, falls = 0, coasting = false, pulled = false;
    const settle = (now) => {
      const dt = Math.min(32, Math.max(0, now - last)); last = now;
      const held = pulled && !coasting && now - heard < 120;
      if (!held) push *= Math.exp(-dt / 130);
      x += (Math.sign(push) * rubberband(Math.abs(push), list.clientWidth) - x) * (1 - Math.exp(-dt / 70));
      going = held || Math.abs(push) > 0.5 || Math.abs(x) > 0.1;
      if (!going) push = x = 0;
      list.style.transform = going ? `translate3d(${x}px, 0, 0)` : "";
      if (going) requestAnimationFrame(settle);
    };
    if (!reduced) list.addEventListener("wheel", (e) => {
      const d = e.deltaX || (e.shiftKey ? e.deltaY : 0), size = Math.abs(d), now = performance.now();
      if (!d || e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) > size)) return;
      // a new scroll: after a pause, the other way, or a fresh push while the last one coasts
      if (now - heard > 120 || Math.sign(d) !== dir || (coasting && size > prev * 1.5 + 2)) {
        dir = Math.sign(d); top = falls = 0; coasting = pulled = false;
      }
      falls = size <= prev ? falls + 1 : 0;
      top = Math.max(top, size); prev = size; heard = now;
      if (falls >= 5 && size < top * 0.8) coasting = true;
      const atEnd = d < 0 ? list.scrollLeft <= 1 : list.scrollLeft >= list.scrollWidth - list.clientWidth - 1;
      if (!atEnd) return;
      if (!coasting) pulled = true;
      push -= d; // pulling: follows the fingers; coasting: the leftover speed carries it past while it springs back
      if (!going) { going = true; last = now; requestAnimationFrame(settle); }
    }, { passive: true });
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
  const narrow = matchMedia("(max-width: 960px)"), pin = $(".stage__pin"), slot = $(".listen-slot");
  // phones: the player moves under the opening, where there's room for it
  const show = () => {
    listen.hidden = false;
    document.body.classList.add("has-listen");
    const seat = () => (narrow.matches ? slot : pin).appendChild(listen);
    seat(); narrow.addEventListener("change", seat);
  };

  /* ---------- The next song takes over the opening: its name stands in the street, counting down (content/config.js presave) ---------- */
  let clockTimer;
  const poster = () => {
  clearInterval(clockTimer);
  const ps = S.presave || {}, out = Date.parse(ps.release), DAY = 864e5;
  if (ps.song && !(out + 14 * DAY <= Date.now())) {
    const name = esc(ps.song), photo = "images/tour/new-york.jpg"; // Luke Stackpoole, Unsplash
    const el = document.createElement("div");
    el.className = "next";
    // One drawing, so the letters and the person crossing in front of them always line up
    el.innerHTML = `<svg class="next__scene" viewBox="0 0 1280 1600" aria-hidden="true">
        <defs>
          <clipPath id="nx-street"><rect x="-400" y="0" width="2080" height="1074"/></clipPath>
          <clipPath id="nx-person"><polygon id="nx-shape" points="536,1030 539,1017 547,1004 558,994 576,990.6 602,990.6 605.2,979 606.8,979 605.4,991.6 622,995 638,1002 654,1009 668,1021 675,1032 680,1042 692,1052 678,1044 654,1043.6 632,1045 636,1056 642,1070 646,1090 650,1110 653,1130 664,1146 653,1150 653,1170 658,1194 668,1208 679,1230 680,1239 687,1242 690.6,1255 674,1259 654,1260 643.6,1256 659,1244 657,1228 642,1204 632,1190 628,1188 616,1208 596,1244 591,1263 576,1258 560,1248 553,1240 578,1237 585,1230 594,1208 604,1180 603,1150 598,1118 590,1106 594,1094 608,1088 610,1066 612,1050 596,1037 576,1033 550,1031"/></clipPath>
          <linearGradient id="nx-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1613"/><stop offset=".5" stop-color="#6b4a35"/><stop offset=".68" stop-color="#c9a184"/><stop offset=".8" stop-color="#8d8078"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>
          <linearGradient id="nx-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".2" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
          <linearGradient id="nx-end" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0b0c" stop-opacity="0"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>
          <mask id="nx-wet"><rect x="0" y="1200" width="1280" height="330" fill="url(#nx-fade)"/></mask>
        </defs>
        <image href="${photo}" width="1280" height="1600"/>
        <rect width="1280" height="1600" fill="url(#nx-dusk)" style="mix-blend-mode:multiply"/>
        <g mask="url(#nx-wet)"><text class="next__wet" transform="matrix(1 0 0 -1 0 2270)" x="614" y="1070">${name}</text></g>
        <g clip-path="url(#nx-street)"><g class="next__drift"><text class="next__song" x="614" y="1070">${name}</text></g></g>
        <image href="${photo}" width="1280" height="1600" clip-path="url(#nx-person)"/>
        <use href="#nx-shape" fill="#b98d6c" style="mix-blend-mode:multiply"/>
        <rect y="1250" width="1280" height="352" fill="url(#nx-end)"/>
      </svg>
      <div class="next__foot">
        <div><p class="next__when"></p><p class="next__by">The new song by Xander Hudson</p></div>
        <p class="next__clock" hidden></p>
      </div>`;
    $(".stage__door").replaceChildren(el);
    pin.classList.add("has-next");
    $(".stage__name").innerHTML = `<span class="sr">Xander Hudson. Next song: ${name}</span>`;
    const when = $(".next__when", el), clock = $(".next__clock", el), btn = $(".stage__bio .btn");
    if (ps.url) { btn.removeAttribute("data-join"); btn.href = ps.url; btn.target = "_blank"; btn.rel = "noopener"; btn.dataset.track = "presave"; btn.textContent = "Pre-save"; }
    else { btn.dataset.join = ""; btn.setAttribute("href", "#join"); btn.removeAttribute("target"); delete btn.dataset.track; btn.textContent = "Tell me when it's out"; }
    if (isNaN(out)) when.textContent = "Coming soon";
    else {
      when.textContent = new Date(out).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" });
      clock.innerHTML = ["days", "hrs", "min", "sec"].map((u) => `<span><b></b>${u}</span>`).join("");
      const nums = clock.querySelectorAll("b");
      const tick = () => {
        const s = Math.floor((out - Date.now()) / 1000);
        clock.hidden = s <= 0;
        if (s <= 0) { when.textContent = "Out now"; btn.textContent = ps.url ? "Listen" : "Join my mailing list"; clearInterval(clockTimer); return; }
        [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) => {
          const v = String(n).padStart(2, "0");
          if (nums[i].textContent !== v) nums[i].textContent = v;
        });
      };
      clockTimer = setInterval(tick, 1000); tick();
    }
    // the letters drift a little behind the person as the mouse moves
    if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      const g = $(".next__drift", el);
      pin.addEventListener("pointermove", (e) => { g.style.transform = `translateX(${(0.5 - e.clientX / innerWidth) * 26}px)`; });
    }
  }
  };
  poster();
  addEventListener("xh:next", poster); // Release Engine changed it since this page was drawn
  if (sp) {
    listen.innerHTML = `<div class="listen__player"></div>`;
    show();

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

  /* ---------- Song postcards ---------- */
  const songs = (window.MERCH || []).filter((m) => !m.featured && !m.sealed);
  const grid = $(".music__grid");
  // no covers yet: a plain track list instead of blank squares
  if (!songs.some((m) => m.image)) {
    grid.className = "tracks";
    grid.innerHTML = songs.map((m) => `<a href="merch.html"><span>${esc(m.number)}</span><b>${esc(m.title)}</b>${window.MUSIC_SOON ? "<i>Coming soon</i>" : ""}</a>`).join("");
  } else grid.innerHTML = songs.map((m) => `
    <a class="tile" href="merch.html">
      ${m.image ? `<img src="${esc(m.image)}" alt="" decoding="async">` : `<span class="tile__blank" aria-hidden="true">${esc(m.number)}</span>`}
      <span class="tile__title">${esc(m.title)}</span>
    </a>`).join("") + (window.MERCH || []).filter((m) => m.sealed).slice(0, 3).map((m) => `
    <a class="tile tile--sealed" href="merch.html"><img src="images/merch/sealed-${esc(m.id)}.webp" alt="" decoding="async"><span class="tile__title">Sealed</span></a>`).join("");
})();

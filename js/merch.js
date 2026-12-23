/* Floor 1, Music: the postcard spinner rack. Drag, swipe, arrow keys or buttons
   turn it, and the card it lands on comes out by itself: it flies onto a stack of postcards,
   turns over so you can read its back story, and its song slides out from the side and plays. */
(function () {
  const { $, esc } = window.XH;
  const all = window.MERCH || [];
  const soon = !!window.MUSIC_SOON;
  const cards = all.filter((m) => !m.featured), set = !soon && all.find((m) => m.featured);
  const rack = $(".rack"), stage = $(".rack__stage"), spin = $(".rack__spin"), now = $(".rack__now"), song = $(".song");
  const flat = matchMedia("(prefers-reduced-motion: reduce)").matches || !CSS.supports("transform-style", "preserve-3d");

  // each slot: the postcard in its wire pocket, and a real scanned back for when it's on the far side of the rack
  const backs = ["long", "newyork", "photo"];
  spin.innerHTML = cards.map((m, i) => `<div class="rack__slot" data-i="${i}">
      <article class="pcard">${m.image ? `<img src="${esc(m.image)}" alt="" width="640" height="960" draggable="false">` : `<div class="ph" aria-hidden="true"></div>`}<h3>${esc(m.title)}</h3><button type="button" aria-label="Open ${esc(m.title)}"></button></article>
      <div class="rack__rear rack__rear--${backs[i % 3]}" aria-hidden="true"></div><i class="rack__pocket" aria-hidden="true"></i>
    </div>`).join("");
  const slots = [...spin.children], n = slots.length, step = 360 / n;
  // the stand: a pole up the middle (always turned to face you), a wire ring above and below the cards, and a foot
  spin.insertAdjacentHTML("beforeend", `<i class="rack__pole"></i><i class="rack__ring"></i><i class="rack__ring rack__ring--low"></i><i class="rack__foot"></i>`);
  const pole = $(".rack__pole");
  let angle = 0, R = 0;

  function place() {
    const w = slots[0].offsetWidth;
    R = Math.round(w / 2 / Math.tan(Math.PI / n) + 18);
    spin.style.setProperty("--r", `${R}px`);
    slots.forEach((s, i) => { s.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`; });
    turn(angle, false);
  }
  const front = () => ((Math.round(-angle / step) % n) + n) % n;
  function turn(a, ease = true) {
    angle = a;
    spin.classList.toggle("is-easing", ease);
    spin.style.transform = `translateZ(${-R}px) rotateX(-7deg) rotateY(${angle}deg)`;
    pole.style.transform = `rotateY(${-angle}deg)`;
    const f = front();
    slots.forEach((s, i) => {
      s.classList.toggle("is-front", i === f);
      // cards turning away get darker, so the ring reads as a ring
      const facing = Math.cos((i * step + angle) * Math.PI / 180);
      s.style.setProperty("--shade", (0.62 * (1 - Math.max(facing, -1)) / 2).toFixed(3));
    });
    now.innerHTML = `<b>${esc(cards[f].title)}</b>${esc(cards[f].number)} of ${pad(n)}`;
  }
  const pad = (x) => String(x).padStart(2, "0");
  const snap = () => turn(Math.round(angle / step) * step);
  let v = 0, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; v = 0; };
  // once the rack comes to rest, the card facing you comes out (a new spin before then cancels it)
  let landing = 0, due = false; // due: a spin still owes its card
  const land = () => { clearTimeout(landing); due = true; landing = setTimeout(() => { due = false; if (openId !== cards[front()].id) open(front()); }, 700); };
  const go = (dir) => { stop(); turn(Math.round(angle / step) * step - dir * step); window.XH.track("rack_spin"); land(); };

  if (flat) {
    rack.classList.add("is-flat");
    now.textContent = "";
    spin.addEventListener("click", (e) => {
      const slot = e.target.closest(".rack__slot");
      if (slot) { e.stopPropagation(); e.preventDefault(); open(+slot.dataset.i); }
    }, true);
  } else {
    place();
    addEventListener("resize", () => place());

    // drag to spin; let go and it keeps spinning, slowing down. A mouse that comes
    // back and rests on the rack brakes it; one just passing over doesn't.
    let x0 = null, a0 = 0, moved = false, lastT = 0, lastA = 0, left = false, rest = 0, mx = 0, my = 0;
    const brakes = () => left && rest && performance.now() - rest > 250;
    function coast() {
      let t0 = performance.now();
      const tick = (t) => {
        const dt = Math.min(t - t0, 50); t0 = t;
        v *= Math.pow(brakes() ? 0.993 : 0.9993, dt);
        if (Math.abs(v) < 0.02) { stop(); snap(); land(); return; }
        turn(angle + v * dt, false);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    stage.addEventListener("pointerdown", (e) => {
      due = due || !!raf; stop(); clearTimeout(landing); x0 = e.clientX; a0 = angle; moved = false;
      lastT = e.timeStamp; lastA = angle;
    });
    stage.addEventListener("pointermove", (e) => {
      if (x0 === null) { // not dragging: watch for a mouse resting on the rack
        if (Math.hypot(e.clientX - mx, e.clientY - my) > 4) { mx = e.clientX; my = e.clientY; rest = performance.now(); }
        return;
      }
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) { moved = true; stage.classList.add("is-dragging"); stage.setPointerCapture(e.pointerId); }
      if (!moved) return;
      turn(a0 + dx * 0.35, false);
      const dt = e.timeStamp - lastT;
      if (dt > 0) { v = 0.6 * ((angle - lastA) / dt) + 0.4 * v; lastT = e.timeStamp; lastA = angle; }
    });
    function release(e) {
      if (x0 === null) return;
      x0 = null; stage.classList.remove("is-dragging");
      if (!moved) { if (due && e.type === "pointercancel") { snap(); land(); } return; } // the finger was scrolling the page
      if (e.timeStamp - lastT > 100) v = 0; // held still before letting go
      v = Math.max(-1.5, Math.min(1.5, v));
      left = false; rest = 0; mx = e.clientX; my = e.clientY;
      if (Math.abs(v) > 0.05) { coast(); window.XH.track("rack_spin"); } else { v = 0; snap(); land(); }
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("pointerleave", (e) => { if (x0 === null && e.pointerType === "mouse") { left = true; rest = 0; } });
    // taps: the front card comes out; a side card spins to the front
    stage.addEventListener("click", (e) => {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
      // by where the front card comes to rest, not e.target: a quick tap can land while the rack is still turning
      const r = stage.getBoundingClientRect();
      if (e.target.closest(".is-front") || Math.abs(e.clientX - r.left - r.width / 2) < slots[0].offsetWidth / 2) { e.stopPropagation(); e.preventDefault(); snap(); clearTimeout(landing); open(front()); return; }
      go(e.clientX < r.left + r.width / 2 ? -1 : 1);
    }, true);
    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(front()); }
    });
    $(".rack__controls").addEventListener("click", (e) => {
      const b = e.target.closest("[data-dir]");
      if (b) go(+b.dataset.dir);
    });
  }

  /* ---------- The opened postcard ---------- */
  const S = window.SITE || {};
  const yt = (u) => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
  const sp = (u) => String(u).match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album)\/(\w+)/);
  const buyHref = (m) => m.buy || `mailto:${S.contactEmail}?subject=${encodeURIComponent(`Order: ${m.title} postcard ($${m.price})`)}&body=${encodeURIComponent("Shipping name and address:\n\n")}`;
  const phone = matchMedia("(max-width: 719px)").matches;
  let openId = null, timer = 0, spLoad = null;

  function videoHTML(m) {
    if (!m.video) return "";
    const id = yt(m.video);
    if (id) return `<div class="mail__video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(m.title)} music video" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
    return `<div class="mail__video"><video src="${esc(m.video)}" controls playsinline preload="metadata"></video></div>`;
  }

  const loadSP = () => spLoad || (spLoad = new Promise((ok) => {
    window.onSpotifyIframeApiReady = ok;
    const js = document.createElement("script"); js.src = "https://open.spotify.com/embed/iframe-api/v1"; js.async = true; document.head.appendChild(js);
  }));
  if (cards.some((m) => sp(m.spotify || ""))) rack.addEventListener("pointerenter", loadSP, { once: true });

  // the song in its airmail sleeve: a clip of his own, or the Spotify bubble; the record spins while it plays
  function tune(m, play) {
    const box = $(".tune", song), s = sp(m.spotify || ""), bubble = $(".tune__in", song);
    const spinning = (on) => box.classList.toggle("is-playing", on);
    box.hidden = !m.audio && !s;
    spinning(false);
    $(".tune__disc", song).style.setProperty("--label", m.image ? `url("${new URL(m.image, document.baseURI)}")` : "none");
    bubble.innerHTML = m.audio ? `<audio src="${esc(m.audio)}" controls${play ? " autoplay" : ""}></audio>` : "<div></div>"; // a new one each time also stops the last song
    const el = bubble.firstChild;
    if (m.audio) { el.onplay = () => spinning(true); el.onpause = () => spinning(false); }
    else if (s) loadSP().then((API) => {
      if (!el.isConnected) return; // another card was taken out while Spotify loaded
      API.createController(el, { uri: `spotify:${s[1]}:${s[2]}`, width: "100%", height: 80 }, (c) => {
        if (play) c.addListener("ready", () => c.play());
        c.addListener("playback_update", (e) => { if (openId === m.id) spinning(!e.data.isPaused); });
      });
    });
  }

  function open(i, first) { // first: the page took it out itself, so no sound and no scrolling
    const m = cards[i];
    if (!song) return;
    due = false;
    if (openId === m.id) { if (!$(".out", song).inert) $(".out", song).click(); return; } // already out: turn it over
    openId = m.id;
    clearTimeout(timer);
    if (!$(".stack", song)) song.innerHTML = `
      <div class="stack"></div>
      <div class="tune" hidden><span class="tune__disc" aria-hidden="true"></span><div class="tune__sleeve"><div class="tune__in"></div></div></div>
      <div class="song__more"></div>`;
    $(".stack", song).innerHTML = `<i></i><i></i><i></i>
      <button class="out" type="button" aria-label="Turn the postcard over"><span class="out__turn">
        <span class="out__front">${m.image ? `<img src="${esc(m.image)}" alt="">` : ""}</span>
        <span class="out__back">
          <span class="out__story">${esc(m.story || "")}</span>
          <span class="out__to"><b>${esc(m.title)}</b>No. ${esc(m.number)} of ${pad(n)}<br>Xander Hudson<br>New York, N.Y.</span>
          <img class="out__stamp" src="images/postcard/stamp.webp" alt="" width="360" height="421"><img class="out__mark" src="images/postcard/postmark.webp" alt="" width="300" height="300">
        </span>
      </span></button>`;
    $(".song__more", song).innerHTML = `${videoHTML(m)}
      ${soon ? `<div class="mail__buy if-new">
        <span>Get it the day it drops</span>
        <a class="btn btn--hit btn--sm" href="#join" data-join>Get it first</a>
      </div>` : `<div class="mail__buy">
        <span>The postcard, $${Number(m.price).toFixed(0)}</span>
        <a class="btn btn--hit btn--sm" href="${esc(buyHref(m))}" data-track="buy_${esc(m.id)}"${m.buy ? ' target="_blank" rel="noopener"' : ""}>Buy it</a>
      </div>`}`;
    slots.forEach((s, k) => s.classList.toggle("is-out", k === i)); // its pocket is empty while it's out

    const out = $(".out", song), box = $(".tune", song);
    out.onclick = () => out.classList.toggle("is-back");
    box.classList.remove("is-in");
    tune(m, !first); // starts now, while the tap still counts as permission to play
    if (flat) { out.classList.add("is-back"); box.classList.add("is-in"); }
    else {
      // from its pocket to the stack, then over onto its back
      const a = slots[i].getBoundingClientRect(), b = out.getBoundingClientRect(), upright = b.height;
      const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
      out.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${a.height / upright})` },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - 70}px) scale(1.12)`, offset: 0.5 },
        { transform: "none" }
      ], { duration: 850, easing: "cubic-bezier(.45,.05,.25,1)" });
      out.inert = true; // taps go past it to the rack until it lands
      timer = setTimeout(() => { out.inert = false; out.classList.add("is-back"); box.classList.add("is-in"); }, 800);
    }
    if (first) return;
    window.XH.track("postcard_open", m.id);
    if (phone) $(".stack", song).scrollIntoView({ behavior: flat ? "auto" : "smooth", block: "end" }); // just far enough to see card and song; the rack stays in reach
  }

  if (song) song.innerHTML = soon
    ? `<div class="song__empty"><p>Seven songs. All sealed.</p><span>Spin the rack. The card it lands on comes out, with its story.</span></div>`
    : `<div class="song__empty"><p>Pick a postcard.</p><span>Spin the rack. The card it lands on comes out, with its story and the song.</span></div>`;

  // the first card comes out as the page opens; on a phone it would leave for below the screen, so there it waits
  if (song && cards.length && !phone) landing = setTimeout(() => { if (!openId) open(front(), true); }, 900);

  const note = document.querySelector(".shop-note");
  if (soon && note) note.hidden = true;

  /* ---------- The full set ---------- */
  if (set) {
    const href = set.buy || `mailto:${S.contactEmail}?subject=${encodeURIComponent(`Order: ${set.title} ($${set.price})`)}&body=${encodeURIComponent("Shipping name and address:\n\n")}`;
    $(".sleeve-wrap").innerHTML = `
      <article class="sleeve paper">
        <div>
          <span class="label">The full set</span>
          <h2>${esc(set.title)}</h2>
          <p>All seven cards, ${esc(set.number)}, in one paper sleeve.</p>
        </div>
        <div class="sleeve__buy">
          <span class="sleeve__price">$${Number(set.price).toFixed(0)}</span>
          <a class="btn btn--hit" href="${esc(href)}" data-track="buy_${esc(set.id)}"${set.buy ? ' target="_blank" rel="noopener"' : ""}>Buy the set</a>
        </div>
        <div class="sleeve__fan" aria-hidden="true">${"<span></span>".repeat(7)}</div>
      </article>`;
  }
})();

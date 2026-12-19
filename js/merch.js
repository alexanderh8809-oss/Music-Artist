/* Floor 1, Music: the postcard spinner rack. Drag, swipe, arrow keys or buttons
   turn it; tapping the card facing you opens it on the right: an envelope comes
   out with the song playing, the music video and the links. */
(function () {
  const { $, esc } = window.XH;
  const all = window.MERCH || [];
  const soon = !!window.MUSIC_SOON;
  const cards = all.filter((m) => !m.featured), set = !soon && all.find((m) => m.featured);
  const rack = $(".rack"), stage = $(".rack__stage"), spin = $(".rack__spin"), now = $(".rack__now"), song = $(".song");
  const flat = matchMedia("(prefers-reduced-motion: reduce)").matches || !CSS.supports("transform-style", "preserve-3d");

  // each slot: the postcard, and its plain back for when it's on the far side of the rack
  spin.innerHTML = cards.map((m, i) => `<div class="rack__slot" data-i="${i}">${window.XH.postcard(m, i)}<div class="rack__rear paper" aria-hidden="true"></div></div>`).join("");
  spin.querySelectorAll(".pcard__flip").forEach((b, i) => b.setAttribute("aria-label", `Open ${cards[i].title}`));
  const slots = [...spin.children], n = slots.length, step = 360 / n;
  let angle = 0, R = 0;

  function place() {
    const w = slots[0].offsetWidth;
    R = Math.round(w / 2 / Math.tan(Math.PI / n) + 18);
    slots.forEach((s, i) => { s.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`; });
    turn(angle, false);
  }
  const front = () => ((Math.round(-angle / step) % n) + n) % n;
  /* Sparks spray from one spot, the pole where the cards meet, while the rack turns (js/confetti.js).
     The faster it goes, the more there are. They follow the turn as drawn, so flings and buttons look the same. */
  const STAR = { type: "path", path: "M0-5Q.7-.7 5 0Q.7.7 0 5Q-.7.7-5 0Q-.7-.7 0-5Z", matrix: [1, 0, 0, 1, 0, 0] };
  const GLINT = ["#fff6dc", "#ffd27a", "#ffb05c", "#eac392"];
  const sparkRate = (d) => Math.abs(d) < 0.05 ? 0 : Math.min(5, 0.2 + Math.abs(d) * 0.6); // per frame, d = degrees turned
  const drawn = () => { const m = new DOMMatrix(getComputedStyle(spin).transform); return Math.atan2(m.m31, m.m11) * 180 / Math.PI; };
  let sparking = 0;
  function spark() {
    if (flat || sparking || !window.confetti) return;
    let was = drawn(), still = 0;
    const tick = () => {
      const at = drawn(), d = ((at - was + 540) % 360) - 180, rate = sparkRate(d);
      was = at; still = rate ? 0 : still + 1;
      if (still > 10) { sparking = 0; return; }
      const r = stage.getBoundingClientRect(), page = document.documentElement;
      for (let k = rate && Math.floor(rate + Math.random()); k > 0; k--) window.confetti({
        particleCount: 1, shapes: [STAR], colors: [GLINT[Math.floor(Math.random() * GLINT.length)]], scalar: 0.5 + Math.random() ** 2 * 1.3,
        origin: { x: (r.left + r.width / 2) / page.clientWidth, y: (r.top + 92) / page.clientHeight }, // 92px down: the cards' top edge
        angle: 90 - Math.sign(d) * 20, spread: 120, startVelocity: 7 + Math.min(Math.abs(d), 12) * 0.5, decay: 0.93, gravity: 0.6, ticks: 40 + Math.random() * 40,
        zIndex: 5,
      });
      sparking = requestAnimationFrame(tick);
    };
    sparking = requestAnimationFrame(tick);
  }
  function turn(a, ease = true) {
    if (a !== angle) spark();
    angle = a;
    spin.classList.toggle("is-easing", ease);
    spin.style.transform = `translateZ(${-R}px) rotateX(-7deg) rotateY(${angle}deg)`;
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
  const go = (dir) => { stop(); turn(Math.round(angle / step) * step - dir * step); window.XH.track("rack_spin"); };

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
        if (Math.abs(v) < 0.02) { stop(); snap(); return; }
        turn(angle + v * dt, false);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    stage.addEventListener("pointerdown", (e) => {
      stop(); x0 = e.clientX; a0 = angle; moved = false;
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
      if (!moved) return;
      if (e.timeStamp - lastT > 100) v = 0; // held still before letting go
      v = Math.max(-1.5, Math.min(1.5, v));
      left = false; rest = 0; mx = e.clientX; my = e.clientY;
      if (Math.abs(v) > 0.05) { coast(); window.XH.track("rack_spin"); } else { v = 0; snap(); }
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("pointerleave", (e) => { if (x0 === null && e.pointerType === "mouse") { left = true; rest = 0; } });
    // taps: the front card flips (handled site-wide); a side card spins to the front
    stage.addEventListener("click", (e) => {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
      if (e.target.closest(".rack__slot.is-front")) { e.stopPropagation(); e.preventDefault(); open(front()); return; }
      const r = stage.getBoundingClientRect();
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
  const audio = new Audio();
  audio.preload = "none";
  const mmss = (t) => `${Math.floor(t / 60)}:${pad(Math.floor(t % 60))}`;
  const yt = (u) => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
  const sp = (u) => String(u).match(/open\.spotify\.com\/(track|album)\/([A-Za-z0-9]+)/);
  const buyHref = (m) => m.buy || `mailto:${S.contactEmail}?subject=${encodeURIComponent(`Order: ${m.title} postcard ($${m.price})`)}&body=${encodeURIComponent("Shipping name and address:\n\n")}`;
  let openId = null, timers = [];

  function videoHTML(m) {
    if (!m.video) return "";
    const id = yt(m.video);
    if (id) return `<div class="mail__video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(m.title)} music video" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
    return `<div class="mail__video"><video src="${esc(m.video)}" controls playsinline preload="metadata"></video></div>`;
  }

  function open(i) {
    const m = cards[i];
    if (!song || openId === m.id) return;
    openId = m.id;
    timers.forEach(clearTimeout);
    const s = sp(m.spotify || "");
    song.innerHTML = `
      <div class="mail">
        <div class="mail__env" aria-hidden="true"><span class="mail__back"></span><span class="mail__flap"></span><span class="mail__pocket"><i>${esc(m.number)}</i></span></div>
        <article class="mail__letter paper">
          <span class="label">No. ${esc(m.number)} of ${pad(n)}</span>
          <h2>${esc(m.title)}</h2>
          ${m.audio ? `<div class="player"><button class="player__btn" type="button" aria-label="Pause"></button><span class="player__bar"><i></i></span><span class="player__t">0:00</span></div>`
            : s ? "" : soon ? `<p class="mail__tease">${esc(m.tease || "")}</p><p class="mail__soon"><b>Coming soon.</b> Sealed until release day. The list hears it before anyone else.</p>`
            : `<p class="mail__soon">The song is on its way. Join the list to hear it first.</p>`}
          ${s ? `<iframe class="mail__spotify" src="https://open.spotify.com/embed/${s[1]}/${s[2]}" title="${esc(m.title)} on Spotify" height="80" allow="encrypted-media" loading="lazy"></iframe>` : ""}
          ${videoHTML(m)}
          ${soon ? `<div class="mail__buy">
            <span>Get it the day it drops</span>
            <a class="btn btn--hit btn--sm" href="#join" data-join>Hear it first</a>
          </div>` : `<div class="mail__buy">
            <span>The postcard, $${Number(m.price).toFixed(0)}</span>
            <a class="btn btn--hit btn--sm" href="${esc(buyHref(m))}" data-track="buy_${esc(m.id)}"${m.buy ? ' target="_blank" rel="noopener"' : ""}>Buy it</a>
          </div>`}
        </article>
      </div>`;
    const mail = $(".mail", song), phone = matchMedia("(max-width: 719px)").matches;
    const step = (cls, ms) => timers.push(setTimeout(() => mail.classList.add(cls), ms + (phone ? 450 : 0))); // phones: open once the scroll lands
    step("is-flap", 30); step("is-out", 420); step("is-done", 1000);

    // the song starts as the envelope opens (the tap counts as permission to play)
    audio.pause();
    if (m.audio) {
      audio.src = m.audio;
      audio.currentTime = 0;
      audio.play().catch(() => {});
      window.XH.track("song_play", m.id);
      const btn = $(".player__btn", song), bar = $(".player__bar i", song), t = $(".player__t", song);
      btn.addEventListener("click", () => (audio.paused ? audio.play() : audio.pause()));
      const paint = () => {
        btn.classList.toggle("is-paused", audio.paused);
        btn.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
        bar.style.transform = `scaleX(${audio.duration ? audio.currentTime / audio.duration : 0})`;
        t.textContent = mmss(audio.currentTime || 0);
      };
      audio.ontimeupdate = audio.onplay = audio.onpause = audio.onended = paint;
      paint();
    }
    window.XH.track("postcard_open", m.id);
    if (phone) song.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (song) song.innerHTML = soon
    ? `<div class="song__empty"><p>Seven songs. All sealed.</p><span>Spin the rack and tap the card at the front to peek inside. Release day is coming.</span></div>`
    : `<div class="song__empty"><p>Pick a postcard.</p><span>Spin the rack and tap the card at the front. It opens here, with the song.</span></div>`;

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

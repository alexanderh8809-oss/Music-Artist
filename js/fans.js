/* Founding Fans: the pass (count + sign-up), the Inner Circle, the demo fans break open,
   and the fans' names for the back wall (drawn by js/backwall.js). Data comes from the Google Sheet (backend/Code.gs).
   Only the names fans chose are public; emails never leave the Sheet. */
(function () {
  const { $, esc, pad, wireForm, welcome, wall, share, circle } = window.XH;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

  const count = $(".pass__count");
  const join = $(".pass__join"), msg = $(".form-msg", join);
  const mine = () => Number(store("xh_fan")) || 0;

  /* ---------- The sign-up on the pass ---------- */
  wireForm(join, "fans", () => store("xh_sign_done", "1"));
  if (store("xh_joined") === "1" && mine()) {
    // already joined in this browser: show their number instead of the form
    // (joined before numbers were saved? the form stays, so typing their email again gets their number and link back)
    $("form", join).hidden = true;
    const fan = mine(), key = store("xh_fan_key");
    if (fan && fan <= 1000 && key && !store("xh_sign_done")) welcome(msg, { fan, founding: true, already: true, key }, () => store("xh_sign_done", "1"));
    else if (fan && fan <= 1000) {
      $("#pass-title").innerHTML = `You're No.&nbsp;${pad(fan)}`;
      $(".open__lead").textContent = "Founding Fan, for life. Thank you for being early.";
    }
    else msg.textContent = "You're on the list.";
  }

  /* ---------- Inner Circle: links you send light the strings; friends who join through them fill the ring and uncover the demo's title. ---------- */
  const CIRCLE = 3;
  const ring = $(".ring"), shareBtn = $(".sleeve");
  function drawCircle(c, w) {
    if (!mine()) return;
    $(".share__mine").hidden = false;
    $(".share__locked").hidden = true;
    // an older backend only has the counts that come with the wall
    const known = (c && c.ok) || (w && w.ok), goal = (c && c.goal) || CIRCLE;
    const n = c && c.ok ? c.joins : ((w && w.shares && w.shares[mine()]) || [0, 0])[1], left = goal - n, done = left <= 0;
    ring.style.setProperty("--off", 1 - Math.min(n, goal) / goal);
    if (strings.length !== goal) strings = Array.from({ length: goal }, slack);
    if (joined !== n) { joined = n; strum(); } else show();
    ring.classList.toggle("is-full", done);
    ring.setAttribute("aria-valuenow", Math.min(n, goal));
    $(".ring__n").textContent = done ? "You're in" : known ? n : "";
    $(".ring__of").textContent = done || !known ? "" : `of ${goal} in`;
    const title = (c && c.title) || "";
    $(".vault").hidden = !title;
    $(".vault__label").textContent = done ? "Yours now" : "Still locked";
    $(".vault__title").setAttribute("aria-label", title.replace(/_+/g, " hidden "));
    $(".vault__title").innerHTML = esc(title).replace(/_/g, "<i></i>");
    $(".vault__open").hidden = !(c && c.url);
    if (c && c.url) $(".vault__open").href = c.url;
    $(".share__count").textContent = !known ? "Friends who join through you show up here."
      : done ? (c && c.url ? "The whole demo is yours. Nobody outside the circle has it."
        : c && c.ok && !c.mine ? "Open this page in the browser you joined with to hear the demo."
        : "New demos reach you before anyone else.")
      : left === 1 ? "One more friend and it opens."
      : n ? `${left} more friends and it opens.` : "Every link you send lights a string. Every friend who joins fills the ring.";
    $(".share__friends").textContent = c && c.friends && c.friends.length ? `In because of you: ${c.friends.join(", ")}` : "";
  }
  shareBtn.addEventListener("click", () => share(shareBtn, "I got you into something early. Listen to Xander Hudson")
    .then((sent) => { if (sent) celebrate(); }));

  /* ---------- The soundhole: three strings to play with the cursor or a finger. Each link sent lights one; a friend who joins turns one orange. ---------- */
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const hole = $(".ring__strings"), clock = () => performance.now() / 1000;
  const slack = () => ({ held: false, at: 0.5, pull: 0, let: -9 }); // at: where along it, pull: how far sideways (share of the hole's width), let: when it was let go
  let strings = Array.from({ length: CIRCLE }, slack), joined = 0, raf = 0, lastX = null;
  const sent = () => Number(store("xh_sent")) || 0;

  // how far a plucked string is bent at u (0 to 1 along it), t seconds after it was let go at p: the kink runs both ways and dies down
  function bend(u, p, t, speed) {
    let y = 0;
    for (let n = 1; n < 14; n++) y += Math.sin(n * Math.PI * p) * Math.sin(n * Math.PI * u) * Math.cos(n * speed * t) * Math.exp(-(1.3 + n * 0.5) * t) / (n * n);
    return y / (p * (1 - p) * Math.PI ** 2 / 2);
  }
  const gap = () => 0.74 / Math.max(1, strings.length - 1); // between strings, as a share of the hole's width
  const place = (i) => 0.5 + (i - (strings.length - 1) / 2) * gap();
  function drawHole() {
    const d = Math.min(devicePixelRatio || 1, 2), w = hole.offsetWidth, g = hole.getContext("2d"), now = clock();
    if (hole.width !== Math.round(w * d)) hole.width = hole.height = Math.round(w * d);
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, w);
    strings.forEach((s, i) => {
      const x = place(i) * w, half = Math.sqrt(Math.max(0, 0.25 - (place(i) - 0.5) ** 2)) * w, t = now - s.let, ringing = !s.held && t < 3;
      const on = i < joined ? 2 : i < sent() ? 1 : 0;
      g.strokeStyle = ["#f2ece2", "#ffd9a8", "#ff7a4a"][on]; g.lineWidth = w * (0.018 - i * 0.0025);
      g.shadowBlur = on ? w * 0.06 : 0;
      for (let k = ringing ? 3 : 0; k >= 0; k--) { // the fainter copies are the blur of a string that's shaking
        g.globalAlpha = (on ? 1 : 0.36) * (k ? 0.22 : 1);
        g.shadowColor = k ? "transparent" : "#ff6a3d"; // only the string itself glows
        g.beginPath(); g.moveTo(x, w / 2 - half);
        if (s.held) g.lineTo(x + s.pull * w, w / 2 - half + s.at * half * 2);
        if (ringing) for (let n = 1; n < 60; n++) g.lineTo(x + s.pull * w * bend(n / 60, s.at, Math.max(0, t - k * 0.011), 34 + i * 2), w / 2 - half + n / 30 * half);
        g.lineTo(x, w / 2 + half); g.stroke();
      }
    });
    raf = strings.some((s) => !s.held && now - s.let < 3.1) ? requestAnimationFrame(drawHole) : 0;
  }
  const show = () => { if (!raf) drawHole(); };
  function letGo(s, pull, wait = 0) { s.held = false; s.pull = pull; s.let = calm.matches ? -9 : clock() + wait; }
  function strum() { strings.forEach((s, i) => { s.at = 0.4; letGo(s, 0.07, i * 0.05); }); show(); }
  // the cursor catches a string as it crosses it, drags it along, and it snaps back once pulled too far
  hole.addEventListener("pointermove", (e) => {
    const w = hole.offsetWidth, x = e.offsetX / w;
    strings.forEach((s, i) => {
      const from = place(i), half = Math.sqrt(Math.max(0.01, 0.25 - (from - 0.5) ** 2));
      if (!s.held && (lastX === null || (lastX - from) * (x - from) > 0)) return;
      s.held = true; s.pull = x - from;
      s.at = Math.min(0.88, Math.max(0.12, (e.offsetY / w - 0.5 + half) / (half * 2)));
      const far = gap() * 0.55;
      if (Math.abs(s.pull) > far) letGo(s, Math.sign(s.pull) * far);
    });
    lastX = x; show();
  });
  ["pointerleave", "pointercancel"].forEach((n) => hole.addEventListener(n, () => { lastX = null; strings.forEach((s) => { if (s.held) letGo(s, s.pull); }); show(); }));
  new ResizeObserver(show).observe(hole);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) strum(); }, { threshold: 0.6 }).observe(hole);

  // Picking an app is the closest a website can get to knowing a link was sent. Each link counts once.
  let fresh = false, back = false;
  $(".share__mine").addEventListener("click", (e) => {
    if (!fresh || !e.target.closest("[data-to]")) return;
    fresh = false; back = true;
    store("xh_sent", String(sent() + 1));
    strum();
  });
  document.addEventListener("visibilitychange", () => { if (back && !document.hidden) { back = false; strum(); } }); // they were in the other app when it lit up

  /* A link is copied: guitar picks burst out of the button, and the strings ring. */
  const PICK = '<svg viewBox="0 0 30 34"><path fill="currentColor" d="M15 33C10 33 1 15 1 7.5 1 2 7 1 15 1s14 1 14 6.5C29 15 20 33 15 33Z"/></svg>';
  function celebrate() {
    fresh = true;
    if (calm.matches) return; // the words on the button and the row of apps say it
    const r = shareBtn.getBoundingClientRect(), small = innerWidth < 700, colors = ["#ff6a3d", "#f2ece2", "#eac392", "#ff6a3d", "#2bb8a3"];
    $(".sleeve__face", shareBtn).animate([{ transform: "scale(1)" }, { transform: "scale(1.05,1.1)", offset: 0.25 }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    $(".sleeve__disc", shareBtn).animate([{ transform: "translateX(0) rotate(0)" }, { transform: "translateX(62%) rotate(540deg)", offset: 0.45 }, { transform: "translateX(0) rotate(1080deg)" }], { duration: 1700, easing: "cubic-bezier(.3,.7,.3,1)" });
    ring.animate([{ transform: "scale(1)" }, { transform: "scale(1.09)", offset: 0.2 }, { transform: "scale(1)" }], { duration: 700, easing: "ease-out" });
    strum();
    const sky = document.createElement("div"), N = small ? 18 : 30;
    sky.className = "picks"; sky.setAttribute("aria-hidden", "true");
    sky.innerHTML = PICK.repeat(N);
    document.body.append(sky);
    const all = [...sky.children].map((pick, i) => {
      const rnd = (a, b) => a + Math.random() * (b - a), angle = (-90 + ((i + 0.5) / N * 2 - 1) * 82 + rnd(-6, 6)) * Math.PI / 180;
      const speed = rnd(0.45, 1) * (small ? 1500 : 2300), life = rnd(1.5, 2.1), spin = rnd(300, 800) * (i % 2 ? 1 : -1), flip = rnd(4, 8);
      pick.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${small ? rnd(20, 36) : rnd(26, 54)}px;color:${colors[i % colors.length]}`;
      // thrown hard, slowed by the air, then falling; never quite edge-on, so they always read as picks
      const steps = Array.from({ length: 25 }, (_, k) => {
        const t = k / 24 * life, out = speed * (1 - Math.exp(-4 * t)) / 4, fall = 330 * t * t;
        return { transform: `translate(-50%,-50%) translate(${Math.cos(angle) * out}px,${Math.sin(angle) * out + fall}px) rotate(${spin * t * 0.6}deg) rotateY(${Math.sin(t * flip + i) * 55}deg) scale(${Math.min(1, 0.3 + t * 8)})`, opacity: Math.min(1, (life - t) * 2.5) };
      });
      return pick.animate(steps, { duration: life * 1000, fill: "both" }).finished;
    });
    Promise.allSettled(all).then(() => sky.remove());
  }

  /* ---------- Break open the demo ---------- */
  const box = $(".unlock__body");
  const audio = (src, label) => `<audio class="unlock__audio" controls preload="none" src="${esc(src)}" aria-label="${esc(label)}"></audio>`;
  const isAudio = (u) => /\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(u);
  function drawUnlock(u) {
    if (!u) return; // nothing in the Unlock tab: the section stays hidden
    box.parentElement.hidden = false;
    const done = !!u.url, total = Math.min(u.total, u.goal), pct = Math.round((total / u.goal) * 100), fan = mine();
    const play = done
      ? (isAudio(u.url) ? audio(u.url, "Full track") : `<a class="btn btn--hit" href="${esc(u.url)}" target="_blank" rel="noopener" data-track="unlock_listen">Hear the full track</a>`)
      : (u.preview ? audio(u.preview, "Preview") : "");
    const act = done ? ""
      : fan ? `<button class="btn btn--hit unlock__share" type="button">Share to break it open</button>`
      : `<a class="btn btn--hit" href="#pass">Join to get your share link</a>`;
    box.innerHTML = `
      <h2 id="unlock-title">${esc(u.song)}</h2>
      <p class="unlock__how">${done ? "You shared it this far. Here's the whole thing."
        : u.preview ? "This is a piece of it. Once fans' links bring in enough new people, the full track opens for everyone."
        : "Once fans' links bring in enough new people, the full track opens for everyone."}</p>
      ${play}
      <div class="unlock__bar" role="progressbar" aria-label="Progress to the full track" aria-valuemin="0" aria-valuemax="${u.goal}" aria-valuenow="${total}"><i style="width:${pct}%"></i></div>
      <p class="unlock__count"><b>${u.total.toLocaleString()}</b> of ${u.goal.toLocaleString()} new people</p>
      ${act}`;
    const btn = $(".unlock__share", box);
    if (btn) btn.addEventListener("click", () => share(btn, `Help break open Xander Hudson's new demo "${u.song}"`));
  }

  function draw(w) {
    if (!w || !w.ok) return;
    const limit = w.limit || 1000, taken = Math.min(w.taken || 0, limit);
    count.textContent = taken >= limit ? "All 1,000 numbers are taken. You can still join the list." : `${(limit - taken).toLocaleString()} numbers left.`;
    drawUnlock(w.unlock);
    window.XH.backwall((w.names || []).map((f) => f.name));
  }

  const load = (again) => {
    const names = wall(again);
    names.then(draw);
    Promise.all([circle(again), names]).then(([c, w]) => drawCircle(c, w));
  };
  if (mine()) drawCircle(null, null); // the button is there right away; the numbers follow
  load();
  // a new name shows up as soon as it's written
  addEventListener("xh:joined", () => setTimeout(() => load(true), 400));
  addEventListener("xh:signed", () => load(true));
})();

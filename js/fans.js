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

  /* ---------- Inner Circle: friends who joined through your links light the strings and uncover the demo's title. ---------- */
  const CIRCLE = 5;
  const ring = $(".ring"), shareBtn = $(".sleeve");
  function drawCircle(c, w) {
    if (!mine()) return;
    $(".share__mine").hidden = false;
    $(".share__locked").hidden = true;
    // an older backend only has the counts that come with the wall
    const known = (c && c.ok) || (w && w.ok), goal = (c && c.goal) || CIRCLE;
    const n = c && c.ok ? c.joins : ((w && w.shares && w.shares[mine()]) || [0, 0])[1], left = goal - n, done = left <= 0;
    ring.style.setProperty("--off", 1 - Math.min(n, goal) / goal);
    if (lit !== Math.min(n, goal) || strings !== goal) { lit = Math.min(n, goal); strings = goal; strumHole(); }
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
      : n ? `${left} more friends and it opens.` : "Each friend who joins uncovers more.";
    $(".share__friends").textContent = c && c.friends && c.friends.length ? `In because of you: ${c.friends.join(", ")}` : "";
  }
  shareBtn.addEventListener("click", () => share(shareBtn, "I got you into something early. Listen to Xander Hudson")
    .then((sent) => { if (sent) celebrate(); }));

  /* ---------- Strings: five in the soundhole (one lights up per friend), and five across the screen when a link is copied. ---------- */
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // how far a plucked string is bent at u (0 to 1 along it), t seconds after it was let go at p: the kink runs both ways and dies down
  function bend(u, p, t, speed) {
    let y = 0;
    for (let n = 1; n < 14; n++) y += Math.sin(n * Math.PI * p) * Math.sin(n * Math.PI * u) * Math.cos(n * speed * t) * Math.exp(-(1.3 + n * 0.5) * t) / (n * n);
    return y / (p * (1 - p) * Math.PI ** 2 / 2);
  }
  function string(g, { x0, x1, y, p, t, pull, speed, color, width, alpha }) {
    g.strokeStyle = color; g.lineWidth = width;
    const moving = t > 0 && t < 3, steps = moving ? 90 : 1;
    for (let k = moving ? 3 : 0; k >= 0; k--) { // the fainter copies are the blur of a string that's shaking
      g.globalAlpha = alpha * (k ? 0.22 : 1);
      g.shadowColor = k ? "transparent" : "#ff6a3d"; // only the string itself glows
      g.beginPath();
      for (let i = 0; i <= steps; i++) g.lineTo(x0 + (x1 - x0) * i / steps, y - (moving ? pull * bend(i / steps, p, Math.max(0, t - k * 0.011), speed) : 0));
      g.stroke();
    }
  }
  function fit(cv) { // a canvas as sharp as the screen
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.offsetWidth, h = cv.offsetHeight, g = cv.getContext("2d");
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    return [g, w, h];
  }

  const hole = $(".ring__strings");
  let lit = 0, strings = CIRCLE, struck = -9, raf = 0;
  function drawHole() {
    const now = performance.now() / 1000, [g, w] = fit(hole), R = w / 2;
    for (let i = 0; i < strings; i++) {
      const y = R + (i - (strings - 1) / 2) * (w * 0.74 / (strings - 1 || 1)), half = Math.sqrt(R * R - (y - R) ** 2), on = i >= strings - lit; // they light from the bottom up
      g.shadowBlur = on ? w * 0.05 : 0;
      string(g, { x0: R - half, x1: R + half, y, p: 0.35, t: now - struck - i * 0.05, pull: w * 0.07, speed: 34 - i * 2, color: on ? "#ff8a5f" : "#f2ece2", width: w * (0.006 + i * 0.0022), alpha: on ? 1 : 0.34 });
    }
    raf = now - struck < 3.4 ? requestAnimationFrame(drawHole) : 0;
  }
  function strumHole() { if (!calm.matches) struck = performance.now() / 1000; if (!raf) drawHole(); }
  new ResizeObserver(() => { if (!raf) drawHole(); }).observe(hole);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) strumHole(); }, { threshold: 0.6 }).observe(hole);

  /* A link is on its way: five strings are strummed right across the screen, through the button. */
  function celebrate() {
    if (calm.matches) return; // the words on the button and the row of apps say it
    const r = shareBtn.getBoundingClientRect(), p = Math.min(0.85, Math.max(0.15, (r.left + r.width / 2) / innerWidth));
    $(".sleeve__disc", shareBtn).animate([{ transform: "translateX(0) rotate(0)" }, { transform: "translateX(62%) rotate(540deg)", offset: 0.45 }, { transform: "translateX(0) rotate(1080deg)" }], { duration: 1700, easing: "cubic-bezier(.3,.7,.3,1)" });
    strumHole();
    const cv = document.createElement("canvas"), from = performance.now() / 1000, colors = ["#f2ece2", "#eac392", "#ffb08a", "#ff8a5f", "#ff6a3d"];
    cv.className = "strum"; cv.setAttribute("aria-hidden", "true");
    cv.style.top = `${r.top + r.height / 2}px`;
    document.body.append(cv);
    (function frame() {
      const now = performance.now() / 1000 - from, [g, w, h] = fit(cv);
      if (now > 2.2) return cv.remove();
      colors.forEach((color, i) => {
        const t = now - i * 0.06, gap = 30;
        if (t <= 0) return;
        g.shadowBlur = 16 * Math.max(0, 1 - t);
        string(g, { x0: -20, x1: w + 20, y: h / 2 + (i - 2) * gap, p, t, pull: 170 - i * 14, speed: 17 - i, color, width: 1.4 + i * 0.6, alpha: Math.max(0, 1 - t / 1.9) ** 1.4 });
      });
      requestAnimationFrame(frame);
    })();
  }

  /* ---------- Break open the demo ---------- */
  const box = $(".unlock__body");
  const audio = (src, label) => `<audio class="unlock__audio" controls preload="none" src="${esc(src)}" aria-label="${esc(label)}"></audio>`;
  const isAudio = (u) => /\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(u);
  function drawUnlock(u) {
    if (!u) return; // nothing in the Unlock tab: keep the "next demo soon" card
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

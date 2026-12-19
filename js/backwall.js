/* The back wall: the real fans' names run in lines across the background, and some of their letters light up
   into things from Xander's world: a spinning record, a guitar, the New York skyline, his name.
   A small hidden drawing decides how bright each letter is. 20 frames a second, one canvas the size of the screen. */
(function () {
  const cv = document.querySelector(".backwall canvas");
  if (!cv) return;
  const g = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CW = 7, CH = 12, HOLD = 8, SWAP = 2; // letter size in px; seconds per picture, and to turn into the next
  const LEVELS = [0.05, 0.14, 0.26, 0.46]; // faint on purpose: it sits behind text
  let cols = 0, rows = 0, W = 0, H = 0, text = "Xander Hudson, ", noise = [], raf = 0, last = 0, seen = true, wave = null;
  const wide = () => W >= 900;
  const pics = [0, 1].map(() => document.createElement("canvas").getContext("2d", { willReadFrequently: true }));

  /* ---------- The pictures, drawn in screen px. White = brightest. s = the size to fit in. ---------- */
  const grey = (v) => `rgb(${v},${v},${v})`;
  const disc = (c, x, y, r, v) => { c.fillStyle = grey(v); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function record(c, t, s) {
    c.rotate(t * 0.9);
    disc(c, 0, 0, s * 0.5, 130);
    c.lineWidth = s * 0.02; c.strokeStyle = grey(50);
    [0.43, 0.36, 0.29].forEach((r) => { c.beginPath(); c.arc(0, 0, s * r, 0, 7); c.stroke(); });
    c.fillStyle = grey(255); // the light on the grooves shows it turning
    [0, Math.PI].forEach((a) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s * 0.5, a, a + 0.5); c.fill(); });
    disc(c, 0, 0, s * 0.2, 0); disc(c, 0, 0, s * 0.17, 255); disc(c, 0, 0, s * 0.03, 0);
  }
  function guitar(c, t, s) {
    c.rotate(0.6 + Math.sin(t * 1.2) * 0.1);
    disc(c, 0, s * 0.27, s * 0.23, 170); disc(c, 0, -s * 0.02, s * 0.17, 170);
    c.fillRect(-s * 0.13, s * 0.02, s * 0.26, s * 0.2);
    disc(c, 0, s * 0.07, s * 0.075, 0);
    c.fillStyle = grey(255); c.fillRect(-s * 0.033, -s * 0.5, s * 0.066, s * 0.53); c.fillRect(-s * 0.06, -s * 0.62, s * 0.12, s * 0.14);
    c.fillRect(-s * 0.1, s * 0.32, s * 0.2, s * 0.03);
    c.strokeStyle = grey(255); c.lineWidth = s * 0.012; // the strings shake after a strum
    [-1, 0, 1].forEach((i) => { const x = i * s * 0.025 + Math.sin(t * 22 + i) * s * 0.012; c.beginPath(); c.moveTo(i * s * 0.02, 0); c.quadraticCurveTo(x, s * 0.17, i * s * 0.025, s * 0.33); c.stroke(); });
  }
  function skyline(c, t, s) {
    const u = s * 0.085, base = s * 0.5, n = Math.ceil(W / u) + 2, off = (t * u * 0.25) % (n * u);
    for (let i = 0; i < n; i++) {
      const x = ((i * u - off + n * u) % (n * u)) - W * (wide() ? 0.75 : 0.5) - u, r = (k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); };
      const tower = i % 11 === 5, top = base - s * (tower ? 0.85 : 0.22 + r(1) * 0.36);
      c.fillStyle = grey(tower ? 200 : 95 + r(2) * 70);
      c.fillRect(x, top, u * 0.94, base - top);
      if (tower) { c.fillRect(x + u * 0.2, top - u * 0.8, u * 0.54, u); c.fillRect(x + u * 0.38, top - u * 2.4, u * 0.18, u * 2.4); } // the Empire State
      for (let y = top + CH; y < base; y += CH * 2) { // windows going on and off
        const on = Math.sin(t * 0.5 + y * 3.1 + i * 7.7) > 0.35;
        c.fillStyle = grey(on ? 255 : 30); c.fillRect(x + u * 0.25, y, Math.max(CW, u * 0.2), CH);
      }
    }
  }
  function name(c, t, s) {
    const size = s * 0.34;
    c.font = `400 ${size}px Anton, Impact, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = grey(255);
    ["XANDER", "HUDSON"].forEach((word, l) => [...word].forEach((ch, i) =>
      c.fillText(ch, (i - 2.5) * size * 0.53, (l - 0.5) * size * 1.12 + Math.sin(t * 1.6 + i * 0.7 + l) * size * 0.07)));
  }
  const SHOW = [record, name, skyline, guitar];

  function paint(c, which, t) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, cols, rows);
    // one pixel per letter; the picture stands in the open space beside the title (under it on phones)
    c.setTransform(1 / CW, 0, 0, 1 / CH, cols * (wide() ? 0.75 : 0.5), (wide() ? 250 : 365) / CH);
    SHOW[which](c, t, wide() ? Math.min(W * 0.42, 440) : Math.min(W * 0.8, 250));
    return c.getImageData(0, 0, cols, rows).data;
  }

  function draw(t) {
    const step = t / HOLD, which = Math.floor(step) % SHOW.length, turn = Math.max(0, ((step % 1) - 1) * HOLD / SWAP + 1);
    const a = paint(pics[0], which, t), b = turn ? paint(pics[1], (which + 1) % SHOW.length, t) : a;
    const lines = LEVELS.map(() => Array.from({ length: rows }, () => ""));
    const front = wave ? (t - wave.t) * 1000 : 0; // px the wave has travelled
    if (front > W + H) wave = null;
    for (let y = 0; y < rows; y++) {
      // each line of names slides its own way
      const from = Math.floor(t * (1.2 + noise[y] * 2) * (y % 2 ? 1 : -1)) + Math.floor(noise[y] * 999);
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, lit = (noise[i] < turn ? b : a)[i * 4]; // letters flip to the next picture one by one
        const most = wide() && x < cols * 0.48 ? 1 : 3; // dimmer behind the title
        const back = wave ? front - Math.hypot(x * CW - wave.x, y * CH - wave.y) : -1; // how far behind the front this letter is
        const level = back > 0 && back < 190 ? (back < 90 ? 3 : 2) : Math.min(lit < 40 ? 0 : lit < 120 ? 1 : lit < 210 ? 2 : 3, most);
        const k = (from + x) % text.length, ch = text[k < 0 ? k + text.length : k];
        for (let l = 0; l < 4; l++) lines[l][y] += l === level ? ch : " ";
      }
    }
    g.clearRect(0, 0, W, H);
    lines.forEach((ls, l) => { g.globalAlpha = LEVELS[l]; ls.forEach((s, y) => { if (s.trim()) g.fillText(s, 0, y * CH); }); });
  }

  function frame(now) {
    raf = seen && !still ? requestAnimationFrame(frame) : 0;
    if (now - last < 50) return;
    last = now;
    draw(now / 1000);
  }
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2), w = cv.offsetWidth, h = cv.offsetHeight;
    if (!w || !h) return;
    W = w; H = h; cols = Math.ceil(W / CW); rows = Math.ceil(H / CH);
    cv.width = W * r; cv.height = H * r;
    pics.forEach((c) => { c.canvas.width = cols; c.canvas.height = rows; });
    noise = Array.from({ length: cols * rows }, (_, i) => { const v = Math.sin(i * 127.1 + 3) * 43758.5; return v - Math.floor(v); });
    g.setTransform(r, 0, 0, r, 0, 0);
    g.font = "13px ui-monospace, Menlo, Consolas, monospace"; g.textBaseline = "top"; g.fillStyle = "#f2ece2";
    g.font = `${(13 * CW) / g.measureText("M").width}px ui-monospace, Menlo, Consolas, monospace`; // every letter exactly one cell wide
    draw(still ? HOLD * 1.2 : performance.now() / 1000);
  }
  // a ring of light through the names, starting at a point on the screen
  window.XH.wallWave = (px, py) => { const r = cv.getBoundingClientRect(); wave = { x: px - r.left, y: py - r.top, t: performance.now() / 1000 }; };
  // the names come from the Sheet (js/fans.js), separated by commas
  window.XH.backwall = (names) => { if (names.length) text = names.map((n) => String(n).trim()).join(", ") + ", "; if (still && W) draw(HOLD * 1.2); };
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !still) raf = requestAnimationFrame(frame); }).observe(cv);
})();

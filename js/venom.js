/* The share button's symbiote: tendrils grow out of the black button, reach for the cursor or finger
   when it's near, and lash out once when a link is sent. Plain canvas, only runs while it's on screen. */
(function () {
  const btn = document.querySelector(".venom");
  if (!btn) return;
  const cv = btn.querySelector("canvas"), g = cv.getContext("2d"), PAD = 70, REACH = 210; // PAD matches css/fans.css
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, h = 0, arms = [], mouse = null, strike = 0, raf = 0, last = 0, seen = false;

  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    w = btn.offsetWidth; h = btn.offsetHeight;
    if (!w) return;
    cv.width = (w + PAD * 2) * r; cv.height = (h + PAD * 2) * r;
    g.setTransform(r, 0, 0, r, PAD * r, PAD * r); // 0,0 = the button's corner
    // roots spaced around the edge, a little uneven so it looks grown
    const n = Math.round((w + h) / 11), round = 2 * (w + h);
    arms = Array.from({ length: n }, (_, i) => {
      const seed = Math.sin(i * 91.7) * 0.5 + 0.5;
      let d = ((i + seed * 0.7) / n) * round, x, y, nx = 0, ny = 0;
      if (d < w) { x = d; y = 0; ny = -1; }
      else if ((d -= w) < h) { x = w; y = d; nx = 1; }
      else if ((d -= h) < w) { x = w - d; y = h; ny = 1; }
      else { x = 0; y = h - (d - w); nx = -1; }
      return { x, y, nx, ny, seed, len: 10 + seed * seed * 36, fat: 4 + seed * 5, tx: x, ty: y, vx: 0, vy: 0 };
    });
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 0.033) || 0.016, t = now / 1000;
    last = now; strike = Math.max(0, strike - dt * 1.6);
    g.clearRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    arms.forEach((a) => {
      // at rest: a short tip that sways
      const sway = Math.sin(t * (0.9 + a.seed) + a.seed * 20) * 7, out = a.len * (1 + 0.35 * Math.sin(t * 1.3 + a.seed * 40)) + strike * (30 + a.seed * 26);
      let gx = a.x + a.nx * out - a.ny * sway, gy = a.y + a.ny * out + a.nx * sway;
      if (mouse) { // near: stretch toward the pointer, the closest roots the most
        const dx = mouse.x - a.x, dy = mouse.y - a.y, d = Math.hypot(dx, dy) || 1, outward = (dx * a.nx + dy * a.ny) / d;
        const pull = Math.max(0, 1 - d / REACH) * (outward > -0.1 ? 1 : 0);
        const go = Math.min(d, PAD * 0.95) * Math.sqrt(pull);
        gx += (a.x + (dx / d) * go - gx) * pull; gy += (a.y + (dy / d) * go - gy) * pull;
      }
      a.vx = (a.vx + (gx - a.tx) * 130 * dt) * Math.exp(-11 * dt); a.vy = (a.vy + (gy - a.ty) * 130 * dt) * Math.exp(-11 * dt); // a loose spring, so it whips
      a.tx += a.vx * dt; a.ty += a.vy * dt;
      tendril(a, sway);
    });
    if (seen && !still.matches) raf = requestAnimationFrame(frame);
  }

  // a strand of overlapping drops: a fat root melting into the button, thin and bent along the way, a drop at the tip
  function tendril(a, sway) {
    const reach = Math.hypot(a.tx - a.x, a.ty - a.y), bend = sway * (0.6 + reach / 50);
    const x0 = a.x - a.nx * a.fat * 0.8, y0 = a.y - a.ny * a.fat * 0.8; // rooted inside, so only the taper shows
    const x1 = a.x + a.nx * reach * 0.45 - a.ny * bend, y1 = a.y + a.ny * reach * 0.45 + a.nx * bend;
    const x2 = a.tx - a.nx * reach * 0.2 + a.ny * bend * 0.8, y2 = a.ty - a.ny * reach * 0.2 - a.nx * bend * 0.8;
    const n = Math.max(10, Math.ceil(reach / 2.2));
    g.fillStyle = "#131417";
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = 1 - u, x = v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * a.tx, y = v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * a.ty;
      const r = a.fat * v * v + 1.2 + a.seed * 1.4 * v + (u > 0.88 ? 1.2 : 0);
      g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
    }
    g.fill();
    g.strokeStyle = "rgba(242,236,226,.28)"; g.lineWidth = 0.8; // the wet shine
    g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(x1, y1, x2, y2, a.tx, a.ty); g.stroke();
  }

  const wake = () => { if (!raf && seen && w) raf = requestAnimationFrame(frame); };
  const at = (e) => { const r = btn.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; };
  addEventListener("pointermove", (e) => { if (seen) at(e); }, { passive: true });
  addEventListener("pointerdown", (e) => { if (seen) at(e); }, { passive: true });
  const letGo = () => { mouse = null; };
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") letGo(); });
  addEventListener("pointercancel", letGo);
  document.documentElement.addEventListener("pointerleave", letGo);
  btn.addEventListener("venom:strike", () => { strike = 1; });
  new ResizeObserver(() => { size(); wake(); }).observe(btn); // also fires when the button first shows
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: "70px" }).observe(btn);
})();

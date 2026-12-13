/* The listener globe on the Music page: the top of a globe sits faintly behind the page,
   turning slowly, with a light wherever people are listening (more people, brighter light).
   Tap "Where people are listening" to bring it forward: the whole globe, drag to turn it.
   Places come from visitors' timezones (backend/Code.gs, places()). No location is ever asked for. */
(function () {
  const { $, esc } = window.XH;
  const API = window.XH.api;
  const root = $(".globe");
  if (!root) return;

  // timezone -> [lat, lon] of its main city. Timezones not in here are skipped.
  const TZ = {
    "America/New_York": [40.7, -74], "America/Detroit": [42.3, -83], "America/Toronto": [43.7, -79.4], "America/Chicago": [41.9, -87.6],
    "America/Denver": [39.7, -105], "America/Phoenix": [33.4, -112], "America/Los_Angeles": [34, -118.2], "America/Vancouver": [49.3, -123.1],
    "America/Anchorage": [61.2, -149.9], "Pacific/Honolulu": [21.3, -157.9], "America/Indiana/Indianapolis": [39.8, -86.2],
    "America/Kentucky/Louisville": [38.3, -85.8], "America/Boise": [43.6, -116.2], "America/Halifax": [44.6, -63.6],
    "America/St_Johns": [47.6, -52.7], "America/Edmonton": [53.5, -113.5], "America/Winnipeg": [49.9, -97.1], "America/Regina": [50.4, -104.6],
    "America/Mexico_City": [19.4, -99.1], "America/Monterrey": [25.7, -100.3], "America/Tijuana": [32.5, -117], "America/Guatemala": [14.6, -90.5],
    "America/Costa_Rica": [9.9, -84.1], "America/Panama": [9, -79.5], "America/Havana": [23.1, -82.4], "America/Puerto_Rico": [18.5, -66.1],
    "America/Santo_Domingo": [18.5, -69.9], "America/Jamaica": [18, -76.8], "America/Bogota": [4.7, -74.1], "America/Caracas": [10.5, -66.9],
    "America/Lima": [-12, -77], "America/Guayaquil": [-2.2, -79.9], "America/La_Paz": [-16.5, -68.1], "America/Santiago": [-33.4, -70.7],
    "America/Argentina/Buenos_Aires": [-34.6, -58.4], "America/Buenos_Aires": [-34.6, -58.4], "America/Montevideo": [-34.9, -56.2],
    "America/Asuncion": [-25.3, -57.6], "America/Sao_Paulo": [-23.5, -46.6], "America/Manaus": [-3.1, -60], "America/Fortaleza": [-3.7, -38.5],
    "America/Recife": [-8.1, -34.9], "America/Bahia": [-13, -38.5],
    "Europe/London": [51.5, -0.1], "Europe/Dublin": [53.3, -6.3], "Europe/Lisbon": [38.7, -9.1], "Europe/Madrid": [40.4, -3.7],
    "Europe/Paris": [48.9, 2.4], "Europe/Brussels": [50.8, 4.4], "Europe/Amsterdam": [52.4, 4.9], "Europe/Berlin": [52.5, 13.4],
    "Europe/Zurich": [47.4, 8.5], "Europe/Rome": [41.9, 12.5], "Europe/Vienna": [48.2, 16.4], "Europe/Prague": [50.1, 14.4],
    "Europe/Warsaw": [52.2, 21], "Europe/Budapest": [47.5, 19], "Europe/Copenhagen": [55.7, 12.6], "Europe/Oslo": [59.9, 10.8],
    "Europe/Stockholm": [59.3, 18.1], "Europe/Helsinki": [60.2, 24.9], "Europe/Tallinn": [59.4, 24.8], "Europe/Riga": [56.9, 24.1],
    "Europe/Vilnius": [54.7, 25.3], "Europe/Athens": [38, 23.7], "Europe/Bucharest": [44.4, 26.1], "Europe/Sofia": [42.7, 23.3],
    "Europe/Belgrade": [44.8, 20.5], "Europe/Zagreb": [45.8, 16], "Europe/Kiev": [50.5, 30.5], "Europe/Kyiv": [50.5, 30.5],
    "Europe/Istanbul": [41, 29], "Europe/Moscow": [55.8, 37.6], "Europe/Minsk": [53.9, 27.6], "Atlantic/Reykjavik": [64.1, -21.9],
    "Atlantic/Canary": [28.1, -15.4], "Africa/Casablanca": [33.6, -7.6], "Africa/Algiers": [36.8, 3.1], "Africa/Tunis": [36.8, 10.2],
    "Africa/Cairo": [30, 31.2], "Africa/Lagos": [6.5, 3.4], "Africa/Accra": [5.6, -0.2], "Africa/Abidjan": [5.3, -4], "Africa/Dakar": [14.7, -17.4],
    "Africa/Nairobi": [-1.3, 36.8], "Africa/Addis_Ababa": [9, 38.7], "Africa/Kampala": [0.3, 32.6], "Africa/Dar_es_Salaam": [-6.8, 39.3],
    "Africa/Kinshasa": [-4.3, 15.3], "Africa/Luanda": [-8.8, 13.2], "Africa/Johannesburg": [-26.2, 28], "Africa/Harare": [-17.8, 31],
    "Africa/Maputo": [-26, 32.6], "Indian/Mauritius": [-20.2, 57.5],
    "Asia/Jerusalem": [31.8, 35.2], "Asia/Beirut": [33.9, 35.5], "Asia/Amman": [32, 35.9], "Asia/Riyadh": [24.7, 46.7], "Asia/Dubai": [25.2, 55.3],
    "Asia/Qatar": [25.3, 51.5], "Asia/Kuwait": [29.4, 48], "Asia/Baghdad": [33.3, 44.4], "Asia/Tehran": [35.7, 51.4], "Asia/Baku": [40.4, 49.9],
    "Asia/Tbilisi": [41.7, 44.8], "Asia/Yerevan": [40.2, 44.5], "Asia/Karachi": [24.9, 67], "Asia/Kolkata": [22.6, 88.4], "Asia/Calcutta": [22.6, 88.4],
    "Asia/Kathmandu": [27.7, 85.3], "Asia/Dhaka": [23.8, 90.4], "Asia/Colombo": [6.9, 79.9], "Asia/Tashkent": [41.3, 69.3], "Asia/Almaty": [43.2, 76.9],
    "Asia/Yangon": [16.8, 96.2], "Asia/Bangkok": [13.8, 100.5], "Asia/Ho_Chi_Minh": [10.8, 106.7], "Asia/Saigon": [10.8, 106.7],
    "Asia/Jakarta": [-6.2, 106.8], "Asia/Kuala_Lumpur": [3.1, 101.7], "Asia/Singapore": [1.35, 103.8], "Asia/Manila": [14.6, 121],
    "Asia/Hong_Kong": [22.3, 114.2], "Asia/Shanghai": [31.2, 121.5], "Asia/Taipei": [25, 121.5], "Asia/Seoul": [37.6, 127], "Asia/Tokyo": [35.7, 139.7],
    "Asia/Vladivostok": [43.1, 131.9], "Asia/Ulaanbaatar": [47.9, 106.9], "Asia/Makassar": [-5.1, 119.4],
    "Australia/Perth": [-31.95, 115.9], "Australia/Adelaide": [-34.9, 138.6], "Australia/Darwin": [-12.5, 130.8], "Australia/Brisbane": [-27.5, 153],
    "Australia/Sydney": [-33.9, 151.2], "Australia/Melbourne": [-37.8, 145], "Australia/Hobart": [-42.9, 147.3], "Pacific/Auckland": [-36.8, 174.8],
    "Pacific/Fiji": [-18.1, 178.4], "Pacific/Guam": [13.5, 144.8]
  };
  const D = Math.PI / 180;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = $("canvas", root), ctx = canvas.getContext("2d");
  const openBtn = $(".globe__open"), list = $(".globe__list"), closeBtn = $(".globe__close");
  let lights = [], open = false, rot = 50 * D, tilt = 22 * D, W = 0, H = 0, R = 0, cx = 0, cy = 0;

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // behind the page: a big dome rising from the bottom edge. Open: the whole globe in the middle.
    const top = H - 270; // open: the globe sits above the list of places
    R = open ? Math.min(W * 0.42, top * 0.44) : Math.max(W * 0.55, 380);
    cx = W / 2; cy = open ? top / 2 + 10 : H + R * 0.25;
  }
  // orthographic projection: returns [x, y, depth]; depth < 0 is the far side
  function proj(lat, lon) {
    const p = lat * D, l = lon * D + rot;
    const x = Math.cos(p) * Math.sin(l);
    const y = Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * Math.cos(p) * Math.cos(l);
    const z = Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * Math.cos(p) * Math.cos(l);
    return [cx + R * x, cy - R * y, z];
  }
  function line(points) {
    ctx.beginPath();
    let on = false;
    points.forEach(([la, lo]) => {
      const [x, y, z] = proj(la, lo);
      if (z < 0) { on = false; return; }
      on ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      on = true;
    });
    ctx.stroke();
  }
  /* ---------- Land: Natural Earth (public domain) at 1:110m, from the world-atlas package ----------
     Drawn as a field of dots (the continents) plus coastlines. If it can't load, the globe works without land. */
  let dots = [], coasts = [];
  fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then((r) => r.json()).then((topo) => {
    const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
    // TopoJSON arcs are delta-encoded; turn each into [lat, lon] points
    const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [y * sy + ty, x * sx + tx]; }); });
    const ring = (ids) => ids.flatMap((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return k ? a.slice(1) : a; });
    const polys = [];
    topo.objects.land.geometries.forEach((g) => (g.type === "Polygon" ? [g.arcs] : g.arcs).forEach((p) => polys.push(p.map(ring))));
    coasts = polys.flat();
    const inRing = (r, la, lo) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ya, xa] = r[i], [yb, xb] = r[j];
        if ((ya > la) !== (yb > la) && lo < ((xb - xa) * (la - ya)) / (yb - ya) + xa) c = !c;
      }
      return c;
    };
    const boxes = polys.map((p) => { const la = p[0].map((q) => q[0]), lo = p[0].map((q) => q[1]); return [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)]; });
    const isLand = (la, lo) => polys.some((p, k) => { const b = boxes[k]; return la >= b[0] && la <= b[1] && lo >= b[2] && lo <= b[3] && inRing(p[0], la, lo) && !p.slice(1).some((h) => inRing(h, la, lo)); });
    const out = [];
    for (let la = -58; la <= 80; la += 2.2) {
      const step = 2.2 / Math.max(0.2, Math.cos(la * D)); // same spacing on the ground, not crowded near the poles
      for (let lo = -180; lo < 180; lo += step) if (isLand(la, lo)) out.push([la, lo]);
    }
    dots = out;
    if (still) requestAnimationFrame(frame);
  }).catch(() => {});

  // a spot's colour: few people = a dim ember, many = white-hot
  const heat = (w) => [255, Math.round(106 + 134 * w), Math.round(61 + 149 * w)].join(",");

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    // the sphere: a soft edge glow and a dark body
    const g = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R * 1.05);
    g.addColorStop(0, "rgba(43,184,163,.10)"); g.addColorStop(0.9, "rgba(19,20,23,.0)"); g.addColorStop(1, "rgba(43,184,163,.18)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(242,236,226,.08)"; ctx.lineWidth = 1;
    for (let la = -60; la <= 60; la += 30) line(Array.from({ length: 73 }, (_, i) => [la, i * 5 - 180]));
    for (let lo = -180; lo < 180; lo += 30) line(Array.from({ length: 37 }, (_, i) => [i * 5 - 90, lo]));
    // the continents: dots for the land, a thin line for the coast
    const ds = Math.max(1.2, R / 220);
    dots.forEach(([la, lo]) => {
      const [x, y, z] = proj(la, lo);
      if (z <= 0) return;
      ctx.fillStyle = `rgba(242,236,226,${(0.12 + 0.33 * z).toFixed(2)})`;
      ctx.fillRect(x - ds / 2, y - ds / 2, ds, ds);
    });
    ctx.strokeStyle = "rgba(242,236,226,.4)"; ctx.lineWidth = 0.8;
    coasts.forEach(line);
    ctx.strokeStyle = "rgba(242,236,226,.3)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    // the lights: bigger, brighter and hotter in colour where more people listen, each breathing on its own beat.
    // "lighter" adds them up, so spots close together glow brighter where they overlap.
    ctx.globalCompositeOperation = "lighter";
    lights.forEach((L, i) => {
      const [x, y, z] = proj(L.lat, L.lon);
      if (z < 0.02) return;
      const pulse = still ? 1 : 0.8 + 0.2 * Math.sin(t / 700 + i * 1.7);
      const r = (4 + 22 * L.w) * pulse * (open ? 1 : 1.3) * (0.4 + 0.6 * z);
      const h = ctx.createRadialGradient(x, y, 0, x, y, r);
      h.addColorStop(0, `rgba(${heat(L.w)},${(0.55 + 0.45 * L.w) * z})`); h.addColorStop(0.3, `rgba(255,106,61,${(0.35 + 0.4 * L.w) * z})`); h.addColorStop(1, "rgba(255,106,61,0)");
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
    if (!still && !dragging) rot += open ? 0.0016 : 0.0006;
    if (!still || dragging) requestAnimationFrame(frame);
  }

  // open / close
  function setOpen(on) {
    open = on;
    root.classList.toggle("is-open", on);
    openBtn.setAttribute("aria-expanded", on);
    document.body.style.overflow = on ? "hidden" : "";
    size();
    if (on) { closeBtn.focus(); window.XH.track("globe_open"); } else openBtn.focus();
    if (still) requestAnimationFrame(frame);
  }
  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) setOpen(false); });

  // drag to turn it, once it's open
  let dragging = false, lastX = 0;
  canvas.addEventListener("pointerdown", (e) => { if (!open) return; dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); if (still) requestAnimationFrame(frame); });
  canvas.addEventListener("pointermove", (e) => { if (!dragging) return; rot += (e.clientX - lastX) / R; lastX = e.clientX; });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("pointercancel", () => { dragging = false; });

  addEventListener("resize", () => { size(); if (still) requestAnimationFrame(frame); });
  size();
  requestAnimationFrame(frame);

  // the places, from the Sheet
  function place(tz) { return tz.split("/").pop().replace(/_/g, " "); }
  function show(data) {
    const known = ((data && data.places) || []).filter((p) => TZ[p.tz]);
    const max = Math.max(1, ...known.map((p) => p.n));
    lights = known.map((p) => ({ lat: TZ[p.tz][0], lon: TZ[p.tz][1], w: Math.sqrt(p.n / max) }));
    list.innerHTML = known.length
      ? known.slice(0, 8).map((p) => `<li><span>${esc(place(p.tz))}</span><b>${p.n.toLocaleString()}</b></li>`).join("")
      : `<li class="globe__empty">Lights show up here as people start listening.</li>`;
    if (still) requestAnimationFrame(frame);
  }
  if (API) fetch(`${API}?places=1`).then((r) => r.json()).then(show).catch(() => show(null));
  else show(null);
})();

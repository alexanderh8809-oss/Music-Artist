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
  // Where people actually live in the bigger timezones: [region, [[lat, lon, people in millions], ...]].
  // A timezone's listeners are shared out over its cities by population, so lights land on real cities, not one spot.
  const C = {
    "America/New_York": ["US East", [[40.7,-74,19.5],[25.8,-80.2,6.1],[33.75,-84.4,6.2],[38.9,-77,6.3],[39.95,-75.2,6.2],[42.36,-71.06,4.9],[42.33,-83.05,4.3],[27.95,-82.46,3.3],[28.54,-81.38,2.8],[35.23,-80.84,2.7],[39.29,-76.61,2.8],[40.44,-80,2.4],[39.1,-84.5,2.3],[41.5,-81.7,2.1],[39.96,-83,2.1],[39.77,-86.16,2.1],[35.78,-78.64,1.5],[30.33,-81.66,1.7],[37.54,-77.44,1.3],[42.89,-78.88,1.2],[38.25,-85.76,1.3],[41.76,-72.68,1.2],[41.82,-71.41,1.7]]],
    "America/Chicago": ["US Central", [[41.88,-87.63,9.4],[32.78,-96.8,7.9],[29.76,-95.37,7.3],[29.42,-98.49,2.6],[30.27,-97.74,2.4],[44.98,-93.27,3.7],[38.63,-90.2,2.8],[39.1,-94.58,2.2],[36.16,-86.78,2],[43.04,-87.91,1.6],[35.47,-97.52,1.4],[35.15,-90.05,1.3],[29.95,-90.07,1.3],[33.52,-86.8,1.1],[41.26,-95.94,1],[36.15,-95.99,1]]],
    "America/Denver": ["US Mountain", [[39.74,-104.99,3],[40.76,-111.89,1.3],[35.08,-106.65,0.9],[38.83,-104.82,0.75],[43.62,-116.2,0.8],[31.76,-106.49,0.87],[40.23,-111.66,0.7]]],
    "America/Phoenix": ["Arizona", [[33.45,-112.07,5],[32.22,-110.97,1.05]]],
    "America/Los_Angeles": ["US West", [[34.05,-118.24,13],[37.77,-122.42,4.7],[37.34,-121.89,2],[47.61,-122.33,4.1],[32.72,-117.16,3.3],[34.06,-117.3,4.6],[45.52,-122.68,2.5],[38.58,-121.49,2.4],[36.17,-115.14,2.3],[36.74,-119.79,1],[47.66,-117.43,0.6]]],
    "America/Toronto": ["Canada East", [[43.65,-79.38,6.7],[45.5,-73.57,4.3],[45.42,-75.7,1.5],[46.81,-71.21,0.8],[43.26,-79.87,0.8]]],
    "America/Vancouver": ["Canada West", [[49.28,-123.12,2.6],[48.43,-123.37,0.4]]],
    "America/Edmonton": ["Alberta", [[51.05,-114.07,1.6],[53.55,-113.49,1.4]]],
    "America/Mexico_City": ["Mexico", [[19.43,-99.13,21.8],[20.67,-103.35,5.3],[19.04,-98.2,3.2],[19.29,-99.66,2.4],[21.12,-101.68,1.9],[20.59,-100.39,1.6]]],
    "America/Sao_Paulo": ["Brazil", [[-23.55,-46.63,22],[-22.91,-43.17,13.5],[-19.92,-43.94,6],[-15.79,-47.88,4.8],[-30.03,-51.23,4.4],[-25.43,-49.27,3.7],[-16.68,-49.25,2.6],[-22.91,-47.06,3.3]]],
    "America/Argentina/Buenos_Aires": ["Argentina", [[-34.6,-58.38,15.5],[-31.42,-64.18,1.6],[-32.95,-60.65,1.4],[-32.89,-68.84,1.1]]],
    "America/Bogota": ["Colombia", [[4.71,-74.07,11],[6.24,-75.58,4],[3.45,-76.53,2.8],[10.96,-74.8,2.3]]],
    "America/Lima": ["Peru", [[-12.05,-77.04,11],[-16.4,-71.54,1.1],[-8.11,-79.03,1]]],
    "Europe/London": ["UK", [[51.5,-0.13,14.3],[53.48,-2.24,2.9],[52.49,-1.89,2.9],[55.86,-4.25,1.8],[53.8,-1.55,1.9],[53.41,-2.98,1.4],[54.98,-1.61,1.1],[51.45,-2.59,1],[55.95,-3.19,0.9],[54.6,-5.93,0.7]]],
    "Europe/Paris": ["France", [[48.86,2.35,12.3],[45.76,4.84,2.3],[43.3,5.37,1.9],[43.6,1.44,1.4],[50.63,3.06,1.2],[44.84,-0.58,1.3],[43.7,7.27,1],[47.22,-1.55,1]]],
    "Europe/Berlin": ["Germany", [[52.52,13.4,6.1],[51.46,7.01,5.1],[53.55,9.99,3.4],[48.14,11.58,2.9],[50.11,8.68,2.7],[50.94,6.96,3.1],[48.78,9.18,2.7],[51.23,6.78,1.5],[51.34,12.37,1],[51.05,13.74,0.8],[52.37,9.73,1.1],[49.45,11.08,1.3]]],
    "Europe/Madrid": ["Spain", [[40.42,-3.7,6.8],[41.39,2.17,5.6],[39.47,-0.38,1.6],[37.39,-5.98,1.5],[43.26,-2.93,1],[36.72,-4.42,1]]],
    "Europe/Rome": ["Italy", [[41.9,12.5,4.3],[45.46,9.19,4.3],[40.85,14.27,3.1],[45.07,7.69,1.7],[38.12,13.36,1],[44.49,11.34,1],[43.77,11.26,1]]],
    "Europe/Amsterdam": ["Netherlands", [[52.37,4.9,2.5],[51.92,4.48,1.8],[52.07,4.3,1],[52.09,5.12,0.9],[51.44,5.48,0.8]]],
    "Europe/Warsaw": ["Poland", [[52.23,21.01,3.1],[50.06,19.94,1.5],[50.26,19.02,2.2],[54.35,18.65,1.1],[51.11,17.04,1.2],[52.41,16.93,1]]],
    "Europe/Kyiv": ["Ukraine", [[50.45,30.52,3.5],[49.99,36.23,1.4],[46.48,30.72,1],[48.46,35.05,1],[49.84,24.03,0.7]]],
    "Europe/Istanbul": ["Turkey", [[41.01,28.98,15.6],[39.93,32.86,5.7],[38.42,27.14,4.4],[40.19,29.06,3.1],[36.9,30.7,2.6],[37,35.32,2.2]]],
    "Europe/Moscow": ["Russia (Moscow time)", [[55.76,37.62,17],[59.94,30.32,5.6],[56.33,44,1.2],[55.79,49.12,1.3],[47.24,39.71,1.1],[51.67,39.18,1]]],
    "Africa/Lagos": ["Nigeria", [[6.52,3.38,15.4],[12,8.52,4.3],[7.38,3.95,3.6],[9.08,7.4,3.8],[4.82,7.03,3.3]]],
    "Africa/Johannesburg": ["South Africa", [[-26.2,28.05,10],[-33.92,18.42,4.8],[-29.86,31.03,3.2],[-33.96,25.6,1.2]]],
    "Africa/Cairo": ["Egypt", [[30.04,31.24,22],[31.2,29.92,5.5]]],
    "Asia/Karachi": ["Pakistan", [[24.86,67,17],[31.55,74.34,13.5],[31.42,73.08,3.6],[33.68,73.05,2.3],[33.6,73.04,2.3],[34.01,71.58,2.3]]],
    "Asia/Kolkata": ["India", [[28.61,77.21,32],[19.08,72.88,21],[22.57,88.36,15],[12.97,77.59,13],[13.08,80.27,11.5],[17.39,78.49,10.5],[23.02,72.57,8.5],[18.52,73.86,7],[21.17,72.83,7],[26.85,80.95,3.9],[26.91,75.79,4],[25.59,85.14,2.5]]],
    "Asia/Bangkok": ["Thailand", [[13.76,100.5,17],[18.79,98.98,1.2]]],
    "Asia/Ho_Chi_Minh": ["Vietnam", [[10.82,106.63,9.3],[21.03,105.85,8.4],[16.05,108.2,1.2]]],
    "Asia/Jakarta": ["Indonesia", [[-6.2,106.85,34],[-7.25,112.75,9.9],[-6.92,107.62,8.5],[3.6,98.67,4.7],[-6.97,110.42,3.2],[-2.98,104.76,2.6]]],
    "Asia/Manila": ["Philippines", [[14.6,120.98,24],[10.32,123.89,3],[7.19,125.46,1.8]]],
    "Asia/Shanghai": ["China", [[31.23,121.47,29],[39.9,116.4,21.8],[23.13,113.26,19],[22.54,114.06,17.6],[30.57,104.07,16],[29.56,106.55,17],[39.34,117.36,13.9],[30.59,114.31,12],[34.34,108.94,13],[30.27,120.16,12],[32.06,118.8,9.3],[41.8,123.43,9],[45.8,126.53,10],[36.07,120.38,10],[34.75,113.63,12.6],[25.04,102.71,8.5],[43.83,87.62,4]]],
    "Asia/Seoul": ["South Korea", [[37.57,126.98,25.5],[35.18,129.08,3.4],[35.87,128.6,2.4],[35.16,126.85,1.5],[36.35,127.38,1.5]]],
    "Asia/Tokyo": ["Japan", [[35.68,139.69,37],[34.69,135.5,19],[35.18,136.91,9.5],[33.59,130.4,5.5],[43.06,141.35,2.6],[38.27,140.87,2.3],[34.39,132.46,2]]],
    "Australia/Sydney": ["Sydney & NSW", [[-33.87,151.21,5.3],[-32.93,151.78,0.5],[-35.28,149.13,0.47],[-34.42,150.89,0.3]]]
  };
  // older names for the same timezones
  C["America/Buenos_Aires"] = C["America/Argentina/Buenos_Aires"]; C["Europe/Kiev"] = C["Europe/Kyiv"];
  C["Asia/Calcutta"] = C["Asia/Kolkata"]; C["Asia/Saigon"] = C["Asia/Ho_Chi_Minh"];
  C["America/Detroit"] = C["America/Indiana/Indianapolis"] = C["America/Kentucky/Louisville"] = C["America/New_York"];
  C["America/Boise"] = C["America/Denver"];

  // n listeners in a timezone -> whole listeners per city, biggest share first (largest-remainder rounding),
  // so 1 listener is 1 light in the biggest city, and 50 spread out the way people actually live.
  function spread(tz, n) {
    if (!C[tz]) return TZ[tz] ? [{ lat: TZ[tz][0], lon: TZ[tz][1], n }] : [];
    const cities = C[tz][1], total = cities.reduce((a, c) => a + c[2], 0);
    const raw = cities.map((c) => (n * c[2]) / total), got = raw.map(Math.floor);
    let left = n - got.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - got[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { got[i]++; left--; } });
    return cities.map((c, i) => ({ lat: c[0], lon: c[1], n: got[i] })).filter((x) => x.n > 0);
  }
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
  // the list under the open globe: listeners per region (a timezone's region, or its city)
  const region = (tz) => (C[tz] ? C[tz][0] : tz.split("/").pop().replace(/_/g, " "));
  function show(data) {
    const known = ((data && data.places) || []).filter((p) => C[p.tz] || TZ[p.tz]);
    const spots = known.flatMap((p) => spread(p.tz, p.n));
    const max = Math.max(1, ...spots.map((x) => x.n));
    lights = spots.map((x) => ({ lat: x.lat, lon: x.lon, w: Math.sqrt(x.n / max) }));
    const by = {};
    known.forEach((p) => (by[region(p.tz)] = (by[region(p.tz)] || 0) + p.n));
    const rows = Object.keys(by).map((k) => [k, by[k]]).sort((a, b) => b[1] - a[1]);
    list.innerHTML = rows.length
      ? rows.slice(0, 8).map(([k, n]) => `<li><span>${esc(k)}</span><b>${n.toLocaleString()}</b></li>`).join("")
      : `<li class="globe__empty">Lights show up here as people start listening.</li>`;
    if (still) requestAnimationFrame(frame);
  }
  if (API) fetch(`${API}?places=1`).then((r) => r.json()).then(show).catch(() => show(null));
  else show(null);
})();

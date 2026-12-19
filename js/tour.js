/* Tour page: the poster that moves. Photos fan out of the camera in equal slices; point at one (or tap it, or its tag)
   and it swings wide while the others squeeze, like an accordion that turns. Picking a city shows its dates,
   or a button to hear when there is one; a click holds it open, so the mouse can travel to the button.
   How it stays smooth: the photos sit on the graphics card (WebGL) and only a few numbers change per frame, each on a
   spring that keeps its speed when you change your mind halfway. The camera is drawn there too: held by a hand that's
   never quite still, it leans to the photo you pick, the finger presses, and the photo shows in its glass. Words and photos come from the dashboard, or
   content/tourpage.js until you save there. */
(function () {
  const { esc, track } = window.XH;
  const API = ((window.SITE || {}).backend || "").trim();
  const $ = (s) => document.querySelector(s);
  const poster = $(".poster"), cv = $(".poster canvas"), cam = $(".poster__cam"), tags = $(".poster__tags");
  const line = $(".tour__line"), info = $(".tour__info");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // shortcut: a browser without WebGL 2 (before 2021) gets the camera, tags and words but no photos
  const gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: true });

  /* Measured off the poster (1040 wide): where the slices meet, the fan's two ends in degrees
     (180 left, 90 down, 0 right), the white lines, and where the tags sit. */
  const P = { w: 1040, x: 500, y: 520, from: 173.5, to: 2.5, line: 11, camBottom: 664 };
  // tags for the left slices hang under the arm (from the left), the rest beside the camera (from the right)
  const SPOTS = { left: [[177, 343], [67, 422], [40, 490]], right: [[184, 66], [118, 151], [158, 236], [94, 321], [200, 406]] };

  let stops = [], open = -1, W = 0, H = 0, k = 1, ax = 0, ay = 0, dpr = 1;
  let now = [], speed = [], goal = [], raf = 0, before = 0, shown = "", swap = 0;
  let held = false, told = null; // a clicked city stays open; the stop whose words are up
  let seen = false, lens = -1; // is the poster on screen; which photo the camera's glass is showing

  /* ---------- Shapes ---------- */
  function layout(pick) {
    const n = stops.length, all = P.from - P.to, thin = pick < 0 ? all / n : n > 1 ? (all * 0.48) / (n - 1) : 0;
    const out = [P.from];
    stops.forEach((s, i) => out.push(out[i] - (i === pick ? all - thin * (n - 1) : thin)));
    return out;
  }
  function exit(deg) { // where a ray from the camera leaves the poster
    const r = (deg * Math.PI) / 180, dx = Math.cos(r), dy = Math.sin(r);
    const t = Math.min(dx > 1e-6 ? (W - ax) / dx : dx < -1e-6 ? -ax / dx : Infinity, dy > 1e-6 ? (H - ay) / dy : Infinity);
    return [ax + dx * t, ay + dy * t];
  }
  const angle = (x, y) => (Math.atan2(y - ay, x - ax) * 180) / Math.PI;
  function slice(a, b) {
    const pts = [[ax, ay], exit(a)];
    [[0, H], [W, H]].forEach(([x, y]) => { const c = angle(x, y); if (c < a && c > b) pts.push([x, y]); });
    pts.push(exit(b));
    return pts;
  }
  /* Where a photo sits in its slice: just big enough to fill it, with its subject in the middle of what you can see.
     It only depends on the slice's two edges, and every min/max is rounded off, so nothing jolts as they turn:
     the poster's corners are swapped for a smooth curve around them, and "the bigger of two" blends instead of switching. */
  const bigger = (a, b, soft) => (a + b + Math.sqrt((a - b) * (a - b) + soft * soft)) / 2;
  const smaller = (a, b, soft) => -bigger(-a, -b, soft);
  function rim(deg) {
    const r = (deg * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r);
    const d = Math.pow(Math.pow(Math.abs(c) / (c > 0 ? W - ax : ax), 6) + Math.pow(Math.abs(n) / (H - ay), 6), -1 / 6) * 1.13;
    return [ax + c * d, ay + n * d];
  }
  function cover(s, a, b) {
    const l = rim(a), r = rim(b), m = rim((a + b) / 2), soft = W * 0.08;
    const x0 = smaller(l[0], ax, soft), x1 = bigger(r[0], ax, soft), y0 = ay, y1 = rim(Math.min(a, Math.max(b, 90)))[1]; // lowest where it points most nearly straight down
    const z = bigger((x1 - x0) / s.w, (y1 - y0) / s.h, (0.1 * W) / s.w), w = s.w * z, h = s.h * z;
    // slides towards where it wants to be, easing off before the photo's own edge would show
    const fit = (v, lo, hi) => { const room = (hi - lo) / 2, q = (v - lo - room) / (room + W * 0.06); return lo + room + (room * q) / Math.sqrt(1 + q * q); };
    return [fit(ax + (m[0] - ax) * 0.56 - s.fx * w, x1 - w, x0), fit(ay + (m[1] - ay) * 0.56 - s.fy * h, y1 - h, y0), z];
  }
  /* Everything that moves, as one list: the edges, how bright each photo is, then the camera's
     lean (degrees), the finger's press, and how strongly the photo shows in the glass. */
  const aim = () => {
    const l = layout(open);
    return [...l, ...stops.map((s, i) => (open < 0 || i === open ? 1 : held ? 0.42 : 0.72)), open < 0 ? 0 : ((l[open] + l[open + 1]) / 2 - 90) * 0.12, 0, open < 0 ? 0 : 1];
  };

  /* ---------- Drawing ---------- */
  const VERT = `#version 300 es
    in vec2 p; uniform vec2 size; out vec2 at;
    void main() { at = p; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); }`;
  const FRAG = `#version 300 es
    precision highp float;
    in vec2 at; out vec4 color;
    uniform sampler2D photo, paper;
    uniform vec2 apex, dims; uniform vec3 place; uniform vec4 edge; uniform float shade, line, px, scale;
    void main() {
      vec3 c = texture(photo, (at - place.xy) / (dims * place.z)).rgb * shade;
      // the poster's own paper, turned over: its dark flecks become the white dust on the photos
      float dust = 1. - texture(paper, at / (vec2(696., 1040.) * scale) + .37).r;
      c = mix(c, vec3(.96), smoothstep(.16, .5, dust) * .8);
      // distance to each side of the slice: white lines between photos, a clean edge at the two ends
      vec2 d = at - apex;
      float a = d.x * edge.y - d.y * edge.x, b = d.y * edge.z - d.x * edge.w;
      c = mix(vec3(.965), c, smoothstep(line * .5 - px, line * .5 + px, min(a, b)));
      color = vec4(c, 1.);
    }`;
  // The hand and camera, in the poster's own pixels. The arm is pinned to the poster's edge and bends from there.
  const CAM = `#version 300 es
    precision highp float;
    in vec2 at; out vec4 color;
    uniform sampler2D photo, paper;
    uniform float scale, lean, press, glow, shape; uniform vec2 drift;
    void main() {
      vec2 q = at / scale, pivot = vec2(500., 520.);
      float held = smoothstep(0., 330., q.x), a = -lean * held;
      q -= (drift + press * vec2(-3., 5.)) * held;
      q = pivot + mat2(cos(a), sin(a), -sin(a), cos(a)) * (q - pivot);
      // the finger closes on the shutter
      q.x += press * 6. * smoothstep(610., 634., q.x) * smoothstep(110., 240., q.y) * (1. - smoothstep(338., 362., q.y));
      vec2 uv = q / vec2(684., 664.);
      if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) discard;
      color = texture(paper, uv);
      // the picked photo, upside down and bent, the way a lens shows it
      vec2 g = (q - vec2(479., 472.)) / 56.; float d = length(g);
      vec2 in_ = g * (.36 + .12 * d * d); in_.x *= min(1., 1. / shape); in_.y *= min(1., shape);
      color.rgb += texture(photo, .5 - in_).rgb * glow * (1. - min(1., press)) * smoothstep(1., .72, d) * .62;
    }`;
  let U = {}, C = {}, paperTex = null, camTex = null, fan, hand;
  function build() {
    fan = program(FRAG, U, ["size", "photo", "paper", "apex", "dims", "place", "edge", "shade", "line", "px", "scale"]);
    hand = program(CAM, C, ["size", "photo", "paper", "scale", "lean", "press", "glow", "shape", "drift"]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function program(frag, at, names) {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.bindAttribLocation(prog, 0, "p"); gl.linkProgram(prog); gl.useProgram(prog);
    names.forEach((n) => (at[n] = gl.getUniformLocation(prog, n)));
    gl.uniform1i(at.photo, 0); gl.uniform1i(at.paper, 1);
    return prog;
  }
  function texture(img, wrap, format = gl.RGB) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, format === gl.RGBA);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  const dir = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  function draw() {
    if (!gl || !paperTex) return;
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
    if (now.length !== stops.length * 2 + 4) return;
    gl.useProgram(fan); gl.disable(gl.BLEND);
    gl.uniform2f(U.size, W, H); gl.uniform2f(U.apex, ax, ay);
    gl.uniform1f(U.line, P.line * Math.max(k, 0.5)); gl.uniform1f(U.px, 0.6 / dpr); gl.uniform1f(U.scale, k);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paperTex);
    gl.activeTexture(gl.TEXTURE0);
    const n = stops.length;
    stops.forEach((s, i) => {
      if (!s.tex) return;
      const a = now[i], b = now[i + 1], pts = slice(a, b);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.uniform2f(U.dims, s.w, s.h); gl.uniform3f(U.place, ...cover(s, a, b)); gl.uniform1f(U.shade, now[n + 1 + i]);
      gl.uniform4f(U.edge, ...dir(a), ...dir(b));
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts.flat()), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, pts.length);
    });
    if (!camTex) return;
    const [lean, press, glow] = now.slice(-3), glass = stops[lens] || {}, t = still.matches ? 0 : performance.now() / 1000;
    gl.useProgram(hand); gl.enable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, camTex);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glass.tex || paperTex);
    gl.uniform2f(C.size, W, H); gl.uniform1f(C.scale, k); gl.uniform1f(C.shape, (glass.w || 1) / (glass.h || 1));
    // two slow waves that never line up, like a hand holding a camera
    gl.uniform1f(C.lean, ((lean + Math.sin(t * 1.1) * 0.55 + Math.sin(t * 0.63 + 1) * 0.45) * Math.PI) / 180);
    gl.uniform2fv(C.drift, [Math.sin(t * 0.8) * 2.5, Math.sin(t * 1.3 + 2) * 2.5]);
    gl.uniform1f(C.press, press); gl.uniform1f(C.glow, glass.tex ? glow : 0);
    const r = 720 * k;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, r, 0, r, r, 0, r]), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
  }

  /* ---------- Motion: a critically damped spring, worked out exactly, so it's the same at any frame rate ---------- */
  const SNAP = 8.5; // higher = quicker
  function step(t) {
    const dt = Math.min(0.05, (t - before) / 1000), f = Math.exp(-SNAP * dt);
    before = t;
    let moving = false;
    goal.forEach((g, i) => {
      const off = now[i] - g, v = speed[i] + SNAP * off;
      now[i] = g + (off + v * dt) * f;
      speed[i] = (speed[i] - SNAP * v * dt) * f;
      if (Math.abs(now[i] - g) > 0.002 || Math.abs(speed[i]) > 0.02) moving = true; // any sooner and you see it snap
    });
    if (!moving) now = goal.slice();
    draw();
    raf = moving || (seen && !still.matches) ? requestAnimationFrame(step) : 0; // the hand only sways while you can see it
  }
  function go(jump) {
    goal = aim();
    if (jump || still.matches || now.length !== goal.length) { now = goal.slice(); speed = goal.map(() => 0); draw(); return; }
    if (!raf) { before = performance.now(); raf = requestAnimationFrame(step); }
  }

  /* ---------- Picking ---------- */
  function pick(i, how) {
    if (i === open || (held && how === "hover")) return;
    open = i;
    if (stops.length) go();
    tags.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    if (i >= 0 && speed.length && !still.matches) speed[speed.length - 2] = 20; // click: the finger presses and lets go
    if (i < 0) return; // the words stay up, so a Tickets link can still be reached
    if (how) track("tour_photo", stops[i].title);
    info.classList.add("is-off");
    clearTimeout(swap);
    swap = setTimeout(() => { lens = i; if (!raf) draw(); tell(stops[i]); info.classList.remove("is-off"); }, still.matches ? 0 : 180);
  }
  // Locks the poster on a city, or lets go (-1). It has to show, or the other photos ignoring the mouse looks like a bug:
  // the rest go dark, the tag gets a lock, and the words say how to let go.
  function hold(i, how) {
    held = i >= 0;
    $(".tour").classList.toggle("is-held", held);
    pick(i, how);
    if (stops.length) go(); // the mouse had often opened it already, so pick() alone would change nothing
    if (held && speed.length && !still.matches) speed[speed.length - 2] = 20;
    if (held && narrow.matches) reveal();
  }
  // on a phone the words and their button sit under the photos, so bring them up once they've changed (pick() takes 180 ms)
  const reveal = () => setTimeout(() => info.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }), 200);
  const narrow = matchMedia("(max-width: 760px)");
  function nudge() { // the mouse is on another photo while one is locked: the lock shakes
    const b = tags.querySelector('[aria-pressed="true"]');
    if (!b || still.matches) return;
    b.classList.remove("is-nudged"); void b.offsetWidth; b.classList.add("is-nudged");
  }
  /* ---------- A city's shows ---------- */
  const plain = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const dates = (s) => (window.XH.shows || []).filter((d) => plain(d.city).split(",")[0].trim() === plain(s.title)); // "Paris" also finds "Paris, France"
  const asked = () => { try { return JSON.parse(localStorage.getItem("xh_cities")) || []; } catch { return []; } };
  function tell(s) {
    told = s;
    const gigs = dates(s);
    info.innerHTML = `<p class="tour__held">Locked. Click the photo again to let go.</p><h2>${esc(s.title)}</h2>${s.sub ? `<p class="tour__sub">${esc(s.sub)}</p>` : ""}${s.text ? `<p>${esc(s.text)}</p>` : ""}${
      gigs.length ? `<ul class="tour__dates">${gigs.slice(0, 3).map((d) => `<li><span><b>${window.XH.day(d.date)}</b>${esc(d.venue || "")}</span>${
        d.tickets ? `<a class="btn btn--hit btn--sm" href="${esc(d.tickets)}" target="_blank" rel="noopener" data-track="tickets">Tickets</a>` : `<span class="tour__sub">Tickets soon</span>`}</li>`).join("")}</ul>`
      : asked().includes(s.title) ? `<p>You'll hear first when I play ${esc(s.title)}.</p>`
      : `<p class="tour__sub">No date yet.</p><button class="btn btn--sm" type="button" data-want>Tell me when you come here</button>`}`;
  }
  /* ---------- Search your city ---------- */
  const find = $(".tour__find"), box = find.elements.city;
  const NICK = { nyc: "new york", "new york city": "new york", la: "los angeles", cdmx: "mexico city" };
  // A city with a photo swings open and locks. Any other city shows its dates, or the button to hear when there is one.
  // shortcut: goes by the part before the comma, like the dates do, so "London, Ontario" finds London; compare countries if fans ask
  function search() {
    const typed = box.value.replace(/[^\p{L}\p{N} .,'-]/gu, "").trim(), key = plain(typed).split(",")[0].trim(), name = NICK[key] || key;
    if (!name) return false;
    const i = stops.findIndex((s) => plain(s.title) === name);
    hold(i, "search");
    if (i >= 0) return true;
    clearTimeout(swap); info.classList.remove("is-off"); // a photo's words may have been on their way in
    const gig = dates({ title: name })[0];
    tell({ title: gig ? gig.city.split(",")[0].trim() : typed.split(",")[0].trim().replace(/(^|[\s-])\p{Ll}/gu, (c) => c.toUpperCase()) });
    return true;
  }
  find.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!search()) return box.focus();
    track("tour_search", box.value.trim());
    if (matchMedia("(hover: none)").matches) box.blur(); // puts the phone's keyboard away
    reveal();
  });
  function wanted(city) {
    try { localStorage.setItem("xh_cities", JSON.stringify([...new Set([...asked(), city])])); } catch {}
    if (told && told.title === city) tell(told);
  }
  // on the list already: one tap. Not yet: the sign-up opens, and carries the city with it
  info.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-want]"), city = told.title;
    if (!b) return;
    let joined = false;
    try { joined = localStorage.getItem("xh_joined") === "1"; } catch {}
    if (!joined) return window.XH.join(city);
    b.disabled = true; b.textContent = "One second…";
    const r = await window.XH.send({ type: "city", city }).catch(() => ({}));
    if (r.ok) return wanted(city);
    b.disabled = false; b.textContent = r.error === "join" ? "Tell me when you come here" : "Didn't save. Try again";
    if (r.error === "join") window.XH.join(city); // joined on another phone or browser
  });
  addEventListener("xh:joined", (e) => { if (e.detail.city) wanted(e.detail.city); });
  addEventListener("xh:shows", () => { if (told) { drawTags(); tell(told); } });
  function drawTags() {
    tags.innerHTML = stops.map((s, i) => {
      const next = dates(s)[0];
      return `<li><button type="button" data-i="${i}" aria-pressed="${i === open}">${esc(s.title)}${next ? `<span class="poster__date"> ${window.XH.day(next.date)}</span>` : ""}</button></li>`;
    }).join("");
    placeTags();
    const known = [...stops.map((s) => s.title), ...(window.XH.shows || []).map((d) => d.city.split(",")[0].trim())];
    $("#find-cities").innerHTML = [...new Set(known)].map((c) => `<option value="${esc(c)}">`).join("");
  }

  // tested against where the slices are heading, so one sliding under a resting mouse can't flip it back
  function at(e) {
    const r = cv.getBoundingClientRect(), d = angle(e.clientX - r.left, e.clientY - r.top), l = layout(open);
    return d > P.from || d < P.to ? -1 : l.findIndex((v, i) => i < stops.length && d <= v && d >= l[i + 1]);
  }
  let spot = "", over = -1;
  poster.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.target.closest("button")) return;
    const here = e.clientX + "," + e.clientY;
    if (here === spot) return; // the page moved, not the mouse
    spot = here;
    const i = at(e);
    cv.style.cursor = i >= 0 ? "pointer" : "";
    if (held && i !== over && i >= 0 && i !== open) nudge();
    over = i;
    if (i >= 0) pick(i, "hover");
  });
  poster.addEventListener("pointerleave", (e) => { over = -1; if (e.pointerType === "mouse" && !held) pick(-1); });
  cv.addEventListener("click", (e) => {
    const i = at(e);
    if (i < 0) return;
    hold(held && i === open ? -1 : i, "tap"); // clicking the one that's locked lets go
  });
  tags.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) hold(held && +b.dataset.i === open ? -1 : +b.dataset.i, "tag"); });

  /* ---------- Sizes ---------- */
  function size() {
    W = poster.clientWidth; H = poster.clientHeight;
    // as wide as the poster allows, but the camera never takes more than two thirds of the height
    k = Math.min(W / P.w, (H * 0.64) / P.camBottom);
    ax = P.x * k; ay = P.y * k;
    cam.style.width = 684 * k + "px";
    tags.style.fontSize = Math.max(13, 23 * k) + "px";
    placeTags();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (stops.length) go(true);
  }
  function placeTags() {
    const left = Math.min(3, Math.round(stops.length * 0.3));
    [...tags.children].forEach((li, i) => {
      const [x, y] = i < left ? SPOTS.left[i] : SPOTS.right[i - left];
      // the poster's spot, pulled towards the edge if a long title would cover the camera (370 to 690 on the poster)
      const free = (i < left ? 362 * k : W - 694 * k) - li.offsetWidth, want = i < left ? x * k : (x / (P.w - 690)) * (W - 690 * k);
      li.style.cssText = `top:${y * k}px;${i < left ? "left" : "right"}:${Math.max(5, Math.min(want, free))}px`;
    });
  }

  /* ---------- Words and photos ---------- */
  const image = async (src, cors) => { // one failed request mustn't cost a photo, so each gets a few tries
    for (let wait = 600; ; wait *= 2) {
      try { return await load(src, cors); } catch (err) { if (wait > 2400) throw err; }
      await new Promise((go) => setTimeout(go, wait));
    }
  };
  const load = (src, cors) => new Promise((ok, no) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous"; // WebGL may only use photos the other site agrees to share
    img.onload = () => ok(img); img.onerror = no; img.src = src;
  });
  async function photo(v) {
    if (!v) return null;
    try { return await image(window.tourPhoto(v), !v.includes("/")); } catch {}
    if (v.includes("/") || !API) return null;
    try { // Google Drive said no: ask the backend for the photo itself
      const d = await (await fetch(`${API}?tourphoto=${encodeURIComponent(v)}`)).json();
      return d.ok ? await image("data:image/jpeg;base64," + d.file) : null;
    } catch { return null; }
  }
  // a small copy to start with, so the whole poster shows at once; the full photo takes its place when it arrives
  const small = (v) => load((window.TOUR_FIRST || {})[v] || window.tourPhoto(v).replace(/=w1600$/, "=w360"), !v.includes("/")).catch(() => photo(v));
  const paper = image("images/tour/paper.jpg").catch(() => null), camera = image(cam.src).catch(() => null);
  async function show(page) {
    const sig = JSON.stringify(page);
    if (sig === shown) return;
    shown = sig;
    const list = page.stops || [];
    const [sheet, photoOfCam, ...imgs] = await Promise.all([paper, camera, ...list.map((s) => (s.image ? small(s.image) : null))]);
    if (sig !== shown) return; // newer words came in while these loaded
    if (gl && !paperTex) {
      build(); paperTex = texture(sheet || new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1), gl.REPEAT); // no paper: no dust, same photos
      // the plain picture of the camera steps aside once the moving one can be drawn
      if (photoOfCam) { camTex = texture(photoOfCam, gl.CLAMP_TO_EDGE, gl.RGBA); poster.classList.add("is-live"); }
    }
    stops.forEach((s) => s.tex && gl.deleteTexture(s.tex));
    stops = list.map((s, i) => ({ ...s, fx: s.fx ?? 0.5, fy: s.fy ?? 0.4, w: imgs[i] ? imgs[i].naturalWidth : 4, h: imgs[i] ? imgs[i].naturalHeight : 3, tex: gl && imgs[i] ? texture(imgs[i], gl.MIRRORED_REPEAT) : null }));
    open = lens = -1; held = false; $(".tour").classList.remove("is-held"); info.innerHTML = "";
    line.textContent = page.line || "";
    drawTags();
    size();
    if (!search() && stops.length) { tell(stops.find((s) => dates(s).length) || stops[0]); go(); } // a search made while the dashboard was answering stays
    poster.classList.add("is-ready"); // camera, photos and tags appear together
    stops.forEach(async (s) => {
      const full = gl && (await photo(s.image));
      if (!full || sig !== shown || !paperTex) return;
      const old = s.tex;
      s.tex = texture(full, gl.MIRRORED_REPEAT); // same w and h as the small one, so nothing shifts
      if (old) gl.deleteTexture(old);
      if (!raf) draw();
    });
  }

  if (gl) cv.addEventListener("webglcontextlost", () => { paperTex = camTex = null; poster.classList.remove("is-live"); cancelAnimationFrame(raf); raf = 0; });
  new ResizeObserver(size).observe(poster);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && stops.length) go(); }).observe(poster);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("xh_tour")); } catch {}
  show(saved || window.TOUR_PAGE); // never waits for the dashboard's answer, which takes about a second
  if (!API) return;
  fetch(API + "?tour=1").then((r) => r.json()).then((d) => {
    if (!d.ok || !d.tour) return; // never set on the dashboard
    try { localStorage.setItem("xh_tour", JSON.stringify(d.tour)); } catch {}
    show(d.tour);
  }).catch(() => {});
})();

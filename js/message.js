/* Top of the Fans page: the wall of postcards, and writing one. What you type is written onto the card as you go; sending it
   postmarks the card, mails it off, puts it on the wall (backend/Code.gs, "Postcards" tab) and makes them a Founding Fan.
   Business messages go through the EPK's form instead. */
(function () {
  const S = window.SITE || {};
  const { $, esc, send, api, pad, joined, signup } = window.XH;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const card = $(".card"), text = $(".pc__text", card), from = $(".pc__from", card), mark = $(".pc__mark", card);
  const form = $(".reach__form"), f = form.elements, msg = $(".form-msg", form), btn = $("[type=submit]", form), label = $(".stamps__label", btn);
  const inner = $(".card__in"), back = $(".card__back"), scenes = card.querySelectorAll(".card__scene"), cams = card.querySelectorAll(".card__cam"), flap = $(".card__flap"), light = $(".card__light"), stamp = $(".pc__stamp", card);
  const left = $(".write__left"), done = $(".write__done"), sheet = $("dialog.write"), wall = $(".hang__wall");
  const MAX = 500;

  /* ---------- The handwriting ---------- */
  // whole characters, so an emoji isn't cut in half
  const letters = (t) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(t)].map((x) => x.segment) : Array.from(t));
  let inked = [], penFree = 0;
  function write(t) {
    const want = letters(t);
    let same = 0;
    while (same < want.length && same < inked.length && want[same] === inked[same]) same++;
    while (text.childNodes.length > same) text.lastChild.remove();
    // one letter after another: a fast typist (or a paste) leaves the pen catching up, never more than a second behind
    const now = performance.now(), fresh = want.length - same, gap = Math.min(45, 1000 / Math.max(1, fresh));
    penFree = Math.max(now, Math.min(penFree, now + 300));
    for (const ch of want.slice(same)) {
      const s = document.createElement("span");
      s.textContent = ch;
      if (!reduced) { s.className = "ink"; s.style.animationDelay = `${Math.round(penFree - now)}ms`; penFree += gap; }
      text.append(s);
    }
    inked = want;
    fit(text);
  }
  function fit(el, size = 4.2, step = 0.1) { // smaller writing as the card fills up
    do el.style.fontSize = `${size}cqw`; while (el.scrollHeight > el.clientHeight && (size -= step) > 2.4);
  }
  const turn = (over) => card.classList.toggle("is-over", over);
  function draw() {
    const n = MAX - f.message.value.length;
    left.textContent = n <= 60 ? `${n} left` : "";
    write(f.message.value);
    from.textContent = f.name.value.trim() ? `from ${f.name.value.trim()}` : "";
    if (f.message.value || f.name.value) turn(true);
  }
  form.addEventListener("focusin", () => turn(true));
  form.addEventListener("input", (e) => { e.target.classList.remove("is-bad"); draw(); });
  addEventListener("resize", draw);

  // already on the list: the email is only for a reply
  const known = () => { if (joined()) { f.email.placeholder = "Email for a reply (stays private)"; f.email.required = false; } };
  known(); addEventListener("xh:joined", known);

  /* ---------- Sending ---------- */
  const rest = () => { label.textContent = "Send the postcard"; };
  const OUT = "cubic-bezier(.23,1,.32,1)", MOVE = "cubic-bezier(.77,0,.175,1)";
  const FLAT = "translate(0%, 0%) scale(1) rotateX(0deg) rotateY(180deg)";
  // the card in the letter box slot, p of the way in (0 to 1); the numbers are measured off the photo
  const slot = (p) => `translate(-.3%, ${4.7 - 20 * p}%) scale(.3) rotateX(48deg) rotateY(180deg)`;
  const cut = (p) => `inset(${p * 100}% 0 0 0)`;
  const zoom = (from, to, opts) => cams.forEach((c) => c.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], { fill: "forwards", ...opts }));
  const swing = (angles, opts) => flap.animate(angles.map((a) => ({ transform: `rotateX(${-a}deg)` })), { fill: "forwards", ...opts }); // the flap hangs from its top edge
  const open = (on) => scenes.forEach((x) => x.classList.toggle("is-open", on));
  let feed = null, closing = 0;
  const stop = () => { clearTimeout(closing); [...cams, flap, light].forEach((el) => el.getAnimations().forEach((x) => x.cancel())); };
  function into(from, to, opts) { // slides the card into the slot; what has gone in is cut off at the brass
    back.animate([{ clipPath: cut(from) }, { clipPath: cut(to) }], { fill: "forwards", ...opts });
    return inner.animate([{ transform: slot(from) }, { transform: slot(to) }], { fill: "forwards", ...opts });
  }
  async function mailing() { // runs while the postcard is really being sent
    stamp.classList.toggle("is-on", reduced); mark.classList.toggle("is-on", reduced);
    label.textContent = "Sending";
    if (reduced) return;
    if (document.activeElement && document.activeElement !== btn) document.activeElement.blur(); // phones: the keyboard goes away
    turn(true);
    const r = card.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) card.scrollIntoView({ block: "nearest" });
    // 1. the stamp tears off the button and flies onto the card
    const a = $(".stamps__stamp", btn).getBoundingClientRect(), fly = stamp.cloneNode();
    fly.className = "flying"; fly.style.width = `${a.width}px`; sheet.append(fly); // inside the window, or it flies behind it
    const b = stamp.getBoundingClientRect(), k = b.width / a.width;
    btn.classList.add("is-torn");
    await fly.animate([
      { transform: `translate(${a.left}px, ${a.top}px)` },
      { transform: `translate(${a.left + 14}px, ${a.top - 10}px) rotate(9deg) scale(1.08)`, offset: 0.28, easing: MOVE },
      { transform: `translate(${b.left}px, ${b.top}px) scale(${k})` }], { duration: 720, easing: OUT, fill: "forwards" }).finished;
    stamp.classList.add("is-on"); fly.remove();
    // 2. the postmark thumps down on it
    mark.classList.add("is-on");
    await mark.animate([{ opacity: 0, transform: "scale(1.8)" }, { opacity: 1, transform: "none" }], { duration: 200, delay: 90, fill: "backwards", easing: "cubic-bezier(.5,0,.9,.4)" }).finished;
    card.animate([{ transform: "none" }, { transform: "translateY(7px)", offset: 0.25 }, { transform: "none" }], { duration: 240, easing: OUT });
    await new Promise((ok) => setTimeout(ok, 330));
    // 3. off to Grand Central; the card feeds at the slot until the answer comes
    stop(); open(true);
    zoom(1, 1.4, { duration: 900, easing: MOVE });
    light.animate([{ transform: "translateX(-110%)" }, { transform: "translateX(240%)" }], { duration: 2400, iterations: Infinity, easing: "cubic-bezier(.45,0,.55,1)" });
    swing([0, 52], { duration: 320, delay: 580, easing: OUT });
    await inner.animate([{ transform: FLAT }, { transform: slot(0) }], { duration: 850, easing: MOVE, fill: "forwards" }).finished;
    const nudge = { duration: 650, iterations: Infinity, direction: "alternate", easing: "cubic-bezier(.45,0,.55,1)" };
    feed = into(0, 0.3, nudge);
    swing([52, 60], nudge);
    zoom(1.4, 1.52, { duration: 9000, easing: OUT }); // keeps creeping in for as long as it takes
  }
  const still = () => [inner, back].forEach((el) => el.getAnimations().forEach((x) => { if (!(x instanceof CSSTransition)) x.cancel(); }));
  async function drop() { // sent: the rest of the card goes in
    label.textContent = "Sent";
    if (!feed) return;
    const p = 0.3 * feed.effect.getComputedTiming().progress;
    feed = null; still();
    await into(p, 1, { duration: 380, easing: "cubic-bezier(.5,0,.75,.6)" }).finished;
    await swing([60, 0, 20, 0, 7, 0], { duration: 750, easing: "linear" }).finished; // and the flap swings shut behind it
    await new Promise((ok) => setTimeout(ok, 200));
  }
  function unmail() { // not sent: the card comes back out and the stamp goes back on the button
    if (feed) { feed = null; still(); inner.animate([{ transform: slot(0) }, { transform: FLAT }], { duration: 450, easing: OUT }); }
    clear();
  }
  function clear() {
    open(false); clearTimeout(closing); closing = setTimeout(stop, 450); // once it has faded out
    btn.classList.remove("is-torn"); rest();
    stamp.classList.remove("is-on"); mark.classList.remove("is-on");
  }
  function finish(title, line, up) {
    form.hidden = true; done.hidden = false;
    done.innerHTML = `<h2>${title}</h2><p>${line}</p>${up ? `<button class="write__see btn btn--hit" type="button">See it on the wall</button>` : ""}<button class="write__again" type="button">Write another</button>`;
    done.focus({ preventScroll: true });
    $(".write__again", done).addEventListener("click", () => { done.hidden = true; form.hidden = false; f.message.focus(); });
  }
  function blank() { // a new card, photo side up
    form.reset(); draw(); clear();
    inner.style.transition = "none"; turn(false); still(); inner.offsetWidth; inner.style.transition = "";
    if (!reduced) card.animate([{ opacity: 0 }, { opacity: 1 }], 500);
  }
  function byEmail(d) {
    location.href = `mailto:${S.contactEmail}?subject=${encodeURIComponent(`Postcard from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`;
    msg.textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${S.contactEmail}.`;
  }
  const fail = (t) => { msg.className = "form-msg err"; msg.textContent = t; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = (n) => f[n].value.trim();
    const d = { name: val("name"), email: val("email"), message: val("message"), website: val("website") };
    const bad = [];
    if (d.message.length < 2) bad.push("message");
    if (!d.name) bad.push("name");
    if (d.email ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) : !joined()) bad.push("email");
    bad.forEach((n) => f[n].classList.add("is-bad"));
    if (bad.length) {
      fail(`Check your ${bad.join(", ").replace(/, ([^,]*)$/, " and $1")}.`);
      f[bad[0]].focus();
      return;
    }
    if (d.message.length > MAX) return fail(`That's too long for a postcard. Keep it to ${MAX} characters.`);
    if (!api) return byEmail(d);
    btn.disabled = true;
    msg.className = "form-msg visually-hidden"; msg.textContent = "Sending…";
    let sent = false;
    try {
      const answer = send({ type: "postcard", ...d });
      answer.catch(() => {}); // handled below, once the card is at the letter box
      await mailing();
      const res = await answer;
      if (res.error === "fields") return fail("Check your name, email and message.");
      if (res.error === "many") return fail("That's five postcards today. Send the next one tomorrow.");
      if (!res.ok) return byEmail(d);
      sent = true; msg.textContent = "";
      const first = esc(d.name.split(" ")[0]);
      // the postcard is what makes them a Founding Fan; only the first name, like on the wall
      const isNew = !joined() && !d.website;
      const fan = isNew ? await signup({ email: d.email, name: d.name.split(/\s+/)[0], how: "postcard" }).catch(() => null) : null;
      await drop();
      const up = res.shown ? "Your postcard is up." : "I'll read your postcard first, then it goes up.";
      finish(fan && fan.founding ? `You're Founding&nbsp;Fan No.&nbsp;${pad(fan.fan)}` : "It's in the mail",
        !isNew ? `Thanks, ${first}. ${up}`
          : !fan ? `${up} You're not on my list yet, though: that part didn't go through. Press Join at the top to try again.`
          : `Thanks, ${first}. ${up} You'll hear new songs first.`, res.shown);
      done.insertAdjacentHTML("beforeend", `<p class="write__credit">Letter box at Grand Central, photo by <a href="https://commons.wikimedia.org/wiki/File:Letter_Box_at_Grand_Central_Terminal.jpg">DanTD</a>, retouched, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`);
      blank();
      if (res.shown) {
        cards.unshift({ name: d.name.split(" ")[0], text: d.message, date: new Date() });
        lay();
        $(".write__see", done).addEventListener("click", () => {
          sheet.close();
          const it = $("[data-i='0']", wall);
          $(".hang").scrollIntoView();
          if (!reduced) it.animate([{ opacity: 0, transform: "translateY(-60px) rotate(-9deg) scale(1.8)" }, { opacity: 1, transform: "rotate(9deg) scale(1.15)", offset: 0.45 }, { transform: "rotate(-5deg)", offset: 0.7 }, { transform: getComputedStyle(it).transform }], { duration: 1300, easing: "ease-out" });
          it.focus({ preventScroll: true });
        });
      }
    } catch { if (!sent) byEmail(d); } finally { if (!sent) unmail(); btn.disabled = false; }
  });

  /* ---------- The wall ---------- */
  // real pictures between the fans' cards: his photos and old public-domain postcards (images/wall/README.txt). [name, height / width]
  const PICS = [["old-01", 0.63], ["ny-00", 0.64], ["old-02", 0.63], ["me-keys", 0.77], ["ny-02", 0.65], ["old-03", 1.58], ["ny-04", 1.6], ["london", 1.25], ["old-08", 0.64], ["ny-06", 1.55], ["old-09", 0.63], ["me-stage", 1.07], ["ny-07", 0.63], ["old-10", 0.62], ["ny-09", 0.65], ["los-angeles", 0.68], ["old-12", 1.58], ["ny-12", 0.66], ["old-13", 0.62], ["me-studio", 0.81], ["ny-13", 1.58], ["old-15", 0.63], ["ny-14", 0.64], ["mexico-city", 1.46], ["old-19", 1.6], ["ny-18", 0.64], ["old-23", 1.56], ["me-violins", 0.57], ["ny-25", 0.75], ["old-25", 0.63], ["ny-26", 1.3], ["new-york", 1.24], ["old-28", 0.78], ["ny-27", 0.77], ["old-35", 1.56], ["me-school", 0.56], ["ny-30", 1.59], ["old-38", 1.58], ["ny-32", 0.63], ["paris", 1.46], ["old-43", 1.6], ["ny-34", 1.56], ["old-45", 0.64], ["me-guitar", 0.59], ["ny-36", 0.64], ["old-46", 0.65], ["ny-41", 0.63], ["seoul", 1.46], ["old-48", 0.63], ["ny-42", 0.64], ["old-49", 0.5], ["me-night", 0.59], ["ny-48", 0.64], ["old-50", 0.5], ["ny-50", 0.64], ["tokyo", 0.69], ["old-55", 1.59], ["ny-52", 0.67], ["old-63", 0.6], ["old-64", 0.62], ["old-65", 0.63], ["old-67", 0.64]];
  const cards = []; // the fans', newest first
  // three real cards; a long message gets the one with the most room to write
  const back3 = (c, i) => `<div class="pc pc--${c.text.length > 150 || c.text.split("\n").length > 4 ? "long" : ["newyork", "photo", "long"][i % 3]}">
    <p class="pc__text">${esc(c.text)}</p>
    <p class="pc__to"><span>Xander Hudson</span><span>New York, NY</span><span>from ${esc(c.name)}, <time>${new Date(c.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time></span></p>
    <img class="pc__stamp" src="images/postcard/stamp.webp" alt="" width="360" height="421"><img class="pc__mark" src="images/postcard/postmark.webp" alt="" width="300" height="300"></div>`;
  const CLIP = `<img class="hung__clip" src="images/wall/clip.webp" alt="" width="80" height="108">`;
  // the same "random" numbers every time, so the wall doesn't reshuffle between visits
  const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function lay() {
    const W = wall.clientWidth, H = wall.clientHeight, at = wall.getBoundingClientRect();
    const box = (el, pad) => { const r = el.getBoundingClientRect(); return { l: r.left - at.left - pad, t: r.top - at.top - pad, r: r.right - at.left + pad, b: r.bottom - at.top + pad }; };
    const big = box($(".hang__big"), -8);
    const long = Math.max(60, Math.min(96, W / 15)), rows = Math.max(3, Math.round(H / (long * 1.3))), pitch = H / rows;
    let html = "", n = 0;
    const wide = [];
    for (let row = 0; row < rows; row++) {
      const y0 = row * pitch + 16 + rnd(row + 90) * 6, tilt = (rnd(row + 40) - 0.5) * 0.02; // the wires run a little crooked
      html += `<i class="wire" style="top:${y0}px;transform:rotate(${tilt}rad)"></i>`;
      for (let x = -rnd(row + 7) * long * 0.5; x < W; n++) {
        const [name, ratio] = PICS[n % PICS.length], size = long * (0.84 + rnd(n) * 0.2);
        const w = ratio > 1 ? size / ratio : size, h = w * ratio, y = y0 + (x + w / 2) * tilt + 2;
        const under = x > big.l && x + w < big.r && y > big.t && y + h < big.b;
        if (!under) {
          const spot = `style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;--r:${((rnd(n + 300) - 0.5) * 7).toFixed(1)}deg"`;
          const covered = x + w > big.l && x < big.r && y + h > big.t && y < big.b + long;
          if (ratio < 0.7 && !covered && x > 0 && x + w < W && y + h < H) wide.push(html.length), html += `\0${wide.length - 1}|${spot}|`;
          else html += `<div class="hung" ${spot}>`;
          html += `<img src="images/wall/${name}.webp" alt="" decoding="async">${CLIP}</div>`;
        }
        x += w + 3 + rnd(n + 600) * long * 0.12;
      }
    }
    // the fans' cards take the places of wide pictures, spread over the whole wall, up to three in four of them
    const order = wide.map((_, i) => i).sort((a, b) => rnd(a + 900) - rnd(b + 900)).slice(0, Math.ceil(wide.length * 0.75));
    wall.innerHTML = html.replace(/\0(\d+)\|(style="[^"]*")\|(<img[^>]*>)(<img[^>]*>)<\/div>/g, (_, k, spot, pic, clip) => {
      const i = order.indexOf(Number(k)), c = i >= 0 && cards[i];
      return c ? `<button type="button" class="hung" data-i="${i}" ${spot} aria-label="Postcard from ${esc(c.name)}">${back3(c, i)}${clip}</button>` : `<div class="hung" ${spot}>${pic}${clip}</div>`;
    });
    wall.querySelectorAll(".pc__text").forEach((el) => fit(el, 9, 0.6));
    $(".hang__read").hidden = !cards.length;
  }
  let width = 0;
  new ResizeObserver(() => { if (wall.clientWidth !== width) { width = wall.clientWidth; lay(); } }).observe(wall); // width only: a phone's address bar changes the height all the time

  /* ---------- The two windows ---------- */
  const read = $("dialog.read");
  let reading = 0;
  function show(i) {
    reading = Math.max(0, Math.min(cards.length - 1, i));
    $(".read__card", read).innerHTML = back3(cards[reading], reading);
    if (!read.open) read.showModal();
    fit($(".pc__text", read));
    $(".read__row span", read).textContent = `${reading + 1} of ${cards.length}`;
    read.querySelectorAll("[data-step]").forEach((b) => { b.disabled = !cards[reading + Number(b.dataset.step)]; });
  }
  wall.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) show(Number(b.dataset.i)); });
  $(".hang__read").addEventListener("click", () => show(0));
  read.addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) show(reading + Number(b.dataset.step)); });
  read.addEventListener("keydown", (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) show(reading + s); });
  $("[data-write]").addEventListener("click", () => { sheet.showModal(); fit(text); });
  [sheet, read].forEach((d) => d.addEventListener("click", (e) => { if (e.target === d && d === read || e.target.closest(".shut")) d.close(); }));

  document.fonts.ready.then(() => { if (width) lay(); });
  if (api) fetch(`${api}?postcards=1`).then((r) => r.json()).then((r) => {
    if (!r.ok || !r.cards || !r.cards.length) return;
    cards.push(...r.cards);
    lay();
  }).catch(() => {});
})();

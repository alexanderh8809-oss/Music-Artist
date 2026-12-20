/* Contact: a postcard to Xander. What you type is written onto the card as you go; sending it
   postmarks the card, mails it off, and it lands in the public list below (backend/Code.gs, "Postcards" tab).
   Business messages stay private: they go to the "Inquiries" tab, like the EPK form. */
(function () {
  const S = window.SITE || {};
  const { $, esc, send, api } = window.XH;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = $(".write__desk"), card = $(".card"), text = $(".pc__text"), from = $(".pc__from"), mark = $(".pc__mark");
  const form = $(".reach__form"), f = form.elements, msg = $(".form-msg", form), btn = $("[type=submit]", form), label = $(".stamps__label", btn);
  const inner = $(".card__in"), back = $(".card__back"), scenes = card.querySelectorAll(".card__scene"), cams = card.querySelectorAll(".card__cam"), flap = $(".card__flap"), light = $(".card__light"), stamp = $(".pc__stamp", card);
  const left = $(".write__left"), done = $(".write__done"), swap = $(".write__swap"), mail = $(".mail"), list = $(".mail__list");
  const MAX = 500;
  let business = false;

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
  function fit(el) { // smaller writing as the card fills up
    let size = 4.2;
    do el.style.fontSize = `${size}cqw`; while (el.scrollHeight > el.clientHeight && (size -= 0.1) > 2.4);
  }
  const turn = (over) => card.classList.toggle("is-over", over);
  function draw() {
    const n = MAX - f.message.value.length;
    left.textContent = n <= 60 ? `${n} left` : "";
    if (business) return;
    write(f.message.value);
    from.textContent = f.name.value.trim() ? `from ${f.name.value.trim()}` : "";
    if (f.message.value || f.name.value) turn(true);
  }
  form.addEventListener("focusin", () => { if (!business) turn(true); });
  form.addEventListener("input", (e) => { e.target.classList.remove("is-bad"); draw(); });
  addEventListener("resize", draw);

  /* ---------- Business: the same form, private, no card ---------- */
  swap.addEventListener("click", () => {
    business = !business;
    desk.classList.toggle("is-business", business);
    done.hidden = true; form.hidden = false;
    f.message.maxLength = business ? 4000 : MAX;
    f.message.placeholder = business ? "Your message" : "Dear Xander…";
    f.email.placeholder = business ? "Your email" : "Email for a reply (stays private)";
    rest();
    swap.textContent = business ? "Write a postcard instead" : "Business? Send a private message";
    msg.textContent = "";
    draw();
    f.message.focus();
  });

  /* ---------- Sending ---------- */
  const rest = () => { label.textContent = business ? "Send message" : "Send the postcard"; };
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
    fly.className = "flying"; fly.style.width = `${a.width}px`; document.body.append(fly);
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
  function finish(title, line, again) {
    form.hidden = true; done.hidden = false;
    done.innerHTML = `<h2>${title}</h2><p>${line}</p>${again ? `<button class="write__again" type="button">Write another</button>` : ""}`;
    done.focus({ preventScroll: true });
    if (again) $(".write__again", done).addEventListener("click", () => { done.hidden = true; form.hidden = false; f.message.focus(); });
  }
  function blank() { // a new card, photo side up
    form.reset(); draw(); clear();
    inner.style.transition = "none"; turn(false); still(); inner.offsetWidth; inner.style.transition = "";
    if (!reduced) card.animate([{ opacity: 0 }, { opacity: 1 }], 500);
  }
  function byEmail(d) {
    location.href = `mailto:${S.contactEmail}?subject=${encodeURIComponent(`${d.about} from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`;
    msg.textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${S.contactEmail}.`;
  }
  const fail = (t) => { msg.className = "form-msg err"; msg.textContent = t; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = (n) => f[n].value.trim();
    const d = { about: business ? "Business" : "Postcard", name: val("name"), email: val("email"), message: val("message"), website: val("website") };
    const bad = [];
    if (d.message.length < 2) bad.push("message");
    if (!d.name) bad.push("name");
    if ((business || d.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) bad.push("email");
    bad.forEach((n) => f[n].classList.add("is-bad"));
    if (bad.length) {
      fail(`Check your ${bad.join(", ").replace(/, ([^,]*)$/, " and $1")}.`);
      f[bad[0]].focus();
      return;
    }
    if (!business && d.message.length > MAX) return fail(`That's too long for a postcard. Keep it to ${MAX} characters.`);
    if (!api) return byEmail(d);
    btn.disabled = true;
    msg.className = business ? "form-msg" : "form-msg visually-hidden"; msg.textContent = "Sending…";
    let sent = false;
    try {
      const answer = send({ type: business ? "inquiry" : "postcard", ...d });
      answer.catch(() => {}); // handled below, once the card is at the letter box
      if (!business) await mailing();
      const res = await answer;
      if (res.error === "fields") return fail("Check your name, email and message.");
      if (res.error === "many") return fail("That's five postcards today. Send the next one tomorrow.");
      if (!res.ok) return byEmail(d);
      sent = true; msg.textContent = "";
      const first = esc(d.name.split(" ")[0]);
      if (business) { form.reset(); return finish("Message sent", `Thanks, ${first}. If I write back, it'll be to ${esc(d.email)}.`); }
      await drop();
      finish("It's in the mail", res.shown ? `Thanks, ${first}. Your postcard is up below.` : `Thanks, ${first}. I'll read it first, then it goes up.`, true);
      done.insertAdjacentHTML("beforeend", `<p class="write__credit">Letter box at Grand Central, photo by <a href="https://commons.wikimedia.org/wiki/File:Letter_Box_at_Grand_Central_Terminal.jpg">DanTD</a>, retouched, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`);
      blank();
      if (res.shown) {
        list.insertAdjacentHTML("afterbegin", item({ name: d.name.split(" ")[0], text: d.message, date: new Date() }));
        mail.hidden = false;
        fitAll();
        mail.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        if (!reduced) list.firstElementChild.animate([{ opacity: 0, transform: "translateY(-70px) scale(1.06)" }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: "none" }], { duration: 750, delay: 450, easing: "cubic-bezier(.34,1.45,.64,1)", fill: "backwards" });
      }
    } catch { if (!sent) byEmail(d); } finally { if (!sent && !business) unmail(); btn.disabled = false; }
  });

  /* ---------- Everyone's postcards ---------- */
  // three real cards; a long message gets the one with the most room to write
  const item = (c, i = 0) => `<li><div class="pc pc--${c.text.length > 150 || c.text.split("\n").length > 4 ? "long" : ["newyork", "photo", "long"][i % 3]}">
    <p class="pc__text">${esc(c.text)}</p>
    <p class="pc__to"><span>Xander Hudson</span><span>New York, NY</span><span>from ${esc(c.name)}, <time>${new Date(c.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time></span></p>
    <img class="pc__stamp" src="images/postcard/stamp.webp" alt="" width="360" height="421"><img class="pc__mark" src="images/postcard/postmark.webp" alt="" width="300" height="300"></div></li>`;
  const fitAll = () => document.querySelectorAll(".pc__text").forEach(fit);
  document.fonts.ready.then(fitAll);
  if (api) fetch(`${api}?postcards=1`).then((r) => r.json()).then((r) => {
    if (!r.ok || !r.cards || !r.cards.length) return;
    list.insertAdjacentHTML("beforeend", r.cards.map(item).join(""));
    mail.hidden = false;
    document.fonts.ready.then(fitAll);
  }).catch(() => {});
})();

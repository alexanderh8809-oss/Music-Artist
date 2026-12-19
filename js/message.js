/* Contact: a postcard to Xander. What you type is written onto the card as you go; sending it
   postmarks the card, mails it off, and it lands in the public list below (backend/Code.gs, "Postcards" tab).
   Business messages stay private: they go to the "Inquiries" tab, like the EPK form. */
(function () {
  const S = window.SITE || {};
  const { $, esc, send, api } = window.XH;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = $(".write__desk"), card = $(".card"), text = $(".card__text"), from = $(".card__from"), mark = $(".card__mark");
  const form = $(".reach__form"), f = form.elements, msg = $(".form-msg", form), btn = $("[type=submit]", form);
  const left = $(".write__left"), done = $(".write__done"), swap = $(".write__swap"), mail = $(".mail"), list = $(".mail__list");
  const MAX = 240;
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
    // smaller writing as the card fills up
    let size = 5.6;
    do text.style.fontSize = `${size}cqw`; while (text.scrollHeight > text.clientHeight && (size -= 0.2) > 2.4);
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
    btn.textContent = business ? "Send message" : "Send the postcard";
    swap.textContent = business ? "Write a postcard instead" : "Business? Send a private message";
    msg.textContent = "";
    draw();
    f.message.focus();
  });

  /* ---------- Sending ---------- */
  async function post() { // the postmark lands, then the card goes off in the mail
    mark.innerHTML = `New York<br>${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    mark.classList.add("is-on");
    if (reduced) return;
    const ease = "cubic-bezier(.22,.61,.36,1)";
    await mark.animate([{ opacity: 0, transform: "scale(1.7)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: ease }).finished;
    await card.animate([{ transform: "none" }, { transform: "translateY(10px) scale(.97)", offset: 0.25 }, { transform: "translate(110vw, -30vh)" }],
      { duration: 950, delay: 350, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" }).finished;
  }
  function finish(title, line, again) {
    form.hidden = true; done.hidden = false;
    done.innerHTML = `<h2>${title}</h2><p>${line}</p>${again ? `<button class="write__again" type="button">Write another</button>` : ""}`;
    done.focus({ preventScroll: true });
    if (again) $(".write__again", done).addEventListener("click", () => { done.hidden = true; form.hidden = false; f.message.focus(); });
  }
  function blank() { // a new card, photo side up
    form.reset(); draw(); turn(false);
    mark.classList.remove("is-on");
    card.getAnimations().forEach((a) => a.cancel());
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
    btn.disabled = true; msg.className = "form-msg"; msg.textContent = "Sending…";
    try {
      const res = await send({ type: business ? "inquiry" : "postcard", ...d });
      if (res.error === "fields") return fail("Check your name, email and message.");
      if (res.error === "many") return fail("That's five postcards today. Send the next one tomorrow.");
      if (!res.ok) return byEmail(d);
      msg.textContent = "";
      const first = esc(d.name.split(" ")[0]);
      if (business) { form.reset(); return finish("Message sent", `Thanks, ${first}. If I write back, it'll be to ${esc(d.email)}.`); }
      await post();
      finish("It's in the mail", res.shown ? `Thanks, ${first}. Your postcard is up below.` : `Thanks, ${first}. I'll read it first, then it goes up.`, true);
      blank();
      if (res.shown) {
        list.insertAdjacentHTML("afterbegin", item({ name: d.name.split(" ")[0], text: d.message, date: new Date() }));
        mail.hidden = false;
        mail.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        if (!reduced) list.firstElementChild.animate([{ opacity: 0, transform: "translateY(-40px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 400, easing: "cubic-bezier(.22,.61,.36,1)", fill: "backwards" });
      }
    } catch { byEmail(d); } finally { btn.disabled = false; }
  });

  /* ---------- Everyone's postcards ---------- */
  const item = (c) => `<li><p class="mail__text">${esc(c.text)}</p><p class="mail__by"><b>${esc(c.name)}</b><time>${new Date(c.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time></p></li>`;
  if (api) fetch(`${api}?postcards=1`).then((r) => r.json()).then((r) => {
    if (!r.ok || !r.cards || !r.cards.length) return;
    list.insertAdjacentHTML("beforeend", r.cards.map(item).join(""));
    mail.hidden = false;
  }).catch(() => {});
})();

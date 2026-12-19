/* Contact: pick Business or Fan, then write. Goes to the same place as the EPK form:
   the Sheet's "Inquiries" tab, which emails it to you. If the Sheet can't take it,
   the visitor's email app opens instead. */
(function () {
  const S = window.SITE || {};
  const { $, esc, send, api } = window.XH;
  const pick = $(".reach__pick"), form = $(".reach__form"), msg = $(".form-msg", form), btn = $("[type=submit]", form), title = $("h2", form);
  let about = "";

  pick.addEventListener("click", (e) => {
    const b = e.target.closest("[data-about]");
    if (!b) return;
    about = b.dataset.about;
    title.textContent = `${about} inquiry`;
    pick.hidden = true; form.hidden = false;
    title.focus({ preventScroll: true });
  });
  $(".reach__back", form).addEventListener("click", () => {
    form.hidden = true; pick.hidden = false;
    $(`[data-about="${about}"]`, pick).focus();
  });

  function byEmail(d) {
    location.href = `mailto:${S.contactEmail}?subject=${encodeURIComponent(`${d.about} inquiry from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`;
    msg.textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${S.contactEmail}.`;
  }
  function sent(d) {
    form.innerHTML = `<div class="reach__done" tabindex="-1"><h2>Message sent</h2><p>Thanks, ${esc(d.name.split(" ")[0])}. If I write back, it'll be to ${esc(d.email)}.</p></div>`;
    form.firstChild.focus();
  }

  form.addEventListener("input", (e) => e.target.classList.remove("is-bad"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = (n) => form.elements[n].value.trim();
    const d = { about, name: val("name"), email: val("email"), message: val("message"), website: val("website") };
    const bad = [];
    if (!d.name) bad.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) bad.push("email");
    if (d.message.length < 2) bad.push("message");
    bad.forEach((n) => form.elements[n].classList.add("is-bad"));
    msg.className = "form-msg" + (bad.length ? " err" : "");
    if (bad.length) {
      msg.textContent = `Add your ${bad.map((n) => (n === "email" ? "email address" : n)).join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
      form.elements[bad[0]].focus();
      return;
    }
    if (!api) return byEmail(d);
    btn.disabled = true; msg.textContent = "Sending…";
    send({ type: "inquiry", ...d }).then((res) => {
      if (res.ok) return sent(d);
      if (res.error === "fields") { msg.textContent = "Check your name, email and message."; msg.classList.add("err"); return; }
      byEmail(d);
    }).catch(() => byEmail(d)).finally(() => { btn.disabled = false; });
  });
})();

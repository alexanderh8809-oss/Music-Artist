/* Founding Fans: the pass (count + sign-up) and the register of numbered lines.
   The names come from the Google Sheet (backend/Code.gs, "Subscribers" tab).
   Only numbers and the names fans chose are public; emails never leave the Sheet. */
(function () {
  const { $, esc, pad, wireForm, welcome, wall, share, shareLink } = window.XH;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

  const count = $(".pass__count"), lines = $(".register__lines");
  const join = $(".pass__join"), msg = $(".form-msg", join);
  const mine = () => Number(store("xh_fan")) || 0;

  /* ---------- The sign-up on the pass ---------- */
  wireForm(join, "fans", () => store("xh_sign_done", "1"));
  if (store("xh_joined") === "1") {
    // already joined in this browser: show their number instead of the form
    $("form", join).hidden = true;
    const fan = mine(), key = store("xh_fan_key");
    if (fan && fan <= 1000 && key && !store("xh_sign_done")) welcome(msg, { fan, founding: true, already: true, key }, () => store("xh_sign_done", "1"));
    else if (fan && fan <= 1000) msg.innerHTML = `<b>You're Founding Fan No.&nbsp;${pad(fan)}.</b> Early access, for life.`;
    else msg.textContent = "You're on the list.";
  }

  /* ---------- Inner Circle: 5 friends joined through your link. Shares come as [listeners, joins]. ---------- */
  const CIRCLE = 5;
  const joins = (s) => (s && s[1]) || 0;

  const shareBtn = $(".share__btn");
  function drawShare(w) {
    const fan = mine();
    if (!fan) return;
    $(".share__mine").hidden = false;
    $(".share__locked").hidden = true;
    $(".share__url").value = shareLink(fan);
    const j = joins(w && w.shares && w.shares[fan]);
    $(".share__count").innerHTML = !(w && w.ok) ? "Your link. Friends who join through it show up here."
      : j >= CIRCLE ? "<b>You're in the Inner Circle.</b> Thank you for bringing people in."
      : `<b>${j}</b> of ${CIRCLE} friends joined through your link.`;
  }
  shareBtn.addEventListener("click", () => share($(".share__url").value, shareBtn, "Listen to Xander Hudson"));
  $(".share__url").addEventListener("focus", (e) => e.target.select());

  /* ---------- The back wall: each signed name, small, in handwriting, behind the page ----------
     Placed from the fan's number, so a name stays in the same spot on every visit. */
  const wallEl = $(".backwall");
  function drawWall(names) {
    const rand = (n, k) => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    wallEl.innerHTML = names.map(({ n, name }) =>
      `<span style="left:${(rand(n, 1) * 92).toFixed(1)}%;top:${(rand(n, 2) * 96).toFixed(1)}%;` +
      `font-size:${14 + Math.round(rand(n, 3) * 12)}px;transform:rotate(${(rand(n, 4) * 16 - 8).toFixed(1)}deg)">${esc(name)}</span>`).join("");
  }

  /* ---------- The register ---------- */
  function draw(w) {
    drawShare(w);
    if (!w || !w.ok) {
      // the Sheet isn't sharing the register yet: show the empty page, honestly
      count.innerHTML = `<b>1,000</b> spots`;
      lines.innerHTML = Array.from({ length: 12 }, (_, i) => `<li><span class="n">${pad(i + 1)}</span><span class="who"></span></li>`).join("");
      lines.insertAdjacentHTML("afterend", `<p class="register__more">The register fills in as fans join.</p>`);
      return;
    }
    const limit = w.limit || 1000, taken = Math.min(w.taken || 0, limit);
    const names = {}; (w.names || []).forEach((x) => (names[x.n] = x.name));
    const shares = w.shares || {};
    drawWall(w.names || []);
    count.innerHTML = taken >= limit
      ? `All <b>${limit.toLocaleString()}</b> taken`
      : `<b>${(limit - taken).toLocaleString()}</b> of ${limit.toLocaleString()} left`;
    const me = mine(), shown = Math.min(limit, Math.max(taken + 6, 14));
    let html = "";
    for (let n = 1; n <= shown; n++) {
      const circle = n <= taken && joins(shares[n]) >= CIRCLE;
      const cls = [n === me && "is-me", circle && "is-circle"].filter(Boolean).join(" ");
      const tag = circle ? ` <span class="rank">Inner Circle</span>` : "";
      let who = "";
      if (names[n]) who = `<span class="who">${esc(names[n])}${tag}</span>`;
      else if (n <= taken) who = `<span class="who who--plain">Founding fan${tag}</span>`;
      else if (n === taken + 1) who = `<span class="who who--open">your name here</span>`;
      else who = `<span class="who"></span>`;
      html += `<li${cls ? ` class="${cls}"` : ""}><span class="n">${pad(n)}</span>${who}</li>`;
    }
    lines.innerHTML = html;
    const old = $(".register__more"); if (old) old.remove();
    if (taken >= limit) lines.insertAdjacentHTML("afterend", `<p class="register__more">The register is full. Join the list anyway for everything else.</p>`);
  }

  const load = (again) => wall(again).then(draw);
  load();
  // a new signature shows up as soon as it's written
  addEventListener("xh:joined", () => setTimeout(() => load(true), 400));
  addEventListener("xh:signed", () => load(true));
})();

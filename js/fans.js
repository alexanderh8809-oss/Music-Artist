/* Founding Fans: the pass (count + sign-up), the share link, the demo fans break open,
   and the back wall of names. Data comes from the Google Sheet (backend/Code.gs).
   Only the names fans chose are public; emails never leave the Sheet. */
(function () {
  const { $, esc, pad, wireForm, welcome, wall, share, shareLink } = window.XH;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

  const count = $(".pass__count");
  const join = $(".pass__join"), msg = $(".form-msg", join);
  const mine = () => Number(store("xh_fan")) || 0;

  /* ---------- The sign-up on the pass ---------- */
  wireForm(join, "fans", () => store("xh_sign_done", "1"));
  if (store("xh_joined") === "1" && mine()) {
    // already joined in this browser: show their number instead of the form
    // (joined before numbers were saved? the form stays, so typing their email again gets their number and link back)
    $("form", join).hidden = true;
    const fan = mine(), key = store("xh_fan_key");
    if (fan && fan <= 1000 && key && !store("xh_sign_done")) welcome(msg, { fan, founding: true, already: true, key }, () => store("xh_sign_done", "1"));
    else if (fan && fan <= 1000) msg.innerHTML = `<b>You're Founding Fan No.&nbsp;${pad(fan)}.</b> Early access, for life.`;
    else msg.textContent = "You're on the list.";
  }

  /* ---------- Inner Circle: 5 friends joined through your link. Shares come as [listeners, joins]. ---------- */
  const CIRCLE = 5;
  const shareBtn = $(".share__btn");
  function drawShare(w) {
    const fan = mine();
    if (!fan) return;
    $(".share__mine").hidden = false;
    $(".share__locked").hidden = true;
    $(".share__url").value = shareLink(fan);
    const j = ((w && w.shares && w.shares[fan]) || [0, 0])[1];
    $(".share__count").innerHTML = !(w && w.ok) ? "Your link. Friends who join through it show up here."
      : j >= CIRCLE ? "<b>You're in the Inner Circle.</b> Thank you for bringing people in."
      : `<b>${j}</b> of ${CIRCLE} friends joined through your link.`;
  }
  shareBtn.addEventListener("click", () => share($(".share__url").value, shareBtn, "Listen to Xander Hudson"));
  $(".share__url").addEventListener("focus", (e) => e.target.select());

  /* ---------- Break open the demo ---------- */
  const box = $(".unlock");
  const audio = (src, label) => `<audio class="unlock__audio" controls preload="none" src="${esc(src)}" aria-label="${esc(label)}"></audio>`;
  const isAudio = (u) => /\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(u);
  function drawUnlock(u) {
    if (!u) return; // nothing in the Unlock tab: keep the "next demo soon" card
    const done = !!u.url, total = Math.min(u.total, u.goal), pct = Math.round((total / u.goal) * 100), fan = mine();
    const play = done
      ? (isAudio(u.url) ? audio(u.url, "Full track") : `<a class="btn btn--hit" href="${esc(u.url)}" target="_blank" rel="noopener" data-track="unlock_listen">Hear the full track</a>`)
      : (u.preview ? audio(u.preview, "Preview") : "");
    const act = done ? ""
      : fan ? `<button class="btn btn--hit unlock__share" type="button">Share to break it open</button>`
      : `<a class="btn btn--hit" href="#pass">Join to get your share link</a>`;
    box.innerHTML = `
      <p class="label unlock__kicker">${done ? "Broken open by the fans" : "Break open the demo"}</p>
      <h2 id="unlock-title">${esc(u.song)}</h2>
      <p class="unlock__how">${done ? "You shared it this far. Here's the whole thing."
        : u.preview ? "This is a piece of it. Once fans' links bring in enough new people, the full track opens for everyone."
        : "Once fans' links bring in enough new people, the full track opens for everyone."}</p>
      ${play}
      <div class="unlock__bar" role="progressbar" aria-label="Progress to the full track" aria-valuemin="0" aria-valuemax="${u.goal}" aria-valuenow="${total}"><i style="width:${pct}%"></i></div>
      <p class="unlock__count"><b>${u.total.toLocaleString()}</b> of ${u.goal.toLocaleString()} new people</p>
      ${act}`;
    const btn = $(".unlock__share", box);
    if (btn) btn.addEventListener("click", () => share(shareLink(fan), btn, `Help break open Xander Hudson's new demo "${u.song}"`));
  }

  /* ---------- The back wall: tons of names, small and faint, behind the whole page ----------
     The real names repeat (shuffled the same way every visit) until they fill the page, with commas between. */
  const wallEl = $(".backwall");
  function drawWall(names) {
    if (!names.length) { wallEl.innerHTML = ""; return; }
    const rand = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    const fill = Math.max(names.length, Math.ceil((wallEl.offsetWidth * wallEl.offsetHeight) / 2600));
    let html = "";
    for (let i = 0; i < fill; i++) {
      const name = String(names[Math.floor(rand(i, 1) * names.length)].name).trim();
      html += `<span style="font-size:${13 + Math.round(rand(i, 2) * 9)}px;opacity:${(0.5 + rand(i, 3) * 0.5).toFixed(2)}">${esc(name)}${i < fill - 1 ? "," : ""}</span> `;
    }
    wallEl.innerHTML = html;
  }

  function draw(w) {
    drawShare(w);
    if (!w || !w.ok) { count.innerHTML = `<b>1,000</b> spots`; return; }
    const limit = w.limit || 1000, taken = Math.min(w.taken || 0, limit);
    count.innerHTML = taken >= limit
      ? `All <b>${limit.toLocaleString()}</b> taken`
      : `<b>${(limit - taken).toLocaleString()}</b> of ${limit.toLocaleString()} left`;
    drawUnlock(w.unlock);
    drawWall(w.names || []);
  }

  const load = (again) => wall(again).then(draw);
  load();
  // a new name shows up as soon as it's written
  addEventListener("xh:joined", () => setTimeout(() => load(true), 400));
  addEventListener("xh:signed", () => load(true));
})();

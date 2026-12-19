/* Founding Fans: the pass (count + sign-up), the Inner Circle, the demo fans break open,
   and the fans' names for the back wall (drawn by js/backwall.js). Data comes from the Google Sheet (backend/Code.gs).
   Only the names fans chose are public; emails never leave the Sheet. */
(function () {
  const { $, esc, pad, wireForm, welcome, wall, share, circle } = window.XH;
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

  /* ---------- Inner Circle: friends who joined through your links fill the ring and uncover the demo's title. ---------- */
  const CIRCLE = 5;
  const ring = $(".ring"), shareBtn = $(".sleeve");
  function drawCircle(c, w) {
    if (!mine()) return;
    $(".share__mine").hidden = false;
    $(".share__locked").hidden = true;
    // an older backend only has the counts that come with the wall
    const known = (c && c.ok) || (w && w.ok), goal = (c && c.goal) || CIRCLE;
    const n = c && c.ok ? c.joins : ((w && w.shares && w.shares[mine()]) || [0, 0])[1], left = goal - n, done = left <= 0;
    ring.style.setProperty("--off", 1 - Math.min(n, goal) / goal);
    ring.classList.toggle("is-full", done);
    ring.setAttribute("aria-valuenow", Math.min(n, goal));
    $(".ring__n").textContent = done ? "You're in" : known ? n : "";
    $(".ring__of").textContent = done || !known ? "" : `of ${goal} in`;
    const title = (c && c.title) || "";
    $(".vault").hidden = !title;
    $(".vault__label").textContent = done ? "Unlocked demo" : "Locked demo";
    $(".vault__title").setAttribute("aria-label", title.replace(/_+/g, " hidden "));
    $(".vault__title").innerHTML = esc(title).replace(/_/g, "<i></i>");
    $(".vault__open").hidden = !(c && c.url);
    if (c && c.url) $(".vault__open").href = c.url;
    $(".share__count").textContent = !known ? "Friends who join through you show up here."
      : done ? (c && c.url ? "The whole demo is yours. Nobody outside the circle has it."
        : c && c.ok && !c.mine ? "Open this page in the browser you joined with to hear the demo."
        : "New demos reach you before anyone else.")
      : left === 1 ? "One more friend and it opens."
      : n ? `${left} more friends and it opens.` : "Each friend who joins uncovers more.";
    $(".share__friends").textContent = c && c.friends && c.friends.length ? `In because of you: ${c.friends.join(", ")}` : "";
  }
  shareBtn.addEventListener("click", () => share(shareBtn, "I got you into something early. Listen to Xander Hudson")
    .then((sent) => { if (sent) celebrate(); }));

  /* A link is on its way: the record shoots out of the sleeve, the big one spins up, fans' names fly out
     of the button, and a wave of light runs through the names behind the page. */
  let names = [];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  function celebrate() {
    if (calm.matches) return; // the words on the button and the row of apps say it
    const r = shareBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, out = "cubic-bezier(.16,1,.3,1)";
    $(".sleeve__face", shareBtn).animate([{ transform: "scale(1)" }, { transform: "scale(1.05,1.1)", offset: 0.25 }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    $(".sleeve__disc", shareBtn).animate([{ transform: "translateX(0) rotate(0)" }, { transform: "translateX(62%) rotate(540deg)", offset: 0.45 }, { transform: "translateX(0) rotate(1080deg)" }], { duration: 1700, easing: "cubic-bezier(.3,.7,.3,1)" });
    $(".ring__disc").animate([{ transform: "rotate(0)" }, { transform: "rotate(1440deg)" }], { duration: 2400, easing: out, composite: "add" });
    ring.animate([{ transform: "scale(1)" }, { transform: "scale(1.09)", offset: 0.2 }, { transform: "scale(1)" }], { duration: 700, easing: "ease-out" });
    window.XH.wallWave(x, y);
    const sky = document.createElement("div");
    sky.className = "flyers"; sky.setAttribute("aria-hidden", "true");
    document.body.append(sky);
    const words = names.length ? names : ["Xander Hudson"], small = innerWidth < 700, N = small ? 11 : 18, from = Math.floor(Math.random() * words.length);
    const all = Array.from({ length: N }, (_, i) => {
      const s = document.createElement("span"), side = (i / (N - 1)) * 2 - 1, far = 0.6 + Math.random() * 0.4;
      s.textContent = words[(from + i) % words.length];
      s.style.cssText = `left:${x}px;top:${y}px;font-size:${(small ? 15 : 18) + Math.random() * (small ? 15 : 26)}px`;
      sky.append(s);
      // fanned out over the button, up and then falling a little
      const dx = side * Math.min(innerWidth * 0.42, 460) * far, up = -(330 - Math.abs(side) * 150) * (small ? 0.55 + (i * 5 % N) / N * 0.6 : far), at = (a, b, k, o) => ({ transform: `translate(-50%,-50%) translate(${a}px,${b}px) rotate(${side * 14 * k}deg) scale(${0.5 + k * 0.5})`, opacity: o });
      return s.animate([at(0, 0, 0, 0), { ...at(dx * 0.55, up * 0.8, 0.8, 1), offset: 0.25 }, { ...at(dx * 0.9, up, 1, 1), offset: 0.6 }, at(dx, up + 70, 1, 0)], { duration: 1500 + Math.random() * 500, delay: i % 6 * 25, easing: out, fill: "both" }).finished;
    });
    Promise.allSettled(all).then(() => sky.remove());
  }

  /* ---------- Break open the demo ---------- */
  const box = $(".unlock__body");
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
    if (btn) btn.addEventListener("click", () => share(btn, `Help break open Xander Hudson's new demo "${u.song}"`));
  }

  function draw(w) {
    if (!w || !w.ok) { count.innerHTML = `<b>1,000</b> spots`; return; }
    const limit = w.limit || 1000, taken = Math.min(w.taken || 0, limit);
    count.innerHTML = taken >= limit
      ? `All <b>${limit.toLocaleString()}</b> taken`
      : `<b>${(limit - taken).toLocaleString()}</b> of ${limit.toLocaleString()} left`;
    drawUnlock(w.unlock);
    names = (w.names || []).map((f) => f.name);
    window.XH.backwall(names);
  }

  const load = (again) => {
    const names = wall(again);
    names.then(draw);
    Promise.all([circle(again), names]).then(([c, w]) => drawCircle(c, w));
  };
  if (mine()) drawCircle(null, null); // the button is there right away; the numbers follow
  load();
  // a new name shows up as soon as it's written
  addEventListener("xh:joined", () => setTimeout(() => load(true), 400));
  addEventListener("xh:signed", () => load(true));
})();

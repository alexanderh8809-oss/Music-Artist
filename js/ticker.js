/* Announcement strip: lines you set on the dashboard (saved in the Google Sheet backend),
   or the ones in content/config.js until you do. Each line gets a lit dot before it (css/ticker.css).
   The set is repeated so the loop is seamless and fills wide screens. */
(function () {
  const S = window.SITE || {};
  const API = (S.backend || "").trim();
  const box = document.querySelector(".ticker");
  if (!box) return;
  const esc = window.XH.esc;
  let shown = "", last = [];

  function draw(lines) {
    last = lines;
    const P = S.presave || {}, presaving = P.url && !(Date.parse(P.release) <= Date.now());
    const fallback = (presaving && P.url) || (S.links && S.links.spotify) || "merch.html";
    const sig = JSON.stringify([lines, fallback]);
    if (sig === shown) return;
    shown = sig;
    if (!lines.length) { box.hidden = true; box.innerHTML = ""; return; }
    let set = lines.map((l) => {
      const href = l.link || fallback;
      return `<a href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${esc(l.text)}</a>`;
    }).join("");
    set = set.repeat(Math.max(1, Math.ceil(8 / lines.length)));
    box.innerHTML = `<div class="ticker__track"><div class="ticker__set">${set}</div><div class="ticker__set" aria-hidden="true">${set}</div></div>`;
    box.querySelectorAll("[aria-hidden] a").forEach((a) => (a.tabIndex = -1));
    box.hidden = false;
  }

  // show the last lines this browser saw (or config.js) at once, then swap in the latest
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem("xh_announce")); } catch {}
  draw(Array.isArray(cached) ? cached : S.announcements || []);
  addEventListener("xh:next", () => draw(last));
  if (!API) return;
  fetch(API + "?announcements=1").then((r) => r.json()).then((d) => {
    if (!d.ok || !Array.isArray(d.lines)) return; // never set on the dashboard: keep config.js
    try { localStorage.setItem("xh_announce", JSON.stringify(d.lines)); } catch {}
    draw(d.lines);
  }).catch(() => {});
})();

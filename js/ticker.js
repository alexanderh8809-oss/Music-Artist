/* Announcement strip: the lines in content/config.js, doubled so the loop is seamless */
(function () {
  const S = window.SITE || {};
  const lines = S.announcements || [];
  const box = document.querySelector(".ticker");
  if (!box || !lines.length) return;
  const esc = window.XH.esc;
  const fallback = (S.links && S.links.spotify) || "#songs";
  let set = lines.map((l) => `<a href="${esc(l.link || fallback)}"${/^https?:/.test(l.link || fallback) ? ' target="_blank" rel="noopener"' : ""}>${esc(l.text)}</a>`).join("");
  set = set.repeat(Math.max(1, Math.ceil(8 / lines.length))); // wide enough to fill big screens
  box.innerHTML = `<div class="ticker__track"><div class="ticker__set">${set}</div><div class="ticker__set" aria-hidden="true">${set}</div></div>`;
  box.querySelectorAll('[aria-hidden] a').forEach((a) => a.tabIndex = -1);
  box.hidden = false;
})();

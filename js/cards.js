/* Postcards and tour tickets, shared by the home, Music and Tour pages. */
(function () {
  const { esc } = window.XH;
  const S = window.SITE || {};
  const fmt = (d) => {
    const dt = new Date(d + "T12:00:00");
    if (isNaN(dt)) return { m: "", day: esc(d) };
    return { m: dt.toLocaleString("en-US", { month: "short" }), day: dt.getDate(), y: dt.getFullYear() };
  };
  // A show: a printed ticket
  window.XH.dateCard = function (show, i = 0) {
    const f = fmt(show.date);
    return `
      <article class="ticket-stub paper">
        <div class="ticket-stub__date"><span>${esc(f.m)}</span><strong>${esc(f.day)}</strong><span>${esc(f.y || "")}</span></div>
        <div>
          <h3>${esc(show.city)}</h3>
          <p>${esc(show.venue || "")}</p>
          ${show.tickets ? `<a class="btn btn--hit btn--sm" href="${esc(show.tickets)}" target="_blank" rel="noopener" data-track="tickets">Tickets</a>` : `<span class="label">Tickets soon</span>`}
        </div>
      </article>`;
  };

  /* ---------- Shows: every date still to come, soonest first (home and Tour pages) ----------
     From the dashboard, or content/tour.js until you save there. Tells js/tour.js when they change. */
  const list = document.querySelector(".shows__list");
  if (!list) return;
  const day = window.XH.day = (d) => {
    const dt = new Date(d + "T12:00:00");
    return dt.toLocaleString("en-US", { month: "short", day: "numeric", ...(dt.getFullYear() !== new Date().getFullYear() && { year: "numeric" }) });
  };
  let drawn = "";
  function render(dates) {
    const now = new Date(), today = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const shows = window.XH.shows = dates.filter((d) => /^\d{4}-\d\d-\d\d$/.test(d.date) && d.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    const html = shows.length
      ? `<ul class="gigs">${shows.map((d) => `<li><time datetime="${esc(d.date)}">${day(d.date)}</time>
          <span class="gigs__where"><b>${esc(d.city)}</b>${esc(d.venue || "")}</span>
          ${d.tickets ? `<a class="btn btn--sm" href="${esc(d.tickets)}" target="_blank" rel="noopener" data-track="tickets">Tickets</a>` : `<span class="gigs__soon">Tickets soon</span>`}</li>`).join("")}</ul>`
      : `<p class="shows__none">No shows announced yet. <span class="if-new"><a href="#join" data-join>Join the list</a> to hear first.</span></p>`;
    const home = document.querySelector("#shows"); // the home page only mentions shows once there is one
    if (home) home.hidden = !shows.length;
    if (html === drawn) return;
    list.innerHTML = drawn = html;
    dispatchEvent(new Event("xh:shows"));
  }
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("xh_shows")); } catch {}
  const printed = (window.TOUR || []).flatMap((r) => r.dates || []);
  render(saved || printed);
  if (window.XH.api) fetch(window.XH.api + "?shows=1").then((r) => r.json()).then((d) => {
    if (!d.ok) return;
    try { localStorage.setItem("xh_shows", JSON.stringify(d.shows)); } catch {}
    render(d.shows || printed);
  }).catch(() => {});
})();

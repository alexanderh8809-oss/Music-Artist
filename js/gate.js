/* Password gate while the site isn't ready. Loaded first in <head> of every fan page.
   To open the site to everyone: set LOCK to "".
   To change the password: LOCK = its SHA-256, lowercase (printf %s 'new-password' | shasum -a 256).
   shortcut: a curtain, not a safe. The files are public on GitHub; real privacy needs a host with logins. */
(function () {
  const LOCK = "51323c1999507fdd285e2796693d9d71265313fa43e642e41e76da5fc150700f";
  window.XH_LOCK = LOCK;
  let key = "";
  try { key = localStorage.getItem("xh_gate") || ""; } catch { /* storage blocked: stays locked */ }
  if (!LOCK || key === LOCK || /\/soon(\.html)?$/.test(location.pathname)) return;
  document.documentElement.style.display = "none"; // no flash of the page on the way out
  const here = (location.pathname.split("/").pop() || "./") + location.search + location.hash;
  location.replace("soon.html?to=" + encodeURIComponent(here));
})();

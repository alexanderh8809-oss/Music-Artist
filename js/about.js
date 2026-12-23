/* About: the wall of photos and artwork (content/photos.js). */
(function () {
  const wall = document.querySelector(".photos"), list = window.PHOTOS || [];
  wall.hidden = !list.length;
  wall.append(...list.map((p) => {
    const fig = document.createElement("figure"), img = new Image();
    img.onload = () => fig.style.setProperty("--r", img.naturalWidth / img.naturalHeight);
    img.loading = "lazy"; img.alt = p.alt || ""; img.src = p.src;
    fig.append(img);
    if (p.by) fig.append(Object.assign(document.createElement("figcaption"), { textContent: `by ${p.by}` }));
    return fig;
  }));
})();

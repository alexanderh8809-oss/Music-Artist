/* The tour photos' look, put on as you upload them (admin.html): evens out the light, warm highlights,
   cool shadows, faded blacks, film grain. Returns a JPEG under 400 KB, 1600px at most. */
window.gradePhoto = async function (file, grainSize = 40) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); } finally { URL.revokeObjectURL(url); }
  const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  const data = g.getImageData(0, 0, c.width, c.height), p = data.data;
  const luma = (i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];

  // the darkest and brightest 1% set the range, so a dim phone photo and a bright one end up alike
  const hist = new Uint32Array(256), n = p.length / 4;
  for (let i = 0; i < p.length; i += 4) hist[Math.round(luma(i))]++;
  const at = (share) => { let sum = 0, v = 0; while (v < 255 && (sum += hist[v]) < n * share) v++; return v; };
  const lo = Math.min(at(0.01), 60), hi = Math.max(at(0.99), 150, lo + 60);

  for (let i = 0; i < p.length; i += 4) {
    const l = Math.min(1, Math.max(0, (luma(i) - lo) / (hi - lo)));
    const grain = (Math.random() + Math.random() + Math.random() - 1.5) * grainSize * (1 - 0.55 * l);
    for (let k = 0; k < 3; k++) {
      let v = Math.min(1, Math.max(0, (p[i + k] - lo) / (hi - lo)));
      v = l + (v - l) * 0.88;                    // a little less colour
      v += 0.35 * (v * v * (3 - 2 * v) - v);     // soft contrast
      v = 0.055 + v * 0.925;                     // faded blacks, whites held back
      v += [0.045, 0.012, -0.05][k] * l + [-0.02, 0.008, 0.03][k] * (1 - l); // warm light, cool shade
      p[i + k] = v * 255 + grain;
    }
  }
  g.putImageData(data, 0, 0);
  for (let q = 0.82; ; q -= 0.1) {
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q));
    if (blob.size < 4e5 || q < 0.45) return blob;
  }
};

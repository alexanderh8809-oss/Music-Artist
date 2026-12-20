/* A QR code for a show's check-in link (dashboard, "Shows"). Returns 29 rows of 29 true/false squares.
   shortcut: one size only (version 3, lowest error correction), so the link can be 53 letters at most. */
window.XH_QR = function (link) {
  const N = 29, DATA = 55, FIX = 15, bytes = [...new TextEncoder().encode(link)];
  if (bytes.length > 53) throw new Error("link too long for this QR code");
  // the link as bits: "bytes" mode, how many, then the bytes, padded to full
  let bits = "0100" + bytes.reduce((s, b) => s + b.toString(2).padStart(8, "0"), bytes.length.toString(2).padStart(8, "0"));
  bits = (bits + "0000").slice(0, DATA * 8);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 0x11 : 0xec);
  // Reed-Solomon: 15 more bytes that let a phone read it with parts missing
  const exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
  const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  let gen = [1];
  for (let i = 0; i < FIX; i++) gen = [...gen, 0].map((g, k) => g ^ (k ? mul(gen[k - 1], exp[i]) : 0));
  const rest = [...data, ...Array(FIX).fill(0)];
  for (let i = 0; i < DATA; i++) { const lead = rest[i]; gen.forEach((g, k) => (rest[i + k] ^= mul(g, lead))); }
  const stream = [...data, ...rest.slice(DATA)].map((b) => b.toString(2).padStart(8, "0")).join("");
  // the fixed parts: three corner squares, the small one, the dotted lines, and the 15 format bits
  const m = Array.from({ length: N }, () => Array(N).fill(null));
  const square = (r, c, size) => { for (let y = -size; y <= size; y++) for (let x = -size; x <= size; x++) if (m[r + y] && m[r + y][c + x] !== undefined) { const d = Math.max(Math.abs(x), Math.abs(y)); m[r + y][c + x] = size === 4 ? d < 2 || d === 3 : d !== 1; } };
  square(3, 3, 4); square(3, N - 4, 4); square(N - 4, 3, 4); square(22, 22, 2);
  for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  [..."111011111000100"].forEach((b, i) => {
    const on = b === "1", a = i < 6 ? [8, i] : i === 6 ? [8, 7] : i === 7 ? [8, 8] : i === 8 ? [7, 8] : [14 - i, 8], z = i < 7 ? [N - 1 - i, 8] : [8, N - 15 + i];
    m[a[0]][a[1]] = m[z[0]][z[1]] = on;
  });
  m[N - 8][8] = true;
  // the bits snake up and down in pairs of columns, from the right, flipped in a checkerboard
  let i = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let k = 0; k < N; k++) for (const x of [c, c - 1]) {
      const r = up ? N - 1 - k : k;
      if (m[r][x] === null) m[r][x] = (stream[i++] === "1") !== ((r + x) % 2 === 0);
    }
    up = !up;
  }
  return m;
};

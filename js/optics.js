// Hemoglobin molar absorption, cm-1/M, every 10 nm from 700 to 1000 (S. Prahl, OMLC)
const HB_OXY = [290, 314, 348, 390, 446, 518, 586, 650, 710, 756, 816, 864, 916, 974, 1022, 1058, 1092, 1128, 1154, 1178, 1198, 1214, 1224, 1222, 1214, 1204, 1186, 1162, 1128, 1080, 1024];
const HB_DEOXY = [1794.28, 1540.48, 1325.88, 1102.2, 1115.88, 1405.24, 1548.52, 1311.88, 1075.44, 890.8, 761.72, 717.08, 693.76, 693.04, 692.36, 691.32, 694.32, 705.84, 726.44, 743.6, 761.84, 774.56, 777.36, 763.84, 693.44, 602.24, 525.56, 429.32, 359.656, 283.22, 206.784];

// ---------- Hero: slide between a retina photo and its vessel map ----------
(function () {
  const box = document.querySelector(".compare"), slider = document.getElementById("split");
  function set() {
    box.style.setProperty("--split", slider.value + "%");
    box.querySelector(".tag-l").hidden = slider.value < 16; box.querySelector(".tag-r").hidden = slider.value > 84;
    slider.setAttribute("aria-valuetext", `${Math.round(slider.value)}% photo, ${Math.round(100 - slider.value)}% blood vessels`);
  }
  slider.addEventListener("input", set); set();
})();

// ---------- OCT: a simulated retinal cross-section and the depth profile under the line ----------
(function () {
  const W = 760, H = 440, FOVEA = 430, img = new Float32Array(W * H);
  let seed = 5;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const vessels = [{ x: 74, r: 13 }, { x: 150, r: 8 }, { x: 236, r: 11 }, { x: 590, r: 8 }, { x: 668, r: 11 }];
  const blobs = Array.from({ length: 70 }, () => ({ x: rnd() * W, d: 14 + rnd() * 62, r: 5 + rnd() * 11 }));
  const col = new Float32Array(H);
  for (let x = 0; x < W; x++) {
    const u = (x - FOVEA) / 62, pit = Math.exp(-u * u), wide = Math.exp(-u * u / 7);
    const rpe = 300 + 16 * Math.pow((x - 390) / 380, 2) * -1 + 3 * Math.sin(x / 70);
    const rnfl = (8 + 12 * Math.max(0, 1 - x / 420)) * (1 - pit) + .5;
    // [thickness, reflectivity] from the vitreous side down to the RPE
    const layers = [[rnfl, .82], [(38 + 12 * wide) * (1 - .97 * pit), .5], [20 * (1 - .97 * pit), .24], [11 * (1 - .85 * pit), .52],
      [36 + 20 * pit, .17], [2.5, .42], [10 + 4 * pit, .25], [6, .88], [9, .38], [8, .98]];
    let y = rpe; for (const l of layers) y -= l[0];
    const top = y; col.fill(.05);
    for (const [t, v] of layers) { for (let k = Math.max(0, y | 0); k < y + t && k < H; k++) col[k] = v; y += t; }
    for (let k = Math.ceil(y); k < H; k++) {
      const d = k - y; let v = .58 * Math.exp(-d / 52);
      for (const b of blobs) { const dx = (x - b.x) / 1.7, dy = d - b.d; if (dx * dx + dy * dy < b.r * b.r) v *= .5; }
      col[k] = v + .05;
    }
    for (const v of vessels) {
      const dx = (x - v.x) / v.r; if (Math.abs(dx) >= 1.15) continue;
      const cy = top + v.r + 3, half = v.r * Math.sqrt(Math.max(0, 1 - dx * dx)), shade = 1 - .62 * Math.min(1, (1.15 - Math.abs(dx)) * 3);
      for (let k = Math.max(0, Math.floor(cy - half)); k < H; k++) { if (k < cy + half) col[k] = k < cy - half * .2 ? .9 : .5; else col[k] *= shade; }
    }
    for (let k = 0; k < H; k++) img[k * W + x] = col[k];
  }
  // Speckle: exponential intensity noise, averaged over four frames, then a slight lateral blur
  const noisy = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const g = -Math.log((rnd() + 1e-6) * (rnd() + 1e-6) * (rnd() + 1e-6) * (rnd() + 1e-6)) / 4; noisy[i] = img[i] + .2 * Math.log(g); }
  const at = (x, y) => noisy[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const b = document.getElementById("bscan").getContext("2d"), im = b.createImageData(W, H), shown = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Math.max(0, Math.min(1, .4 * at(x, y) + .2 * (at(x - 1, y) + at(x + 1, y)) + .1 * (at(x, y - 1) + at(x, y + 1)) + .02));
    shown[y * W + x] = v; const o = (y * W + x) * 4, g = 10 + 245 * Math.pow(v, 1.15);
    im.data[o] = g; im.data[o + 1] = g; im.data[o + 2] = Math.min(255, g + 4); im.data[o + 3] = 255;
  }
  b.putImageData(im, 0, 0);

  const a = document.getElementById("ascan").getContext("2d"), input = document.getElementById("scan"), box = document.querySelector(".oct"), note = document.getElementById("oct-note");
  function show() {
    const x = +input.value; box.style.setProperty("--x", (x + .5) / W * 100 + "%");
    a.fillStyle = "#1b1e28"; a.fillRect(0, 0, 200, H);
    a.beginPath();
    for (let y = 1; y < H - 1; y++) {
      let v = 0; for (let k = -2; k <= 2; k++) for (let j = -1; j <= 1; j++) v += shown[(y + j) * W + Math.max(0, Math.min(W - 1, x + k))];
      const px = 8 + v / 15 * 180; y === 1 ? a.moveTo(px, y) : a.lineTo(px, y);
    }
    a.strokeStyle = "#ff5fa8"; a.lineWidth = 2; a.lineJoin = "round"; a.stroke();
    const text = vessels.some(v => Math.abs(v.x - x) <= v.r) ? "You’re on a blood vessel: it blocks light, so the signal below it drops."
      : Math.abs(x - FOVEA) < 62 ? "You’re at the fovea, the centre of sharp vision, where the inner layers thin out." : "Each peak is a boundary or a bright layer. Try a vessel, where the shadow begins.";
    if (note.dataset.text !== text) { note.dataset.text = text; note.textContent = text + " Simulated scan."; }
  }
  input.addEventListener("input", show); show();
})();

// ---------- Hemoglobin absorption (S. Prahl, OMLC), every 10 nm from 700 to 1000 ----------
(function () {
  const oxy = HB_OXY, deoxy = HB_DEOXY;
  const root = document.getElementById("hb"), W = 640, H = 330, L = 46, R = 14, T = 26, B = 34;
  const X = nm => L + (nm - 700) / 300 * (W - L - R), Y = v => H - B - v / 2000 * (H - T - B);
  const path = a => a.map((v, i) => (i ? "L" : "M") + X(700 + i * 10).toFixed(1) + " " + Y(v).toFixed(1)).join("");
  const grid = [0, 500, 1000, 1500, 2000].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#d9dde6"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toLocaleString("en")}</text>`).join("");
  const ticks = [700, 800, 900, 1000].map(n => `<text x="${X(n)}" y="${H - 10}" text-anchor="${n === 1000 ? "end" : "middle"}">${n} nm</text>`).join("");
  root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="Line chart. Below about 797 nanometres, blood without oxygen absorbs more; above it, blood with oxygen absorbs more. Use arrow keys to read values.">
    ${grid}${ticks}
    <line x1="${X(797)}" x2="${X(797)}" y1="${T - 6}" y2="${H - B}" stroke="#596073" stroke-dasharray="3 4"/>
    <text x="${X(797) + 8}" y="${T + 2}">Equal near 797 nm</text>
    <path d="${path(deoxy)}" fill="none" stroke="#2f6bd8" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${path(oxy)}" fill="none" stroke="#c2186b" stroke-width="2.5" stroke-linejoin="round"/>
    <g class="hover" visibility="hidden"><line y1="${T}" y2="${H - B}" stroke="#1a1d26"/><circle r="5" fill="#c2186b" stroke="#f3f5f8" stroke-width="2"/><circle r="5" fill="#2f6bd8" stroke="#f3f5f8" stroke-width="2"/></g></svg><div class="tip" hidden></div>`;
  const svg = root.firstElementChild, tip = root.lastElementChild, g = svg.querySelector(".hover"), [line, a, b] = g.children;
  let at = 6;
  function show(i) {
    at = Math.max(0, Math.min(30, i)); const x = X(700 + at * 10);
    g.setAttribute("visibility", "visible"); line.setAttribute("x1", x); line.setAttribute("x2", x);
    a.setAttribute("cx", x); a.setAttribute("cy", Y(oxy[at])); b.setAttribute("cx", x); b.setAttribute("cy", Y(deoxy[at]));
    tip.hidden = false; tip.innerHTML = `<b>${700 + at * 10} nm</b><br>HbO₂ ${Math.round(oxy[at]).toLocaleString("en")}<br>Hb ${Math.round(deoxy[at]).toLocaleString("en")}`;
    const px = x / W * root.clientWidth;
    tip.style.left = (px + 14 + tip.offsetWidth > root.clientWidth ? px - 14 - tip.offsetWidth : px + 14) + "px";
  }
  const hide = () => { tip.hidden = true; g.setAttribute("visibility", "hidden"); };
  svg.addEventListener("pointermove", e => { const r = svg.getBoundingClientRect(); show(Math.round((((e.clientX - r.left) / r.width * W - L) / (W - L - R)) * 30)); });
  svg.addEventListener("pointerleave", hide); svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(tip.hidden ? at : at + d); } });
  document.getElementById("hb-table").innerHTML = "<table><thead><tr><th>nm</th><th>HbO₂</th><th>Hb</th></tr></thead><tbody>" + oxy.map((v, i) => `<tr><td>${700 + i * 10}</td><td>${v}</td><td>${Math.round(deoxy[i])}</td></tr>`).join("") + "</tbody></table>";
})();

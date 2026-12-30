// Hemoglobin molar absorption, cm-1/M, every 10 nm from 700 to 1000 (S. Prahl, OMLC)
const HB_OXY = [290, 314, 348, 390, 446, 518, 586, 650, 710, 756, 816, 864, 916, 974, 1022, 1058, 1092, 1128, 1154, 1178, 1198, 1214, 1224, 1222, 1214, 1204, 1186, 1162, 1128, 1080, 1024];
const HB_DEOXY = [1794.28, 1540.48, 1325.88, 1102.2, 1115.88, 1405.24, 1548.52, 1311.88, 1075.44, 890.8, 761.72, 717.08, 693.76, 693.04, 692.36, 691.32, 694.32, 705.84, 726.44, 743.6, 761.84, 774.56, 777.36, 763.84, 693.44, 602.24, 525.56, 429.32, 359.656, 283.22, 206.784];

// ---------- Hero: a simulated retina whose vessels respond to wavelength ----------
(function () {
  const canvas = document.getElementById("specimen"), ctx = canvas.getContext("2d");
  const slider = document.getElementById("nm"), out = document.getElementById("nm-out"), note = document.getElementById("nm-note");
  let seed = 11;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // World units: the view is 1.1 tall. Optic disc on the left, fovea on the right.
  const DISC = [-.44, 0], FOVEA = [.4, .03], VIEW = 1.1, HALF = 2.2;
  const STEP = .012;

  // Trunks follow the real arcades. Branches then fill the gaps in three passes, large to fine,
  // each leaving its parent at an acute angle and curving toward tissue that still needs supply.
  function grow(spread, phase, offset) {
    const x = [], y = [], ux = [], uy = [], parent = [], kids = [];
    const add = (px, py, p) => {
      const dx = p < 0 ? 0 : px - x[p], dy = p < 0 ? 0 : py - y[p], l = Math.hypot(dx, dy) || 1;
      x.push(px); y.push(py); ux.push(dx / l); uy.push(dy / l); parent.push(p); kids.push(0); if (p >= 0) kids[p]++; return x.length - 1;
    };
    const ox = DISC[0] + offset, oy = DISC[1], root = add(ox, oy, -1);
    const arcs = [ // superior temporal, inferior temporal, superior nasal, inferior nasal
      [[-.42, -.44], [.10, -.60], [.86, -.20]], [[-.36, .36], [.18, .62], [.98, .34]],
      [[-.50, -.20], [-.80, -.50], [-1.5, -.44]], [[-.56, .16], [-.86, .30], [-1.4, .47]]
    ];
    arcs.forEach(([a, b, c], k) => {
      let prev = root, lx = ox, ly = oy;
      for (let t = 0; t <= 1; t += .002) {
        const u = 1 - t, ease = Math.min(1, t * 5), g = phase + k * 1.9;
        const px = u * u * u * ox + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * c[0] + .012 * ease * Math.sin(t * 15 + g * 2);
        const py = u * u * u * oy + (3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * c[1]) * spread + ease * (.02 * Math.sin(t * 11 + g) + .008 * Math.sin(t * 29 + g * 3));
        if (Math.hypot(px - lx, py - ly) >= STEP) { prev = add(px, py, prev); lx = px; ly = py; }
      }
    });
    for (const [gap, bend] of [[.15, .22], [.072, .3], [.036, .42]]) {
      // targets sit in gaps at least this far from any vessel and from each other
      let food = [];
      for (let k = 0; k < 9 / (gap * gap); k++) {
        const fx = (rnd() * 2 - 1) * HALF, fy = (rnd() * 2 - 1) * .64;
        if (Math.hypot(fx - FOVEA[0], fy - FOVEA[1]) < .085 + gap * .3 || Math.hypot(fx - DISC[0], fy - DISC[1]) < .1) continue;
        if (food.some(f => Math.abs(f.x - fx) < gap && Math.hypot(f.x - fx, f.y - fy) < gap)) continue;
        food.push({ x: fx, y: fy, n: 0, d: 1e9 });
      }
      let from = 0;
      for (let it = 0; it < 220 && food.length; it++) {
        const end = x.length;
        for (const f of food) for (let i = from; i < end; i++) {
          const dx = f.x - x[i], dy = f.y - y[i], d = dx * dx + dy * dy;
          if (d >= f.d) continue;
          // a vessel already heading away from the target is a poor parent
          if ((dx * ux[i] + dy * uy[i]) < .25 * Math.sqrt(d)) continue;
          f.d = d; f.n = i;
        }
        food = food.filter(f => f.d > (it ? .0004 : gap * gap * .3));
        const pull = new Map();
        for (const f of food) {
          if (f.d > 1) continue;
          const l = Math.sqrt(f.d), p = pull.get(f.n) || [0, 0];
          p[0] += (f.x - x[f.n]) / l; p[1] += (f.y - y[f.n]) / l; pull.set(f.n, p);
        }
        from = end;
        for (const [i, p] of pull) {
          if (kids[i] >= 2) continue;
          const l = Math.hypot(p[0], p[1]) || 1, turn = (rnd() - .5) * .5;
          const dx = ux[i] * (1 - bend) + p[0] / l * bend, dy = uy[i] * (1 - bend) + p[1] / l * bend, a = Math.atan2(dy, dx) + turn;
          add(x[i] + Math.cos(a) * STEP, y[i] + Math.sin(a) * STEP, i);
        }
        if (x.length === end) break;
      }
    }
    const n = x.length, load = new Float32Array(n), leaves = [];
    for (let i = n - 1; i > 0; i--) { if (!kids[i]) { load[i] = 1; leaves.push(i); } load[parent[i]] += load[i]; }
    return { x, y, parent, load, leaves, n };
  }
  const artery = grow(.86, .4, .012), vein = grow(1.0, 3.1, -.012);
  const width = (tree, i) => (tree === vein ? .0013 : .00105) * Math.pow(Math.min(400, tree.load[i]), .43);

  // Capillaries: an irregular honeycomb, absent at the centre of the fovea
  const mesh = [];
  (function () {
    const g = .021, gx = g * .866, gy = g * 1.5, cols = Math.ceil(2 * HALF / gx), rows = Math.ceil(1.26 / gy), pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pts.push([-HALF + i * gx + (rnd() - .5) * g * .7, -.63 + j * gy + ((i + j) % 2 ? -.25 : .25) * g + (rnd() - .5) * g * .7]);
    const at = (i, j) => pts[j * (cols + 1) + i];
    const ok = p => Math.hypot(p[0] - FOVEA[0], p[1] - FOVEA[1]) > .062 && Math.hypot(p[0] - DISC[0], p[1] - DISC[1]) > .05;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = at(i, j); if (!ok(p)) continue;
      const q = at(i + 1, j), r = at(i, j + 1);
      if (ok(q) && rnd() > .06) mesh.push([p, q]);
      if ((i + j) % 2 === 0 && ok(r)) mesh.push([p, r]);
    }
  })();

  let W = 0, H = 0, S = 1, layers = null;
  const sx = v => W / 2 + v * S, sy = v => H / 2 + v * S;
  function layer(paint) { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round"; paint(g); return c; }
  function paintTree(tree, soft, mid, core) {
    return layer(g => {
      const buckets = new Map();
      for (let i = 1; i < tree.n; i++) { const k = Math.round(width(tree, i) * S * 4); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); }
      const keys = [...buckets.keys()].sort((a, b) => a - b);
      for (const [scale, extra, style] of [[3.4, 3, soft], [1, .5, mid], [.42, 0, core]]) {
        g.strokeStyle = style;
        for (const k of keys) {
          if (scale < 1 && k < 6) continue;
          g.lineWidth = Math.max(.6, k / 4 * scale + extra); g.beginPath();
          for (const i of buckets.get(k)) { const p = tree.parent[i]; g.moveTo(sx(tree.x[p]), sy(tree.y[p])); g.lineTo(sx(tree.x[i]), sy(tree.y[i])); }
          g.stroke();
        }
      }
    });
  }
  function build() {
    const k = Math.min(devicePixelRatio || 1, 1.5);
    W = Math.max(1, Math.round(canvas.clientWidth * k)); H = Math.max(1, Math.round(canvas.clientHeight * k)); S = H / VIEW;
    canvas.width = W; canvas.height = H;
    layers = {
      base: layer(g => {
        g.fillStyle = "#0e1016"; g.fillRect(0, 0, W, H);
        const glow = (x, y, r, stops) => { const f = g.createRadialGradient(sx(x), sy(y), 0, sx(x), sy(y), r * S); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.fillStyle = f; g.fillRect(0, 0, W, H); };
        glow(0, 0, 1.9, [[0, "rgba(96,26,58,.62)"], [.55, "rgba(58,18,48,.5)"], [1, "rgba(14,16,22,0)"]]);
        glow(FOVEA[0], FOVEA[1], .3, [[0, "rgba(10,8,16,.75)"], [1, "rgba(10,8,16,0)"]]);
        glow(DISC[0], DISC[1], .2, [[0, "rgba(255,206,160,.85)"], [.34, "rgba(255,160,120,.5)"], [.46, "rgba(255,120,110,.16)"], [1, "rgba(255,120,110,0)"]]);
      }),
      caps: layer(g => {
        g.strokeStyle = "rgba(226,150,190,.27)"; g.lineWidth = Math.max(.7, .0017 * S); g.beginPath();
        for (const [p, q] of mesh) { g.moveTo(sx(p[0]), sy(p[1])); g.lineTo(sx(q[0]), sy(q[1])); }
        g.stroke();
      }),
      artery: paintTree(artery, "rgba(255,60,90,.11)", "#ff4668", "#ffc2b4"),
      vein: paintTree(vein, "rgba(70,120,255,.12)", "#4a86ff", "#bcd8ff")
    };
  }

  // Blood flow: outward along arteries, back along veins
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, cells = [];
  function route(tree) {
    let i = tree.leaves[rnd() * tree.leaves.length | 0]; const r = [];
    while (i >= 0) { r.push(i); i = tree.parent[i]; }
    return tree === artery ? r.reverse() : r;
  }
  if (!still) for (let k = 0; k < 240; k++) { const tree = k % 2 ? artery : vein, r = route(tree); cells.push({ tree, r, at: rnd() * r.length }); }

  let nm = 850, shown = 850, visible = true, last = 0, dirty = true;
  const absorb = (l, sat) => {
    const f = Math.max(0, Math.min(29.999, (l - 700) / 10)), i = f | 0, m = f - i;
    return sat * (HB_OXY[i] + (HB_OXY[i + 1] - HB_OXY[i]) * m) + (1 - sat) * (HB_DEOXY[i] + (HB_DEOXY[i + 1] - HB_DEOXY[i]) * m);
  };
  // Typical saturations: about 97% in arteries, 65% in veins. Contrast is stretched so the eye can follow it.
  const glowOf = sat => Math.max(.1, Math.min(1, (absorb(shown, sat) - 380) / 720));
  function draw() {
    const a = glowOf(.97), v = glowOf(.65);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.drawImage(layers.base, 0, 0);
    ctx.globalAlpha = .35 + .5 * (a + v) / 2; ctx.drawImage(layers.caps, 0, 0);
    ctx.globalAlpha = v; ctx.drawImage(layers.vein, 0, 0);
    ctx.globalAlpha = a; ctx.drawImage(layers.artery, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const c of cells) {
      const i = c.r[c.at | 0], w = width(c.tree, i) * S; if (i === undefined) continue;
      ctx.globalAlpha = .5 * (c.tree === artery ? a : v); ctx.fillStyle = c.tree === artery ? "#ffd9c8" : "#cfe2ff";
      ctx.beginPath(); ctx.arc(sx(c.tree.x[i]), sy(c.tree.y[i]), Math.max(1, w * .34), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; dirty = false;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || now - last < 32) return;
    const dt = Math.min(100, now - last); last = now;
    if (Math.abs(nm - shown) > .2) { shown += still ? nm - shown : (nm - shown) * .25; dirty = true; }
    for (const c of cells) {
      const i = c.r[c.at | 0]; c.at += dt * (.006 + .012 * Math.min(1, c.tree.load[i] / 250));
      if (c.at >= c.r.length) { c.r = route(c.tree); c.at = 0; }
      dirty = true;
    }
    if (dirty) draw();
  }
  function set(v) {
    nm = Math.max(700, Math.min(1000, Math.round(v))); slider.value = nm; out.textContent = nm + " nm";
    note.textContent = Math.abs(nm - 797) <= 6 ? "Arteries and veins absorb equally" : nm < 797 ? "Veins absorb more" : "Arteries absorb more";
    slider.setAttribute("aria-valuetext", `${nm} nanometres. ${note.textContent}`);
  }
  slider.addEventListener("input", () => set(+slider.value));
  let drag = null;
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, v: nm }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (drag) set(drag.v + (e.clientX - drag.x) / canvas.clientWidth * 300); });
  ["pointerup", "pointercancel"].forEach(n => canvas.addEventListener(n, () => drag = null));
  new IntersectionObserver(es => visible = es[0].isIntersecting).observe(canvas);
  let timer; new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { build(); draw(); }, 120); }).observe(canvas);
  set(850); build(); draw(); requestAnimationFrame(frame);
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

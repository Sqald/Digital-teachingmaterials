'use strict';

/*
 * 電場と電位（物理 (3) 電気と磁気）
 * 点電荷 Q がつくる電場 E ＝ kQ/r²（＋ の電荷からわき出す向き）、電位 V ＝ kQ/r。いくつかの電荷があるときは重ね合わせる。
 * 電気力線は電場の向きをつないだ線、等電位線は電位が等しい点をつないだ線で、たがいに直交する。
 * 試験電荷 P（＋1）が受ける力の向きは、その点の電場の向き。値は k ＝ 1 とした目安の単位。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = {
  single: () => [{ x: 0, y: 0, q: 1 }],
  dipole: () => [{ x: -2, y: 0, q: 1 }, { x: 2, y: 0, q: -1 }],
  same: () => [{ x: -2, y: 0, q: 1 }, { x: 2, y: 0, q: 1 }],
  unequal: () => [{ x: -2, y: 0, q: 2 }, { x: 2, y: 0, q: -1 }],
  plates: () => [...Array.from({ length: 11 }, (_, i) => ({ x: -1.6, y: -3 + i * 0.6, q: 0.3, plate: true })), ...Array.from({ length: 11 }, (_, i) => ({ x: 1.6, y: -3 + i * 0.6, q: -0.3, plate: true }))],
};
const state = { preset: 'dipole', charges: PRESETS.dipole(), P: { x: 0, y: 2 }, lines: true, equi: false, grid: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -4.2, ymax: 4.2, xLabel: '', yLabel: '' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function field(x, y) {
  let ex = 0, ey = 0, v = 0;
  for (const c of state.charges) {
    const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy + 1e-6, r = Math.sqrt(r2);
    ex += (c.q * dx) / (r2 * r); ey += (c.q * dy) / (r2 * r); v += c.q / r;
  }
  return { ex, ey, v };
}

function traceLine(x, y, dir) {
  const pts = [[x, y]];
  const h = 0.04;
  for (let i = 0; i < 900; i++) {
    const f1 = field(x, y), n1 = Math.hypot(f1.ex, f1.ey) || 1;
    const mx = x + (dir * h * f1.ex) / n1 / 2, my = y + (dir * h * f1.ey) / n1 / 2;
    const f2 = field(mx, my), n2 = Math.hypot(f2.ex, f2.ey) || 1;
    x += (dir * h * f2.ex) / n2; y += (dir * h * f2.ey) / n2;
    pts.push([x, y]);
    if (Math.abs(x) > 9 || Math.abs(y) > 7) break;
    if (state.charges.some((c) => Math.sign(c.q) === -dir && Math.hypot(x - c.x, y - c.y) < 0.1)) break;
  }
  return pts;
}

function drawLines() {
  const pos = state.charges.filter((c) => c.q > 0), neg = state.charges.filter((c) => c.q < 0);
  const src = pos.length ? pos : neg, dir = pos.length ? 1 : -1;
  for (const c of src) {
    const n = c.plate ? 3 : Math.round(12 * Math.abs(c.q));
    for (let k = 0; k < n; k++) {
      const a = c.plate ? (k - 1) * 0.35 + (dir > 0 ? 0 : Math.PI) : (2 * Math.PI * (k + 0.5)) / n;
      const pts = traceLine(c.x + 0.14 * Math.cos(a), c.y + 0.14 * Math.sin(a), dir);
      plane.poly(pts, { color: 'rgba(208,64,43,0.75)', width: 1.6, clip: true });
      // 向きの矢じり
      const m = Math.min(pts.length - 2, 25);
      if (m > 2) {
        const [x1, y1] = pts[m], [x2, y2] = pts[m + 1];
        const fx = dir > 0 ? x2 - x1 : x1 - x2, fy = dir > 0 ? y2 - y1 : y1 - y2;
        const L = Math.hypot(fx, fy) || 1;
        plane.vector(x1 - (fx / L) * 0.1, y1 - (fy / L) * 0.1, x1 + (fx / L) * 0.05, y1 + (fy / L) * 0.05, { color: COLORS.red, width: 1.6, head: 8 });
      }
    }
  }
}

function drawEqui() {
  const { ctx } = plane;
  const NX = 150, NY = 105, x0 = plane.r.xmin, x1 = plane.r.xmax, y0 = plane.r.ymin, y1 = plane.r.ymax;
  const V = [];
  for (let j = 0; j <= NY; j++) { V.push([]); for (let i = 0; i <= NX; i++) V[j].push(field(x0 + ((x1 - x0) * i) / NX, y0 + ((y1 - y0) * j) / NY).v); }
  const levels = [-3, -2, -1.4, -1, -0.7, -0.5, -0.35, -0.2, 0, 0.2, 0.35, 0.5, 0.7, 1, 1.4, 2, 3].filter((l) => l !== 0 || state.charges.some((c) => c.q < 0));
  ctx.save();
  plane.clipPlot();
  ctx.strokeStyle = 'rgba(31,122,209,0.7)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  const px = (i) => plane.X(x0 + ((x1 - x0) * i) / NX), py = (j) => plane.Y(y0 + ((y1 - y0) * j) / NY);
  for (const L of levels) {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
      if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 20) continue;
      const pts = [];
      const cut = (va, vb, xa, ya, xb, yb) => { if ((va - L) * (vb - L) < 0) { const t = (L - va) / (vb - va); pts.push([xa + (xb - xa) * t, ya + (yb - ya) * t]); } };
      cut(a, b, px(i), py(j), px(i + 1), py(j));
      cut(b, c, px(i + 1), py(j), px(i + 1), py(j + 1));
      cut(c, d, px(i + 1), py(j + 1), px(i), py(j + 1));
      cut(d, a, px(i), py(j + 1), px(i), py(j));
      for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function draw() {
  plane.begin();
  if (state.equi) drawEqui();
  if (state.lines) drawLines();
  if (state.grid) {
    for (let x = -5.5; x <= 5.5; x += 1) for (let y = -3.5; y <= 3.5; y += 1) {
      const f = field(x, y), n = Math.hypot(f.ex, f.ey);
      if (n < 1e-6) continue;
      const L = Math.min(0.45, 0.12 + n * 0.5);
      plane.vector(x, y, x + (f.ex / n) * L, y + (f.ey / n) * L, { color: 'rgba(91,102,114,0.7)', width: 1.5, head: 7 });
    }
  }
  sketch.draw();
  for (const c of state.charges) {
    const r = c.plate ? 7 : 13;
    plane.circle(c.x, c.y, r, { px: true, fill: c.q > 0 ? COLORS.red : COLORS.main, color: COLORS.ink, width: 1.5 });
    plane.text(c.plate ? (c.q > 0 ? '＋' : '−') : `${c.q > 0 ? '＋' : '−'}${Math.abs(c.q) === 1 ? '' : Math.abs(c.q)}`, c.x, c.y, { align: 'center', size: c.plate ? 10 : 14, bold: true, color: '#fff', bg: false });
  }
  // 試験電荷と力
  const P = state.P, f = field(P.x, P.y), n = Math.hypot(f.ex, f.ey);
  if (lesson.answer === 'show' && n > 1e-6) {
    const L = Math.min(2.2, 0.3 + n * 1.5);
    plane.vector(P.x, P.y, P.x + (f.ex / n) * L, P.y + (f.ey / n) * L, { color: COLORS.second, width: 3.5 });
  }
  plane.circle(P.x, P.y, 8, { px: true, fill: '#fff', color: COLORS.second, width: 2.5 });
  plane.text('P', P.x, P.y, { dx: 10, dy: -12, size: 14, bold: true, color: COLORS.second });
}
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#presetSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === s.preset); b.disabled = !!lesson.presetLock && b.dataset.p !== s.preset; });
  $('linesChk').checked = s.lines; $('equiChk').checked = s.equi; $('gridChk').checked = s.grid;
  const f = field(s.P.x, s.P.y);
  $('readout').innerHTML = `P(${fmt(s.P.x, 1)}, ${fmt(s.P.y, 1)})<br>電場の強さ E ＝ <b></b><br>電位 V ＝ <b></b><br>試験電荷（＋1）が受ける力の向き：緑の矢印`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], fmt(Math.hypot(f.ex, f.ey), 3), hidden);
  hideable(bs[1], fmt(f.v, 3), hidden);
  redraw();
}

// ---------- 操作 ----------
const handles = [
  { get: () => state.P, set: (x, y) => { state.P = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }; } },
  ...Array.from({ length: 4 }, (_, i) => ({
    get: () => state.charges[i] || { x: 1e9, y: 1e9 },
    set: (x, y) => { const c = state.charges[i]; if (c && !c.plate) { c.x = Math.round(x * 10) / 10; c.y = Math.round(y * 10) / 10; } },
    enabled: () => !!state.charges[i] && !state.charges[i].plate && !lesson.lock && !sketch.enabled,
  })),
];
draggable(plane, handles, update);
document.querySelectorAll('#presetSeg button').forEach((b) => b.addEventListener('click', () => { state.preset = b.dataset.p; state.charges = PRESETS[b.dataset.p](); update(); }));
for (const [id, k] of [['linesChk', 'lines'], ['equiChk', 'equi'], ['gridChk', 'grid']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('electric-field', (v, { entered }) => {
  if (entered) {
    if (v.preset && PRESETS[v.preset]) { state.preset = v.preset; state.charges = PRESETS[v.preset](); }
    state.lines = v.lines !== false;
    state.equi = !!v.equi;
    state.grid = !!v.grid;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.presetLock = !!v.presetLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

'use strict';

/*
 * 微分方程式（数Ⅲ 発展）
 * 方向場（各点の傾き f(t, y)）と、はじめの値 (0, y₀) からの解曲線（式で計算）。答えを隠すと解曲線と式を隠し、手がきで予想できる。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const M = {
  exp: { s: 'dy/dt ＝ ky', f: (t, y, k) => k * y, sol: (t, y0, k) => y0 * Math.exp(k * t), ss: (y0, k) => `y ＝ ${fmt(y0, 2)}e^(${fmt(k, 2)}t)`, view: [0, 6, -1, 10], y0: 1, k: 0.4, c: null },
  cool: { s: 'dy/dt ＝ −k(y − T)', f: (t, y, k, c) => -k * (y - c), sol: (t, y0, k, c) => c + (y0 - c) * Math.exp(-k * t), ss: (y0, k, c) => `y ＝ ${fmt(c, 1)} ＋ ${fmt(y0 - c, 2)}e^(−${fmt(k, 2)}t)`, view: [0, 10, 0, 100], y0: 90, k: 0.3, c: 20, cn: 'T', cr: [0, 50, 1] },
  logi: { s: 'dy/dt ＝ ky(1 − y/K)', f: (t, y, k, c) => k * y * (1 - y / c), sol: (t, y0, k, c) => c / (1 + ((c - y0) / y0) * Math.exp(-k * t)), ss: (y0, k, c) => `y ＝ ${fmt(c, 1)} ÷ {1 ＋ ${fmt((c - y0) / y0, 3)}e^(−${fmt(k, 2)}t)}`, view: [0, 12, -0.5, 12], y0: 0.5, k: 0.8, c: 8, cn: 'K', cr: [1, 11, 0.1] },
};
const state = { m: 'exp', y0: 1, k: 0.4, c: 8, kept: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 6, ymin: -1, ymax: 10 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(plane, [{ get: () => ({ x: 0, y: state.y0 }), set: (x, y) => { if (lesson.lock) return; const [, , y0, y1] = M[state.m].view; state.y0 = Math.round(Math.max(y0, Math.min(y1, y)) * 10) / 10; update(); } }], () => {});
function curve(y0, k, c) { const K = M[state.m], pts = []; const [t0, t1] = K.view; for (let i = 0; i <= 300; i++) { const t = t0 + ((t1 - t0) * i) / 300, y = K.sol(t, y0, k, c); if (Number.isFinite(y) && Math.abs(y) < 1e4) pts.push([t, y]); } return pts; }
function draw() {
  const K = M[state.m], hidden = lesson.answer !== 'show', [t0, t1, y0, y1] = K.view;
  plane.setView({ xmin: t0, xmax: t1, ymin: y0, ymax: y1 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0 });
  const nx = 22, ny = 15, sx = (t1 - t0) / nx, sy = (y1 - y0) / ny, ax = plane.w / (t1 - t0), ay = plane.h / (y1 - y0);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const t = t0 + i * sx, y = y0 + j * sy, m = K.f(t, y, state.k, state.c), dx = 1 / Math.hypot(1, (m * ay) / ax), L = sx * 0.35;
    plane.segment(t - L * dx, y - L * dx * m, t + L * dx, y + L * dx * m, { color: 'rgba(91,102,114,0.5)', width: 1.2 });
  }
  state.kept.forEach((p) => plane.poly(p, { color: 'rgba(31,122,209,0.4)', width: 2 }));
  sketch.draw();
  if (!hidden) plane.poly(curve(state.y0, state.k, state.c), { color: COLORS.main, width: 3 });
  if (state.m !== 'exp' && !hidden) plane.func(() => state.c, { color: COLORS.red, width: 1.5, dash: [6, 4] });
  plane.point(0, state.y0, { r: 7, color: COLORS.warm, label: `y₀ ＝ ${fmt(state.y0, 1)}` });
}
const redraw = redrawer(draw);
function update() {
  const K = M[state.m], hidden = lesson.answer !== 'show';
  document.querySelectorAll('#mdlSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.m); b.disabled = lesson.lock && b.dataset.m !== state.m; });
  $('kR').value = state.k; $('kV').textContent = fmt(state.k, 2); $('kR').disabled = lesson.lock;
  $('cRow').hidden = !K.cn;
  if (K.cn) { $('cName').textContent = K.cn; const r = $('cR'); [r.min, r.max, r.step] = K.cr; r.value = state.c; r.disabled = lesson.lock; $('cV').textContent = fmt(state.c, 1); }
  const at = (t) => fmt(K.sol(t, state.y0, state.k, state.c), 3);
  $('calc').innerHTML = `${K.s}（k ＝ ${fmt(state.k, 2)}${K.cn ? `、${K.cn} ＝ ${fmt(state.c, 1)}` : ''}）<br>はじめ（t ＝ 0）の傾き ＝ ${fmt(K.f(0, state.y0, state.k, state.c), 3)}<br>解：<b></b><br>t ＝ 2 で <span></span>、t ＝ 5 で <i></i>`;
  hideable($('calc').querySelector('b'), K.ss(state.y0, state.k, state.c), hidden);
  hideable($('calc').querySelector('span'), at(2), hidden);
  hideable($('calc').querySelector('i'), at(5), hidden);
  redraw();
}
function setModel(m) { state.m = m; const K = M[m]; state.y0 = K.y0; state.k = K.k; if (K.c !== null) state.c = K.c; state.kept = []; }
document.querySelectorAll('#mdlSeg button').forEach((b) => b.addEventListener('click', () => { setModel(b.dataset.m); sketch.clear(); update(); }));
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('cR').addEventListener('input', (e) => { state.c = Number(e.target.value); update(); });
$('keepBtn').addEventListener('click', () => { state.kept.push(curve(state.y0, state.k, state.c)); update(); });
$('clearBtn').addEventListener('click', () => { state.kept = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('differential-eq', (v, { entered }) => {
  if (entered) { if (M[v.model]) setModel(v.model); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

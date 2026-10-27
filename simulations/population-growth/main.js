'use strict';

/*
 * 個体群の成長（生物 (5) 個体群）
 * ロジスティック方程式の解 N(t) ＝ K / (1 ＋ (K/N₀ − 1)e^{−rt})。指数関数的成長 N₀e^{rt}。
 * ゾウリムシのデータ（めやす）：r 0.8・K 400・N₀ 5 の曲線に少しばらつきをつけた点。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { r: 0.8, K: 400, N0: 5, t: 10, data: true };
const lesson = { answer: 'show', lock: false };
const N = (t) => state.K / (1 + (state.K / state.N0 - 1) * Math.exp(-state.r * t));
const DATA = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24].map((t, i) => [t, (400 / (1 + 79 * Math.exp(-0.8 * t))) * (1 + 0.08 * Math.sin(i * 2.7))]);
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 25, ymin: 0, ymax: 1100, pad: { l: 40, r: 10, t: 10, b: 24 } });
const dens = new Plane($('dens'), { equal: false, xmin: 0, xmax: 1000, ymin: 0, ymax: 2.1, pad: { l: 36, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.setView({ xmin: 0, xmax: 25, ymin: 0, ymax: Math.max(state.K, state.N0) * 1.3 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}日`, yFormat: (v) => `${v}` });
  plane.segment(0, state.K, 25, state.K, { color: 'rgba(208,64,43,0.6)', dash: [6, 4], width: 1.5 }); plane.text('K', 24.5, state.K, { size: 12, bold: true, color: COLORS.red, dy: -8, align: 'right' });
  sketch.draw();
  plane.func((t) => state.N0 * Math.exp(state.r * t), { color: '#9aa5b1', width: 2 });
  if (!hidden) plane.func(N, { color: COLORS.main, width: 2.5 });
  if (state.data) DATA.forEach(([t, n]) => plane.point(t, n, { r: 4, color: '#2f9a4a', hollow: true }));
  plane.point(state.t, hidden ? 0 : N(state.t), { r: 6, color: COLORS.warm });
  dens.setView({ xmin: 0, xmax: state.K * 1.2, ymin: Math.min(0, -state.r * 0.25), ymax: state.r * 1.2 }); dens.begin(); dens.grid(); dens.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 1) });
  if (!hidden) { dens.func((n) => state.r * (1 - n / state.K), { color: COLORS.main, width: 2.5 }); dens.point(N(state.t), state.r * (1 - N(state.t) / state.K), { r: 6, color: COLORS.warm }); }
  dens.segment(0, state.r, state.K * 1.2, state.r, { color: '#9aa5b1', width: 1.5, dash: [5, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = N(state.t);
  for (const [id, k, d, u] of [['rR', 'r', 2, ''], ['kR', 'K', 0, ''], ['nR', 'N0', 0, ''], ['tR', 't', 1, '日']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)}${u}`; }
  $('dataChk').checked = state.data;
  $('calc').innerHTML = `${fmt(state.t, 1)} 日目の個体数：<b></b><br>このときのふえる速さ：<span></span><br>限りなくふえるとしたら：${fmt(state.N0 * Math.exp(state.r * state.t), 0)}`;
  hideable($('calc').querySelector('b'), fmt(n, 0), hidden);
  hideable($('calc').querySelector('span'), `1 日に約 ${fmt(state.r * n * (1 - n / state.K), 1)}（いちばん速いのは個体数 ${fmt(state.K / 2, 0)} のとき）`, hidden);
  redraw();
}
for (const [id, k] of [['rR', 'r'], ['kR', 'K'], ['nR', 'N0'], ['tR', 't']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('dataChk').addEventListener('change', (e) => { state.data = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('population-growth', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['r', 'r'], ['K', 'K'], ['N0', 'N0']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.data !== undefined) state.data = !!v.data; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

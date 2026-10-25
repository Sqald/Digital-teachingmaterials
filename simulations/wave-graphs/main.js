'use strict';

/*
 * 波の y-x グラフと y-t グラフ（物理基礎 (3) 波）
 * y(x, t) ＝ A sin{2π(t/T − d·x/λ)}（d ＝ ±1 は進む向き。原点は t ＝ 0 で y ＝ 0、上向きに動き始める）。媒質の速度 ∂y/∂t を矢印で。
 * 答えを隠すと y-t グラフの曲線と媒質の向きを隠す（動かしたあとは今までの点だけかく）。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { t: 0, x0: 2, A: 0.8, lam: 4, T: 4, d: 1, playing: false, trace: [] };
const lesson = { answer: 'show', lock: false };
const px = new Plane($('gx'), { equal: false, xmin: 0, xmax: 8, ymin: -1.2, ymax: 1.2, pad: { l: 30, r: 10, t: 6, b: 20 } });
const pt = new Plane($('gt'), { equal: false, xmin: 0, xmax: 8, ymin: -1.2, ymax: 1.2, pad: { l: 30, r: 10, t: 6, b: 20 } });
const sketch = new Sketch(pt, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(px, [{ get: () => ({ x: state.x0, y: Y(state.x0, state.t) }), set: (x) => { state.x0 = Math.round(Math.max(0, Math.min(8, x)) * 20) / 20; state.trace = []; update(); } }], () => {});
const Y = (x, t) => state.A * Math.sin(2 * Math.PI * (t / state.T - (state.d * x) / state.lam));
const V = (x, t) => ((2 * Math.PI * state.A) / state.T) * Math.cos(2 * Math.PI * (t / state.T - (state.d * x) / state.lam));
function draw() {
  const hidden = lesson.answer !== 'show', t = state.t;
  px.begin(); px.grid(); px.axes({ xFormat: (v) => `${v}` });
  px.func((x) => Y(x, t), { color: COLORS.main, width: 3 });
  if (!hidden) for (let x = 0.5; x < 8; x += 1) { const v = V(x, t) * 0.25, y = Y(x, t); if (Math.abs(v) > 0.04) px.vector(x, y, x, y + v, { color: COLORS.red, width: 2 }); }
  px.segment(state.x0, -1.2, state.x0, 1.2, { color: 'rgba(226,112,58,0.4)', width: 1.5, dash: [4, 4] });
  px.point(state.x0, Y(state.x0, t), { r: 7, color: COLORS.warm });
  px.text(state.d > 0 ? '波の進む向き →' : '← 波の進む向き', state.d > 0 ? 7.9 : 0.1, 1.1, { align: state.d > 0 ? 'right' : 'left', size: 12, bold: true, color: COLORS.soft, bg: false });
  pt.begin(); pt.grid(); pt.axes({ xFormat: (v) => `${v}` });
  sketch.draw();
  if (!hidden) pt.func((s) => Y(state.x0, s), { color: COLORS.warm, width: 3 });
  else if (state.trace.length > 1) pt.poly(state.trace, { color: COLORS.warm, width: 3 });
  pt.segment(t, -1.2, t, 1.2, { color: 'rgba(91,102,114,0.4)', width: 1.5, dash: [4, 4] });
  pt.point(t, Y(state.x0, t), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', y = Y(state.x0, state.t), v = V(state.x0, state.t);
  $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 2)} s`;
  $('xR').value = state.x0; $('xV').textContent = `${fmt(state.x0, 2)} m`;
  for (const [id, k, u] of [['aR', 'A', ' m'], ['lR', 'lam', ' m'], ['pR', 'T', ' s']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 2) + u; $(id).disabled = lesson.lock; }
  document.querySelectorAll('#dirSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.d) === state.d); b.disabled = lesson.lock && Number(b.dataset.d) !== state.d; });
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('calc').innerHTML = `波の速さ v ＝ λ ÷ T ＝ ${fmt(state.lam, 2)} ÷ ${fmt(state.T, 2)} ＝ ${fmt(state.lam / state.T, 3)} m/s<br>振動数 f ＝ 1/T ＝ ${fmt(1 / state.T, 3)} Hz<br>x₀ ＝ ${fmt(state.x0, 2)} m の点：変位 y ＝ ${fmt(y, 3)} m<br>動く向き：<b></b>`;
  hideable($('calc').querySelector('b'), Math.abs(v) < 0.02 ? '止まっている（山か谷の位置）' : v > 0 ? '上向き ↑' : '下向き ↓', hidden);
  redraw();
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.playing) { state.t += dt; if (state.t > 8) { state.t = 0; state.trace = []; } state.trace.push([state.t, Y(state.x0, state.t)]); update(); }
  requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
document.querySelectorAll('#dirSeg button').forEach((b) => b.addEventListener('click', () => { state.d = Number(b.dataset.d); state.trace = []; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('xR').addEventListener('input', (e) => { state.x0 = Number(e.target.value); state.trace = []; update(); });
for (const [id, k] of [['aR', 'A'], ['lR', 'lam'], ['pR', 'T']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.trace = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('wave-graphs', (v, { entered }) => {
  if (entered) { if (v.dir === 'right') state.d = 1; if (v.dir === 'left') state.d = -1; const x = Number(v.x0); if (v.x0 !== null && v.x0 !== '' && v.x0 !== undefined && Number.isFinite(x)) state.x0 = x; state.t = 0; state.playing = false; state.trace = []; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

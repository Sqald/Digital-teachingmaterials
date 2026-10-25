'use strict';

/*
 * 平面上の点の速度・加速度（数Ⅲ (3) 微分法の応用）
 * 媒介変数表示 (x(t), y(t)) の速度・加速度ベクトルを、導関数の式から計算してかく（ベクトルは見やすいよう縮めてかく）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C = {
  circle: { s: '(2 cos t, 2 sin t)', p: (t) => [2 * Math.cos(t), 2 * Math.sin(t)], v: (t) => [-2 * Math.sin(t), 2 * Math.cos(t)], a: (t) => [-2 * Math.cos(t), -2 * Math.sin(t)], T: 2 * Math.PI, view: [-4.5, 4.5, -3, 3] },
  ellipse: { s: '(3 cos t, 1.5 sin t)', p: (t) => [3 * Math.cos(t), 1.5 * Math.sin(t)], v: (t) => [-3 * Math.sin(t), 1.5 * Math.cos(t)], a: (t) => [-3 * Math.cos(t), -1.5 * Math.sin(t)], T: 2 * Math.PI, view: [-4.5, 4.5, -3, 3] },
  cycloid: { s: '(t − sin t, 1 − cos t)', p: (t) => [t - Math.sin(t), 1 - Math.cos(t)], v: (t) => [1 - Math.cos(t), Math.sin(t)], a: (t) => [Math.sin(t), Math.cos(t)], T: 2 * Math.PI, view: [-0.5, 6.8, -0.8, 3.4] },
  throw: { s: '(2t, 4t − t²)', p: (t) => [2 * t, 4 * t - t * t], v: () => [2, 0], a: () => [0, -2], T: 4, view: [-0.5, 9, -1, 5] },
  liss: { s: '(2 sin 2t, 2 sin 3t)', p: (t) => [2 * Math.sin(2 * t), 2 * Math.sin(3 * t)], v: (t) => [4 * Math.cos(2 * t), 6 * Math.cos(3 * t)], a: (t) => [-8 * Math.sin(2 * t), -18 * Math.sin(3 * t)], T: 2 * Math.PI, view: [-4.5, 4.5, -3, 3] },
};
C.throw.v = (t) => [2, 4 - 2 * t];
const state = { c: 'circle', t: 0.8, sv: true, sa: true, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -4.5, xmax: 4.5, ymin: -3, ymax: 3 });
function draw() {
  const K = C[state.c], hidden = lesson.answer !== 'show', [x, y] = K.p(state.t), v = K.v(state.t), a = K.a(state.t);
  const [x0, x1, y0, y1] = K.view; plane.setView({ xmin: x0, xmax: x1, ymin: y0, ymax: y1 });
  plane.begin(); plane.grid(); plane.axes();
  const pts = []; for (let t = 0; t <= K.T + 1e-9; t += K.T / 400) pts.push(K.p(t)); plane.poly(pts, { color: 'rgba(31,122,209,0.4)', width: 2 });
  const sc = state.c === 'liss' ? 0.15 : 0.5;
  if (!hidden) {
    if (state.sv) plane.vector(x, y, x + v[0] * sc, y + v[1] * sc, { color: COLORS.second, width: 3 });
    if (state.sa) plane.vector(x, y, x + a[0] * sc, y + a[1] * sc, { color: COLORS.red, width: 3 });
  }
  plane.point(x, y, { r: 7, color: COLORS.main, label: 'P' });
}
const redraw = redrawer(draw);
function update() {
  const K = C[state.c], hidden = lesson.answer !== 'show', t = state.t, [x, y] = K.p(t), v = K.v(t), a = K.a(t);
  document.querySelectorAll('#crvSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.c); b.disabled = lesson.lock && b.dataset.c !== state.c; });
  $('tR').max = K.T; $('tR').value = t; $('tV').textContent = fmt(t, 2);
  $('vChk').checked = state.sv; $('aChk').checked = state.sa;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('calc').innerHTML = `P ＝ ${K.s} ＝ (${fmt(x, 3)}, ${fmt(y, 3)})<br>速度 v ＝ <b></b><br>速さ |v| ＝ <span></span><br>加速度 a ＝ <i></i>`;
  hideable($('calc').querySelector('b'), `(${fmt(v[0], 3)}, ${fmt(v[1], 3)})`, hidden);
  hideable($('calc').querySelector('span'), fmt(Math.hypot(...v), 4), hidden);
  hideable($('calc').querySelector('i'), `(${fmt(a[0], 3)}, ${fmt(a[1], 3)})、|a| ＝ ${fmt(Math.hypot(...a), 4)}`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const K = C[state.c]; state.t += dt * 0.8; if (state.t > K.T) state.t -= K.T; update(); } requestAnimationFrame(loop); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
document.querySelectorAll('#crvSeg button').forEach((b) => b.addEventListener('click', () => { state.c = b.dataset.c; state.t = Math.min(state.t, C[state.c].T); update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('vChk').addEventListener('change', (e) => { state.sv = e.target.checked; update(); });
$('aChk').addEventListener('change', (e) => { state.sa = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('velocity-plane', (v, { entered }) => {
  if (entered && C[v.curve]) { state.c = v.curve; state.t = Math.min(state.t, C[state.c].T); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 曲線の長さ（数Ⅲ (4) 積分法の応用）
 * 媒介変数 t を n 等分した折れ線の長さと、定積分の値（正確な値）をくらべる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C = {
  circle: { s: '(cos t, sin t)、0 ≦ t ≦ π/2', p: (t) => [Math.cos(t), Math.sin(t)], T: [0, Math.PI / 2], L: Math.PI / 2, ls: 'π/2 ＝ 1.570796…', integ: '∫₀^(π/2) √(sin²t ＋ cos²t) dt ＝ π/2', view: [-0.2, 1.4, -0.15, 1.15] },
  pow32: { s: 'y ＝ (2/3)x^(3/2)、0 ≦ x ≦ 3', p: (t) => [t, (2 / 3) * t ** 1.5], T: [0, 3], L: 14 / 3, ls: '14/3 ＝ 4.666…', integ: '∫₀³ √(1 ＋ x) dx ＝ [(2/3)(1 ＋ x)^(3/2)]₀³ ＝ 14/3', view: [-0.3, 3.6, -0.3, 3.8] },
  para: { s: 'y ＝ x²/2、0 ≦ x ≦ 2', p: (t) => [t, (t * t) / 2], T: [0, 2], L: Math.sqrt(5) + Math.asinh(2) / 2, ls: '√5 ＋ (1/2) log(2 ＋ √5) ＝ 2.957886…', integ: '∫₀² √(1 ＋ x²) dx', view: [-0.3, 2.8, -0.3, 2.3] },
  cycloid: { s: '(t − sin t, 1 − cos t)、0 ≦ t ≦ 2π', p: (t) => [t - Math.sin(t), 1 - Math.cos(t)], T: [0, 2 * Math.PI], L: 8, ls: '8', integ: '∫₀^(2π) √(2 − 2cos t) dt ＝ ∫₀^(2π) 2 sin(t/2) dt ＝ 8', view: [-0.3, 6.6, -0.3, 2.6] },
};
const state = { c: 'circle', n: 4 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -0.2, xmax: 1.4, ymin: -0.15, ymax: 1.15 });
function poly() { const K = C[state.c], [a, b] = K.T, pts = []; for (let i = 0; i <= state.n; i++) pts.push(K.p(a + ((b - a) * i) / state.n)); return pts; }
const lenOf = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function draw() {
  const K = C[state.c], [x0, x1, y0, y1] = K.view;
  plane.setView({ xmin: x0, xmax: x1, ymin: y0, ymax: y1 });
  plane.begin(); plane.grid(); plane.axes();
  const cur = []; for (let i = 0; i <= 300; i++) cur.push(K.p(K.T[0] + ((K.T[1] - K.T[0]) * i) / 300));
  plane.poly(cur, { color: COLORS.main, width: 3 });
  const pts = poly(); plane.poly(pts, { color: COLORS.red, width: 2 }); pts.forEach((p) => plane.point(p[0], p[1], { r: state.n > 24 ? 2 : 4, color: COLORS.red }));
}
const redraw = redrawer(draw);
function update() {
  const K = C[state.c], hidden = lesson.answer !== 'show', L = lenOf(poly());
  document.querySelectorAll('#crvSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.c); b.disabled = lesson.lock && b.dataset.c !== state.c; });
  $('nR').value = state.n; $('nV').textContent = state.n;
  $('calc').innerHTML = `${K.s}<br>折れ線（${state.n} 本）の長さ ＝ ${fmt(L, 6)}<br>曲線の長さ：<b></b><br>差 ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${K.integ}<br>＝ ${K.ls}`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(K.L - L, 6)}（${fmt(((K.L - L) / K.L) * 100, 3)}％ 短い）`, hidden);
  redraw();
}
document.querySelectorAll('#crvSeg button').forEach((b) => b.addEventListener('click', () => { state.c = b.dataset.c; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('arc-length', (v, { entered }) => {
  if (entered) { if (C[v.curve]) state.c = v.curve; const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n)) state.n = Math.max(1, Math.min(64, Math.round(n))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

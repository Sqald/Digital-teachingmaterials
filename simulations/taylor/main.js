'use strict';

/*
 * 関数の近似（数Ⅲ 発展：マクローリン展開）
 * 係数 cₖ を並べた多項式 Σcₖxᵏ（k ≦ 次数）と、もとの関数をくらべる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
const FN = {
  sin: { s: 'sin x', f: Math.sin, c: (k) => (k % 2 ? (((k - 1) / 2) % 2 ? -1 : 1) / fact(k) : 0), y: [-3, 3], x: [-8, 8] },
  cos: { s: 'cos x', f: Math.cos, c: (k) => (k % 2 ? 0 : ((k / 2) % 2 ? -1 : 1) / fact(k)), y: [-3, 3], x: [-8, 8] },
  exp: { s: 'eˣ', f: Math.exp, c: (k) => 1 / fact(k), y: [-2, 12], x: [-5, 3] },
  log: { s: 'log(1 ＋ x)', f: (x) => (x > -1 ? Math.log1p(x) : NaN), c: (k) => (k === 0 ? 0 : (k % 2 ? 1 : -1) / k), y: [-4, 3], x: [-1.5, 2.5], conv: '−1 ＜ x ≦ 1' },
  geo: { s: '1/(1 − x)', f: (x) => 1 / (1 - x), c: () => 1, y: [-3, 8], x: [-2, 1.8], conv: '−1 ＜ x ＜ 1' },
};
const state = { f: 'sin', n: 3, x: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -8, xmax: 8, ymin: -3, ymax: 3 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const P = (x, n) => { const F = FN[state.f]; let s = 0; for (let k = 0; k <= n; k++) s += F.c(k) * x ** k; return s; };
function termStr(n) {
  const F = FN[state.f], out = [];
  for (let k = 0; k <= n; k++) { const c = F.c(k); if (!c) continue; const sgn = c < 0 ? '−' : '＋', a = Math.abs(c); let coef; if (state.f === 'sin' || state.f === 'cos' || state.f === 'exp') coef = k <= 1 ? '' : `/${k}!`; else coef = a === 1 ? '' : `/${Math.round(1 / a)}`; const xp = k === 0 ? '1' : k === 1 ? 'x' : `x${String(k).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`; out.push(`${sgn} ${xp}${coef}`); }
  return (out.join(' ').replace(/^＋ /, '') || '0');
}
function draw() {
  const F = FN[state.f], hidden = lesson.answer !== 'show';
  plane.setView({ xmin: F.x[0], xmax: F.x[1], ymin: F.y[0], ymax: F.y[1] });
  plane.begin(); plane.grid(); plane.axes();
  if (F.conv) plane.rect(-1, F.y[0], Math.min(1, F.x[1]), F.y[1], { fill: 'rgba(35,136,91,0.07)' });
  for (let k = 0; k < state.n; k++) plane.func((x) => P(x, k), { color: 'rgba(208,64,43,0.12)', width: 1.5 });
  plane.func(F.f, { color: COLORS.main, width: 3.5 });
  sketch.draw();
  if (!hidden) plane.func((x) => P(x, state.n), { color: COLORS.red, width: 2.5 });
  const y = F.f(state.x); if (Number.isFinite(y)) plane.point(state.x, y, { r: 5, color: COLORS.main });
  if (!hidden) plane.point(state.x, P(state.x, state.n), { r: 5, color: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', y = F.f(state.x), p = P(state.x, state.n);
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  $('nR').value = state.n; $('nV').textContent = state.n; $('nR').disabled = lesson.lock;
  const r = $('xR'); r.min = F.x[0]; r.max = F.x[1]; r.value = state.x; $('xV').textContent = fmt(state.x, 2);
  $('calc').innerHTML = `${F.s} ≒ <b></b><br>x ＝ ${fmt(state.x, 2)}：本当の値 ${Number.isFinite(y) ? fmt(y, 6) : 'なし'}<br>多項式の値 <span></span><br>差 <i></i>${F.conv ? `<br><small>近づく範囲：${F.conv}（緑の帯）</small>` : ''}`;
  hideable($('calc').querySelector('b'), termStr(state.n), hidden);
  hideable($('calc').querySelector('span'), fmt(p, 6), hidden);
  hideable($('calc').querySelector('i'), Number.isFinite(y) ? fmt(y - p, 6) : '－', hidden);
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.f = b.dataset.f; state.x = Math.max(FN[state.f].x[0], Math.min(FN[state.f].x[1], state.x)); sketch.clear(); update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('taylor', (v, { entered }) => {
  if (entered) { if (FN[v.fn]) state.f = v.fn; const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n)) state.n = Math.max(0, Math.min(15, Math.round(n))); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

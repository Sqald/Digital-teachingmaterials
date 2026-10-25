'use strict';

/*
 * ニュートン法（数Ⅲ (3) 微分法の応用）
 * xₙ₊₁ ＝ xₙ − f(xₙ)/f′(xₙ)。接線と x 軸の交点をかいていく。収束しない例（x³ − 2x ＋ 2、x₀ ＝ 0 で 0 と 1 を行き来）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  sqrt2: { s: 'x² − 2', f: (x) => x * x - 2, d: (x) => 2 * x, x: [-3, 3], y: [-3, 7], x0: 3, root: 'x ＝ √2 ＝ 1.41421356…' },
  cubic: { s: 'x³ − 2x − 5', f: (x) => x ** 3 - 2 * x - 5, d: (x) => 3 * x * x - 2, x: [-1, 3.5], y: [-10, 25], x0: 3, root: 'x ＝ 2.0945514…（ニュートンが使った例）' },
  cos: { s: 'cos x − x', f: (x) => Math.cos(x) - x, d: (x) => -Math.sin(x) - 1, x: [-1.5, 3], y: [-3.5, 2], x0: 2.5, root: 'x ＝ 0.7390851…' },
  cycle: { s: 'x³ − 2x ＋ 2', f: (x) => x ** 3 - 2 * x + 2, d: (x) => 3 * x * x - 2, x: [-2.5, 2], y: [-6, 6], x0: 0, root: 'x ＝ −1.7692923…（x₀ ＝ 0 だと近づかない）' },
};
const state = { f: 'sqrt2', x0: 3, n: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -3, xmax: 3, ymin: -3, ymax: 7 });
draggable(plane, [{ get: () => ({ x: state.x0, y: 0 }), set: (x) => { if (lesson.lock) return; const F = FN[state.f]; state.x0 = Math.round(Math.max(F.x[0], Math.min(F.x[1], x)) * 100) / 100; state.n = 0; update(); } }], () => {});
function seq() { const F = FN[state.f], xs = [state.x0]; for (let i = 0; i < 12; i++) { const x = xs[xs.length - 1], d = F.d(x); if (Math.abs(d) < 1e-12 || !Number.isFinite(x)) break; xs.push(x - F.f(x) / d); } return xs; }
function draw() {
  const F = FN[state.f], xs = seq(), hidden = lesson.answer !== 'show';
  plane.setView({ xmin: F.x[0], xmax: F.x[1], ymin: F.y[0], ymax: F.y[1] });
  plane.begin(); plane.grid(); plane.axes();
  plane.func(F.f, { color: COLORS.main, width: 3 });
  for (let i = 0; i < Math.min(state.n, xs.length - 1); i++) {
    const x = xs[i], y = F.f(x), nx = xs[i + 1];
    plane.segment(x, 0, x, y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
    plane.segment(x, y, nx, 0, { color: COLORS.red, width: 2 });
    plane.point(x, y, { r: 4, color: COLORS.red });
    plane.point(nx, 0, { r: 5, color: COLORS.second, label: i < 4 ? `x${'₁₂₃₄₅'[i]}` : '' });
  }
  plane.point(state.x0, 0, { r: 7, color: COLORS.warm, label: 'x₀' });
  if (!hidden) { const xr = xs[xs.length - 1]; if (Number.isFinite(xr) && Math.abs(F.f(xr)) < 1e-6) plane.point(xr, 0, { r: 4, color: COLORS.ink, hollow: true }); }
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], xs = seq(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  const r = $('xR'); r.min = F.x[0]; r.max = F.x[1]; r.value = state.x0; r.disabled = lesson.lock; $('xV').textContent = fmt(state.x0, 2);
  $('stepBtn').disabled = state.n >= xs.length - 1;
  const lines = xs.slice(0, state.n + 1).map((x, i) => `x${i === 0 ? '₀' : i < 10 ? '₁₂₃₄₅₆₇₈₉'[i - 1] : String(i)} ＝ ${Number.isFinite(x) ? x.toFixed(10) : '－'}`);
  const last = xs[state.n], d = F.d(xs[Math.max(0, state.n - 1)]);
  $('calc').innerHTML = `f(x) ＝ ${F.s}<br>${state.n > 0 ? `x${state.n < 10 ? '₁₂₃₄₅₆₇₈₉'[state.n - 1] : state.n} ＝ ${fmt(xs[state.n - 1], 6)} − (${fmt(F.f(xs[state.n - 1]), 6)}) ÷ (${fmt(d, 6)})<br>` : ''}${lines.join('<br>')}<br>f(xₙ) ＝ ${fmt(F.f(last), 10)}<br>本当の解：<b></b>`;
  hideable($('calc').querySelector('b'), F.root, hidden);
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.f = b.dataset.f; state.x0 = FN[state.f].x0; state.n = 0; update(); }));
$('stepBtn').addEventListener('click', () => { state.n++; update(); });
$('resetBtn').addEventListener('click', () => { state.n = 0; update(); });
$('xR').addEventListener('input', (e) => { state.x0 = Number(e.target.value); state.n = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('newton-method', (v, { entered }) => {
  if (entered) { if (FN[v.fn]) { state.f = v.fn; state.x0 = FN[state.f].x0; } const x = Number(v.x0); if (v.x0 !== null && v.x0 !== '' && v.x0 !== undefined && Number.isFinite(x)) state.x0 = x; state.n = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

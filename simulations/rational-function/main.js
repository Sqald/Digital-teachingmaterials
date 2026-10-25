'use strict';

/*
 * 分数関数のグラフ（数Ⅲ (1) 関数）
 * (ax ＋ b)/(cx ＋ d) ＝ a/c ＋ (b − ad/c)/(cx ＋ d) ＝ q ＋ k/(x − p)（p ＝ −d/c、q ＝ a/c、k ＝ (bc − ad)/c²）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'std', k: 2, p: 1, q: -1, a: 2, b: 1, c: 1, d: -1, base: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -7, ymax: 7 });
function params() {
  if (state.mode === 'std') return { k: state.k, p: state.p, q: state.q };
  const { a, b, c, d } = state;
  if (c === 0) return null;
  return { p: -d / c, q: a / c, k: (b * c - a * d) / (c * c) };
}
function draw() {
  const P = params(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (!P) { plane.text('c ＝ 0 のときは一次関数（分数関数でない）', 0, 6, { align: 'center', size: 14, bold: true, color: COLORS.red }); plane.func((x) => (state.a * x + state.b) / state.d, { color: COLORS.main, width: 3 }); return; }
  if (state.base && state.mode === 'std') plane.func((x) => P.k / x, { color: 'rgba(91,102,114,0.35)', width: 1.5 });
  if (!hidden) { plane.segment(P.p, -7, P.p, 7, { color: COLORS.red, width: 1.5, dash: [6, 4] }); plane.func(() => P.q, { color: COLORS.red, width: 1.5, dash: [6, 4] }); plane.point(P.p, P.q, { r: 4, color: COLORS.red, label: `(${fmt(P.p, 2)}, ${fmt(P.q, 2)})` }); }
  if (Math.abs(P.k) > 1e-12) plane.func((x) => P.k / (x - P.p) + P.q, { color: COLORS.main, width: 3 });
  else plane.func(() => P.q, { color: COLORS.main, width: 3 });
}
const redraw = redrawer(draw);
function update() {
  const P = params(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('stdCtl').hidden = state.mode !== 'std'; $('genCtl').hidden = state.mode !== 'gen';
  for (const k of ['k', 'p', 'q', 'a', 'b', 'c', 'd']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 1); $(`${k}R`).disabled = lesson.lock; }
  $('baseChk').checked = state.base;
  if (!P) { $('calc').textContent = 'c ＝ 0'; redraw(); return; }
  const head = state.mode === 'std' ? `y ＝ ${fmt(P.k, 2)}/(x ${P.p >= 0 ? '−' : '＋'} ${fmt(Math.abs(P.p), 2)}) ${P.q >= 0 ? '＋' : '−'} ${fmt(Math.abs(P.q), 2)}` : `y ＝ (${state.a}x ${state.b >= 0 ? '＋' : '−'} ${Math.abs(state.b)})/(${state.c}x ${state.d >= 0 ? '＋' : '−'} ${Math.abs(state.d)})<br>＝ ${fmt(P.q, 3)} ＋ ${fmt(P.k, 3)}/(x ${P.p >= 0 ? '−' : '＋'} ${fmt(Math.abs(P.p), 3)})`;
  $('calc').innerHTML = `${head}<br>漸近線：<b></b><br>定義域：x ≠ ${fmt(P.p, 3)}、値域：y ≠ ${fmt(P.q, 3)}${Math.abs(P.k) < 1e-12 ? '<br>k ＝ 0 なので直線になる（x ＝ p をのぞく）' : ''}`;
  hideable($('calc').querySelector('b'), `x ＝ ${fmt(P.p, 3)}、y ＝ ${fmt(P.q, 3)}`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['k', 'p', 'q', 'a', 'b', 'c', 'd']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('baseChk').addEventListener('change', (e) => { state.base = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rational-function', (v, { entered }) => {
  if (entered) { if (v.mode === 'std' || v.mode === 'gen') state.mode = v.mode; for (const k of ['k', 'p', 'q', 'a', 'b', 'c', 'd']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

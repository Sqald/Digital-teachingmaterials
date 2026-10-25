'use strict';

/*
 * 複素数と二次方程式の解（数Ⅱ (1) 複素数と方程式）
 * ax² ＋ bx ＋ c ＝ 0（a ≠ 0）。D ≧ 0：x ＝ (−b ± √D)/2a、D ＜ 0：x ＝ −b/2a ± (√(−D)/2|a|) i。
 * c を動かすと、2 つの解は実軸の上を近づき、重解になったあと、直線 Re ＝ −b/2a の上を上下に分かれる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 1, b: -2, c: 5, trail: true };
const lesson = { answer: 'show', lock: false };
const g1 = new Plane($('g1'), { xmin: -6, xmax: 6, ymin: -6, ymax: 6 });
const g2 = new Plane($('g2'), { xmin: -6, xmax: 6, ymin: -6, ymax: 6 });
function roots(a = state.a, b = state.b, c = state.c) {
  if (a === 0) return null;
  const D = b * b - 4 * a * c;
  if (D >= 0) return { D, r: [[(-b - Math.sqrt(D)) / (2 * a), 0], [(-b + Math.sqrt(D)) / (2 * a), 0]] };
  const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * Math.abs(a));
  return { D, r: [[re, im], [re, -im]] };
}
function draw() {
  const R = roots(), hidden = lesson.answer !== 'show', { a, b, c } = state;
  g1.begin(); g1.grid(); g1.axes();
  if (a !== 0) g1.func((x) => a * x * x + b * x + c, { color: COLORS.main, width: 3 });
  if (R && R.D >= 0 && !hidden) R.r.forEach(([x]) => g1.point(x, 0, { r: 6, color: COLORS.red }));
  g2.begin(); g2.grid(); g2.axes({ xFormat: (v) => fmt(v), yFormat: (v) => `${fmt(v)}i` });
  if (state.trail && a !== 0 && !hidden) {
    const pts1 = [], pts2 = [];
    for (let cc = -6; cc <= 10; cc += 0.05) { const q = roots(a, b, cc); pts1.push(q.r[0]); pts2.push(q.r[1]); }
    g2.poly(pts1, { color: 'rgba(138,79,209,0.35)', width: 2 }); g2.poly(pts2, { color: 'rgba(138,79,209,0.35)', width: 2 });
  }
  if (R && !hidden) R.r.forEach(([x, y], i) => g2.point(x, y, { r: 7, color: COLORS.red, label: i ? 'β' : 'α' }));
}
const redraw = redrawer(draw);
function update() {
  const R = roots(), hidden = lesson.answer !== 'show', { a, b, c } = state;
  for (const k of ['a', 'b', 'c']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock && k !== 'c'; }
  $('trailChk').checked = state.trail;
  if (!R) { $('calc').textContent = 'a ＝ 0 のときは二次方程式ではありません'; redraw(); return; }
  const z = ([x, y]) => (Math.abs(y) < 1e-12 ? fmt(x, 3) : `${fmt(x, 3)} ${y >= 0 ? '＋' : '−'} ${fmt(Math.abs(y), 3)}i`);
  $('calc').innerHTML = `判別式 D ＝ b² − 4ac ＝ ${fmt(R.D, 3)}（${R.D > 0 ? '異なる 2 つの実数解' : R.D === 0 ? '重解' : '異なる 2 つの虚数解'}）<br>解：<b></b><br>α ＋ β ＝ <span></span>（−b/a ＝ ${fmt(-b / a, 3)}）<br>αβ ＝ <i></i>（c/a ＝ ${fmt(c / a, 3)}）`;
  const [p, q] = R.r;
  hideable($('calc').querySelector('b'), `${z(p)}、${z(q)}`, hidden);
  hideable($('calc').querySelector('span'), fmt(p[0] + q[0], 3), hidden);
  hideable($('calc').querySelector('i'), fmt(p[0] * q[0] - p[1] * q[1], 3), hidden);
  redraw();
}
for (const k of ['a', 'b', 'c']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('trailChk').addEventListener('change', (e) => { state.trail = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('complex-roots', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'c']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

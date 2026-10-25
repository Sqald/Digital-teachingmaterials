'use strict';

/*
 * 自然対数の底 e（数Ⅲ (2)(3) 極限・微分）
 * (1 ＋ 1/n)ⁿ を n ＝ 10^s で計算（大きい n は exp(n log1p(1/n)) で誤差をおさえる）。aˣ の x ＝ 0 での接線の傾き ln a。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { s: 1, a: 2 };
const lesson = { answer: 'show', lock: false };
const p1 = new Plane($('g1'), { equal: false, xmin: 0, xmax: 7, ymin: 1.8, ymax: 2.85, pad: { l: 40, r: 10, t: 8, b: 22 } });
const p2 = new Plane($('g2'), { xmin: -2.5, xmax: 2.5, ymin: -1, ymax: 4 });
const val = (n) => Math.exp(n * Math.log1p(1 / n));
function draw() {
  const hidden = lesson.answer !== 'show';
  p1.begin(); p1.grid(); p1.axes({ ox: 0, oy: 1.8, xFormat: (v) => `10^${v}` });
  if (!hidden) { p1.func(() => Math.E, { color: COLORS.red, width: 2, dash: [6, 4] }); p1.text('e ＝ 2.71828…', 6.9, Math.E, { dy: -10, align: 'right', size: 12, bold: true, color: COLORS.red }); }
  const pts = []; for (let s = 0; s <= 7; s += 0.05) pts.push([s, val(10 ** s)]); p1.poly(pts, { color: COLORS.main, width: 2.5 });
  p1.point(state.s, val(10 ** state.s), { r: 6, color: COLORS.warm });
  p2.begin(); p2.grid(); p2.axes();
  p2.func((x) => state.a ** x, { color: COLORS.main, width: 3 });
  if (!hidden) p2.func((x) => Math.E ** x, { color: 'rgba(208,64,43,0.35)', width: 2 });
  const m = Math.log(state.a);
  p2.func((x) => 1 + m * x, { color: COLORS.warm, width: 2, dash: [5, 4] });
  p2.point(0, 1, { r: 5, color: COLORS.warm, label: `傾き ${hidden ? '？' : fmt(m, 4)}` });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = Math.round(10 ** state.s), v = val(n);
  $('nR').value = state.s; $('nV').textContent = n.toLocaleString(); $('aR').value = state.a; $('aV').textContent = fmt(state.a, 3);
  $('calc').innerHTML = `n ＝ ${n.toLocaleString()}：(1 ＋ 1/n)ⁿ ＝ ${fmt(v, 7)}<br>e との差：<b></b><br>y ＝ ${fmt(state.a, 3)}ˣ の x ＝ 0 での傾き ＝ log ${fmt(state.a, 3)} ＝ <span></span><br><small>傾きが 1 になるのは a ＝ e のとき</small>`;
  hideable($('calc').querySelector('b'), fmt(Math.E - v, 7), hidden);
  hideable($('calc').querySelector('span'), fmt(Math.log(state.a), 4), hidden);
  redraw();
}
$('nR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('napier-e', (v, { entered }) => {
  if (entered) { const a = Number(v.a); if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = a; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

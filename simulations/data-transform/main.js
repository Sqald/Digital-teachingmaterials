'use strict';

/*
 * 変量の変換（数Ⅰ (4) データの分析）
 * y ＝ ax ＋ b：ȳ ＝ a x̄ ＋ b、s_y ＝ |a| s_x。偏差値 T ＝ 50 ＋ 10 (x − x̄) ÷ s_x は a ＝ 10/s_x、b ＝ 50 − 10 x̄/s_x の変換。
 * データは 10 人のテストの点（℃ の例では気温）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SCORES = [42, 55, 58, 61, 63, 66, 70, 72, 78, 85], TEMPS = [12, 15, 18, 20, 22, 23, 25, 27, 30, 33];
const state = { data: 'score', a: 1, b: 10, pick: 7, preset: 'add' };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: 0, ymax: 10, pad: { l: 50, r: 16, t: 10, b: 10 } });
const xs = () => (state.data === 'temp' ? TEMPS : SCORES);
const st = (v) => { const n = v.length, m = v.reduce((s, x) => s + x, 0) / n, s2 = v.reduce((s, x) => s + (x - m) ** 2, 0) / n; return { m, v: s2, s: Math.sqrt(s2) }; };
function draw() {
  const X = xs(), Y = X.map((x) => state.a * x + state.b), sx = st(X), sy = st(Y), hidden = lesson.answer !== 'show';
  const all = [...X, ...Y, 0], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.08 + 2;
  plane.setView({ xmin: lo - pad, xmax: hi + pad, ymin: 0, ymax: 10 });
  plane.begin();
  const step = Plot.niceStep(hi - lo + 2 * pad, 10);
  for (let v = Math.ceil((lo - pad) / step) * step; v <= hi + pad; v += step) { plane.segment(v, 1.2, v, 8.8, { color: '#eef1f4', width: 1 }); plane.text(fmt(v, 1), v, 4.9, { align: 'center', size: 10, color: COLORS.soft }); }
  plane.segment(lo - pad, 7, hi + pad, 7, { color: COLORS.ink, width: 2 }); plane.segment(lo - pad, 3, hi + pad, 3, { color: COLORS.ink, width: 2 });
  plane.text('x', lo - pad, 7, { dx: -18, size: 15, bold: true, color: COLORS.main }); plane.text('y', lo - pad, 3, { dx: -18, size: 15, bold: true, color: COLORS.red });
  X.forEach((x, i) => plane.segment(x, 7, Y[i], 3, { color: i === state.pick ? 'rgba(226,112,58,0.8)' : 'rgba(0,0,0,0.12)', width: i === state.pick ? 2 : 1 }));
  // 平均 ± 標準偏差
  for (const [s, y, col] of [[sx, 7, COLORS.main], [sy, 3, COLORS.red]]) {
    if (hidden && y === 3) continue;
    plane.segment(s.m - s.s, y + 0.9, s.m + s.s, y + 0.9, { color: col, width: 4 });
    plane.segment(s.m, y - 0.6, s.m, y + 1.3, { color: col, width: 2, dash: [4, 3] });
    plane.text(`平均 ${fmt(s.m, 1)}`, s.m, y + 1.6, { align: 'center', size: 11, bold: true, color: col });
  }
  X.forEach((x, i) => plane.point(x, 7, { r: 6, color: i === state.pick ? COLORS.warm : COLORS.main }));
  if (!hidden) Y.forEach((y, i) => plane.point(y, 3, { r: 6, color: i === state.pick ? COLORS.warm : COLORS.red }));
}
const redraw = redrawer(draw);

function update() {
  const X = xs(), Y = X.map((x) => state.a * x + state.b), sx = st(X), sy = st(Y), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#preSeg button').forEach((b) => b.classList.toggle('active', b.dataset.p === state.preset));
  $('aR').value = state.a; $('bR').value = state.b; $('aV').textContent = fmt(state.a, 3); $('bV').textContent = fmt(state.b, 2);
  $('aR').disabled = $('bR').disabled = lesson.lock;
  const x0 = X[state.pick], T = 50 + (10 * (x0 - sx.m)) / sx.s;
  $('calc').innerHTML = `x：平均 ${fmt(sx.m, 2)}、分散 ${fmt(sx.v, 2)}、標準偏差 ${fmt(sx.s, 2)}<br>y ＝ ${fmt(state.a, 3)}x ${state.b >= 0 ? '＋' : '−'} ${fmt(Math.abs(state.b), 2)}<br>ȳ ＝ ${fmt(state.a, 3)} × ${fmt(sx.m, 2)} ＋ (${fmt(state.b, 2)}) ＝ <b></b><br>s<sub>y</sub>² ＝ (${fmt(state.a, 3)})² × ${fmt(sx.v, 2)} ＝ <span></span><br>s<sub>y</sub> ＝ |${fmt(state.a, 3)}| × ${fmt(sx.s, 2)} ＝ <i></i><hr>${state.pick + 1} 番の人（x ＝ ${x0}）の偏差値<br>50 ＋ 10 × (${x0} − ${fmt(sx.m, 2)}) ÷ ${fmt(sx.s, 2)} ＝ <u></u>`;
  const bs = $('calc').querySelectorAll('b, span, i, u');
  hideable(bs[0], fmt(sy.m, 3), hidden); hideable(bs[1], fmt(sy.v, 3), hidden); hideable(bs[2], fmt(sy.s, 3), hidden); hideable(bs[3], fmt(T, 1), hidden);
  redraw();
}
function preset(p) {
  state.preset = p;
  const sx = st(SCORES);
  if (p === 'add') { state.data = 'score'; state.a = 1; state.b = 10; }
  if (p === 'dbl') { state.data = 'score'; state.a = 2; state.b = 0; }
  if (p === 'f') { state.data = 'temp'; state.a = 1.8; state.b = 32; }
  if (p === 'z') { state.data = 'score'; state.a = Math.round((10 / sx.s) * 1000) / 1000; state.b = Math.round((50 - (10 * sx.m) / sx.s) * 100) / 100; }
  update();
}
document.querySelectorAll('#preSeg button').forEach((b) => b.addEventListener('click', () => preset(b.dataset.p)));
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); state.preset = ''; update(); });
$('bR').addEventListener('input', (e) => { state.b = Number(e.target.value); state.preset = ''; update(); });
$('plane').addEventListener('pointerdown', (e) => { const p = plane.eventPos(e); let best = -1, bd = 20; xs().forEach((x, i) => { const d = plane.distPx(p, x, 7); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { state.pick = best; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
preset('add');

window.Steps.init('data-transform', (v, { entered }) => {
  if (entered && ['add', 'dbl', 'f', 'z'].includes(v.preset)) preset(v.preset);
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

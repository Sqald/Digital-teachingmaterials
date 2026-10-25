'use strict';

/*
 * 外れ値と四分位範囲（数Ⅰ (4) データの分析）
 * 四分位数は Stats.quartiles（中学・高校の教科書のやり方）。IQR ＝ Q₃ − Q₁。
 * 外れ値の基準：Q₁ − 1.5 IQR 未満、Q₃ ＋ 1.5 IQR より大きい。箱ひげ図のひげは、外れ値をのぞいた最小値・最大値まで。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SETS = { a: { unit: '分', max: 120, xs: [8, 10, 12, 13, 15, 15, 17, 18, 20, 22, 23, 25, 28, 30, 75] }, b: { unit: '百円', max: 120, xs: [10, 15, 15, 20, 20, 25, 25, 30, 30, 30, 35, 40, 45, 50, 110] } };
const state = { set: 'a', xs: SETS.a.xs.slice(), fence: true, mean: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 120, ymin: -3, ymax: 4, pad: { l: 16, r: 16, t: 8, b: 26 } });
function summary() {
  const s = [...state.xs].sort((a, b) => a - b), q = Stats.quartiles(s), Q1 = q.q1, Q3 = q.q3, M = q.q2 ?? q.median, IQR = Q3 - Q1;
  const lo = Q1 - 1.5 * IQR, hi = Q3 + 1.5 * IQR, inl = s.filter((x) => x >= lo && x <= hi), out = s.filter((x) => x < lo || x > hi);
  const mean = s.reduce((a, b) => a + b, 0) / s.length, meanIn = inl.reduce((a, b) => a + b, 0) / inl.length;
  return { s, Q1, Q3, M, IQR, lo, hi, out, wl: Math.min(...inl), wh: Math.max(...inl), mean, meanIn };
}
// 同じ値は上に積み上げる
function ys() { const c = {}; return state.xs.map((x) => { c[x] = (c[x] || 0) + 1; return 0.4 + 0.45 * (c[x] - 1); }); }
let handles = [];
draggable(plane, { [Symbol.iterator]: function* () { yield* handles; } }, () => {});
function draw() {
  const S = summary(), hidden = lesson.answer !== 'show', Y = ys(), max = SETS[state.set].max;
  plane.setView({ xmin: 0, xmax: max, ymin: -3, ymax: 4 });
  plane.begin(); plane.grid();
  plane.segment(0, 0, max, 0, { color: COLORS.ink, width: 1.5 });
  const { ctx } = plane;
  ctx.save(); ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = COLORS.soft; ctx.textAlign = 'center';
  for (let x = 0; x <= max; x += 10) ctx.fillText(String(x), plane.X(x), plane.h - 8);
  ctx.restore();
  // 箱ひげ図（y ＝ −1.5）
  const yb = -1.6;
  if (!hidden) {
    plane.rect(S.Q1, yb - 0.5, S.Q3, yb + 0.5, { fill: 'rgba(31,122,209,0.15)', stroke: COLORS.main, width: 2 });
    plane.segment(S.M, yb - 0.5, S.M, yb + 0.5, { color: COLORS.main, width: 3 });
    plane.segment(S.wl, yb, S.Q1, yb, { color: COLORS.main, width: 2 }); plane.segment(S.Q3, yb, S.wh, yb, { color: COLORS.main, width: 2 });
    plane.segment(S.wl, yb - 0.3, S.wl, yb + 0.3, { color: COLORS.main, width: 2 }); plane.segment(S.wh, yb - 0.3, S.wh, yb + 0.3, { color: COLORS.main, width: 2 });
    for (const x of S.out) plane.point(x, yb, { r: 6, color: COLORS.red, hollow: true });
    if (state.mean) plane.text('＋', S.mean, yb, { align: 'center', size: 18, bold: true, color: COLORS.warm, bg: false });
    if (state.fence) for (const [x, n] of [[S.lo, 'Q₁ − 1.5IQR'], [S.hi, 'Q₃ ＋ 1.5IQR']]) { if (x < 0 || x > max) continue; plane.segment(x, -2.8, x, 3.8, { color: COLORS.red, width: 1.5, dash: [6, 4] }); plane.text(n, x, 3.6, { align: 'center', size: 11, color: COLORS.red }); }
  }
  state.xs.forEach((x, i) => { const isOut = !hidden && (x < S.lo || x > S.hi); plane.point(x, Y[i], { r: 6, color: isOut ? COLORS.red : COLORS.main }); });
}
const redraw = redrawer(draw);
function update() {
  const S = summary(), hidden = lesson.answer !== 'show', Y = ys(), u = SETS[state.set].unit, max = SETS[state.set].max;
  handles = state.xs.map((x, i) => ({ get: () => ({ x: state.xs[i], y: Y[i] }), set: (px) => { if (lesson.lock) return; state.xs[i] = Math.max(0, Math.min(max, Math.round(px))); update(); } }));
  document.querySelectorAll('#dataSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.set); b.disabled = lesson.lock && b.dataset.k !== state.set; });
  $('fenceChk').checked = state.fence; $('meanChk').checked = state.mean;
  $('calc').innerHTML = `Q₁ ＝ ${fmt(S.Q1, 2)}、中央値 ＝ ${fmt(S.M, 2)}、Q₃ ＝ ${fmt(S.Q3, 2)}（${u}）<br>IQR ＝ ${fmt(S.Q3, 2)} − ${fmt(S.Q1, 2)} ＝ ${fmt(S.IQR, 2)}<br>基準：${fmt(S.lo, 2)} 未満、${fmt(S.hi, 2)} より大きい<br>外れ値：<b></b><br>平均 ＝ <span></span>、外れ値をのぞいた平均 ＝ <i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], S.out.length ? S.out.join('、') : 'なし', hidden);
  hideable(bs[1], fmt(S.mean, 2), hidden); hideable(bs[2], fmt(S.meanIn, 2), hidden);
  redraw();
}
document.querySelectorAll('#dataSeg button').forEach((b) => b.addEventListener('click', () => { state.set = b.dataset.k; state.xs = SETS[state.set].xs.slice(); update(); }));
$('fenceChk').addEventListener('change', (e) => { state.fence = e.target.checked; update(); });
$('meanChk').addEventListener('change', (e) => { state.mean = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('outliers', (v, { entered }) => {
  if (entered && v.data && SETS[v.data]) { state.set = v.data; state.xs = SETS[v.data].xs.slice(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

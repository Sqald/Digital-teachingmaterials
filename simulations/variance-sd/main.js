'use strict';

/*
 * 分散と標準偏差（数Ⅰ (4) データの分析）
 * 偏差 xᵢ − x̄、分散 s² ＝ (1/n) Σ (xᵢ − x̄)²、標準偏差 s ＝ √s²。
 * 図：各点の偏差を 1 辺とする正方形を、平均の線から点の方へかく（たてと横の目もりはそろえる）。正方形の平均の面積が分散。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SETS = { A: [4, 5, 5, 6, 6, 6, 7, 7, 8, 6], B: [1, 3, 4, 6, 6, 6, 8, 9, 10, 7], C: [0, 2, 3, 9, 10, 11, 12, 1, 6, 6] };
const state = { set: 'A', xs: SETS.A.slice(), sq: true, avg: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 13, ymin: -3, ymax: 7 });
const stats = (xs) => { const n = xs.length, m = xs.reduce((s, x) => s + x, 0) / n, v = xs.reduce((s, x) => s + (x - m) ** 2, 0) / n; return { n, m, v, s: Math.sqrt(v), m2: xs.reduce((s, x) => s + x * x, 0) / n }; };
// 点の高さ（同じ値は積み上げる）
function ys() { const cnt = {}; return state.xs.map((x) => { const k = x.toFixed(2); cnt[k] = (cnt[k] || 0) + 1; return -0.55 - 0.5 * cnt[k]; }); }
let handles = [];
draggable(plane, { [Symbol.iterator]: function* () { yield* handles; } }, () => {});

function draw() {
  const st = stats(state.xs), hidden = lesson.answer !== 'show', Y = ys();
  plane.begin(); plane.grid();
  plane.segment(-1, 0, 13, 0, { color: COLORS.ink, width: 2 });
  for (let x = 0; x <= 12; x++) plane.text(String(x), x, 0, { dy: 14, align: 'center', size: 12 });
  if (state.sq) state.xs.forEach((x, i) => {
    const d = x - st.m, col = `hsla(${(i * 47) % 360},65%,50%,`;
    plane.rect(st.m, 0.25 + i * 0.0, x, 0.25 + Math.abs(d), { fill: `${col}0.12)`, stroke: `${col}0.7)`, width: 1.2 });
  });
  if (state.avg && !hidden) {
    plane.rect(st.m - st.s, 0.25, st.m + st.s, 0.25 + st.s, { stroke: COLORS.red, width: 3 });
    plane.rect(st.m, 0.25, st.m + st.s, 0.25 + st.s, { fill: 'rgba(208,64,43,0.15)' });
    plane.text(`面積 ＝ 分散 ${fmt(st.v, 2)}`, st.m + st.s, 0.25 + st.s, { dx: 6, dy: -8, size: 13, bold: true, color: COLORS.red });
    plane.segment(st.m - st.s, 0.15, st.m + st.s, 0.15, { color: COLORS.red, width: 4 });
  }
  plane.segment(st.m, -1.5, st.m, 7, { color: COLORS.second, width: 2.5, dash: [6, 4] });
  plane.text(`平均 ${fmt(st.m, 2)}`, st.m, 6.6, { align: 'center', size: 13, bold: true, color: COLORS.second });
  state.xs.forEach((x, i) => plane.point(x, Y[i], { r: 7, color: COLORS.main }));
}
const redraw = redrawer(draw);

function update() {
  const st = stats(state.xs), hidden = lesson.answer !== 'show', Y = ys();
  handles = state.xs.map((x, i) => ({ get: () => ({ x: state.xs[i], y: Y[i] }), set: (px) => { if (lesson.lock) return; state.xs[i] = Math.max(0, Math.min(12, Math.round(px * 2) / 2)); update(); } }));
  document.querySelectorAll('#dataSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.set); b.disabled = lesson.lock && b.dataset.k !== state.set; });
  $('sqChk').checked = state.sq; $('avgChk').checked = state.avg;
  $('addBtn').disabled = $('delBtn').disabled = lesson.lock;
  $('tbl').innerHTML = `<tr><th>値</th>${state.xs.map((x) => `<td>${fmt(x, 1)}</td>`).join('')}</tr><tr><th>偏差</th>${state.xs.map((x) => `<td>${fmt(x - st.m, 2)}</td>`).join('')}</tr><tr><th>偏差²</th>${state.xs.map((x) => `<td>${fmt((x - st.m) ** 2, 2)}</td>`).join('')}</tr>`;
  if (hidden) [...$('tbl').rows[2].cells].slice(1).forEach((td) => hideable(td, td.textContent, true));
  $('calc').innerHTML = `n ＝ ${st.n}、平均 x̄ ＝ ${fmt(st.m, 3)}<br>偏差の合計 ＝ ${fmt(state.xs.reduce((s, x) => s + x - st.m, 0), 3)}<br>分散 s² ＝ (偏差² の合計) ÷ ${st.n} ＝ <b></b><br>標準偏差 s ＝ √s² ＝ <span></span><br><small>別の計算：(2 乗の平均) − (平均)² ＝ ${fmt(st.m2, 3)} − ${fmt(st.m, 3)}² ＝ <i></i></small>`;
  hideable($('calc').querySelector('b'), `${fmt(st.v * st.n, 2)} ÷ ${st.n} ＝ ${fmt(st.v, 3)}`, hidden);
  hideable($('calc').querySelector('span'), fmt(st.s, 3), hidden);
  hideable($('calc').querySelector('i'), fmt(st.m2 - st.m * st.m, 3), hidden);
  redraw();
}
document.querySelectorAll('#dataSeg button').forEach((b) => b.addEventListener('click', () => { state.set = b.dataset.k; state.xs = SETS[state.set].slice(); update(); }));
$('sqChk').addEventListener('change', (e) => { state.sq = e.target.checked; update(); });
$('avgChk').addEventListener('change', (e) => { state.avg = e.target.checked; update(); });
$('addBtn').addEventListener('click', () => { if (state.xs.length < 20) state.xs.push(Math.round(Math.random() * 24) / 2); update(); });
$('delBtn').addEventListener('click', () => { if (state.xs.length > 2) state.xs.pop(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('variance-sd', (v, { entered }) => {
  if (entered && v.data && SETS[v.data]) { state.set = v.data; state.xs = SETS[v.data].slice(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

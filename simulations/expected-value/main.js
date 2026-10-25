'use strict';

/*
 * 期待値（数A (2) 確率・期待値）
 * E ＝ Σ xᵢ pᵢ。ゲームの賞金は表の入力らんで変えられる（計算機として使える）。
 * 宝くじは 1000 万枚あたりの本数をもとにしたモデル（1 枚 300 円、1 等 1 億円 …）。値はめやす。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const GAMES = {
  dice: { cost: 0, rows: [['1 の目', 100, 1 / 6], ['2 の目', 200, 1 / 6], ['3 の目', 300, 1 / 6], ['4 の目', 400, 1 / 6], ['5 の目', 500, 1 / 6], ['6 の目', 600, 1 / 6]], unit: '円' },
  lottery: { cost: 300, rows: [['1 等', 100000000, 1 / 10000000], ['2 等', 1000000, 5 / 10000000], ['3 等', 100000, 100 / 10000000], ['4 等', 3000, 0.01], ['5 等', 300, 0.1], ['はずれ', 0, 1 - (1 + 5 + 100) / 10000000 - 0.11]], unit: '円' },
  coins: { cost: 0, rows: [['表 2 枚', 100, 0.25], ['表 1 枚', 30, 0.5], ['表 0 枚', 0, 0.25]], unit: '点' },
};
const state = { game: 'dice', rows: null, cost: 0, results: [], sum: 0, n: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: 0, ymax: 700, pad: { l: 64, r: 12, t: 10, b: 26 } });
function load(g) { state.game = g; state.rows = GAMES[g].rows.map((r) => r.slice()); state.cost = GAMES[g].cost; reset(); }
function reset() { state.results = []; state.sum = 0; state.n = 0; }
const E = () => state.rows.reduce((s, [, x, p]) => s + x * p, 0);
function play(k) {
  for (let i = 0; i < k; i++) {
    let u = Math.random(), x = state.rows[state.rows.length - 1][1];
    for (const [, v, p] of state.rows) { if (u < p) { x = v; break; } u -= p; }
    state.sum += x; state.n++;
    if (state.n <= 200 || state.n % Math.ceil(state.n / 400) === 0) state.results.push([state.n, state.sum / state.n]);
  }
}
function draw() {
  const e = E(), hidden = lesson.answer !== 'show', pts = state.results;
  const ys = pts.map((p) => p[1]).concat([e, 0]), ymax = Math.max(...ys) * 1.15 || 1;
  plane.setView({ xmin: 0, xmax: Math.max(10, state.n), ymin: 0, ymax: Math.min(ymax, Math.max(e * 4, ...pts.slice(-20).map((p) => p[1] * 1.3), 1)) });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
  if (!hidden) { plane.func(() => e, { color: COLORS.red, width: 2, dash: [6, 4] }); plane.text(`期待値 ${fmt(e, 2)}`, plane.r.xmax, e, { dx: -6, dy: -10, align: 'right', size: 13, bold: true, color: COLORS.red }); }
  if (pts.length > 1) plane.poly(pts, { color: COLORS.main, width: 2 });
}
const redraw = redrawer(draw);
function update() {
  const g = GAMES[state.game], e = E(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#gameSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.g === state.game); b.disabled = lesson.lock && b.dataset.g !== state.game; });
  $('tbl').innerHTML = `<tr><th>結果</th>${state.rows.map((r) => `<td>${r[0]}</td>`).join('')}</tr><tr><th>もらえる（${g.unit}）</th>${state.rows.map((r, i) => `<td><input type="number" data-i="${i}" value="${r[1]}"${lesson.lock ? ' disabled' : ''}></td>`).join('')}</tr><tr><th>確率</th>${state.rows.map((r) => `<td>${r[2] < 0.001 ? r[2].toExponential(1).replace('e', '×10^') : fmt(r[2], 4)}</td>`).join('')}</tr>`;
  $('tbl').querySelectorAll('input').forEach((inp) => inp.addEventListener('change', () => { const v = Number(inp.value); if (Number.isFinite(v)) { state.rows[Number(inp.dataset.i)][1] = v; reset(); update(); } }));
  const terms = state.rows.map(([, x, p]) => `${fmt(x, 0)} × ${p < 0.001 ? p.toExponential(1) : fmt(p, 4)}`).join(' ＋ ');
  $('calc').innerHTML = `E ＝ ${terms}<br>＝ <b></b> ${g.unit}${state.cost ? `<br>1 枚 ${state.cost} 円なので、1 枚あたりの損得の期待値 ＝ <i></i>` : ''}<hr>試した回数：${state.n} 回<br>1 回あたりの平均：${state.n ? fmt(state.sum / state.n, 2) : '－'} ${g.unit}`;
  hideable($('calc').querySelector('b'), fmt(e, 3), hidden);
  if (state.cost) hideable($('calc').querySelector('i'), `${fmt(e - state.cost, 1)} 円（買うほど損をする）`, hidden);
  redraw();
}
document.querySelectorAll('#gameSeg button').forEach((b) => b.addEventListener('click', () => { load(b.dataset.g); update(); }));
document.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => { play(Number(b.dataset.n)); update(); }));
$('resetBtn').addEventListener('click', () => { reset(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
load('dice'); update();

window.Steps.init('expected-value', (v, { entered }) => {
  if (entered && GAMES[v.game]) load(v.game);
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

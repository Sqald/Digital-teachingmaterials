'use strict';

/*
 * 相対度数と累積度数（中1 D(1) データの分布）
 * 度数分布表に相対度数・累積度数・累積相対度数を加え、ヒストグラムと度数折れ線、相対度数の折れ線（人数のちがう集団をくらべる）、
 * 累積相対度数の折れ線をかく。値を無段階で動かすと「○○ 未満は全体の何％か」を折れ線から読みとれる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const S = window.Stats;
const $ = (id) => document.getElementById(id);
const DS = {
  handball: { sets: ['handball1', 'handball2'], unit: 'm', w: 4, wmin: 1, wmax: 8, wstep: 1 },
  run: { sets: ['run50'], unit: '秒', w: 0.5, wmin: 0.1, wmax: 1, wstep: 0.1 },
  commute: { sets: ['commute'], unit: '分', w: 5, wmin: 1, wmax: 10, wstep: 1 },
  test: { sets: ['test'], unit: '点', w: 2, wmin: 1, wmax: 5, wstep: 1 },
};
const COL = [COLORS.main, COLORS.warm];
const state = { ds: 'handball', g: 'hist', w: 4, x: 20 };
const lesson = { answer: 'show', lock: false, cols: 'all' };

function table() {
  const d = DS[state.ds];
  const sets = d.sets.map((id) => S.dataset(id));
  const all = sets.flatMap((s) => s.values);
  const lo = Math.floor(Math.min(...all) / state.w) * state.w;
  const hi = Math.max(...all);
  const cls = [];
  for (let a = lo; a <= hi + 1e-9; a = S.round(a + state.w)) cls.push([a, S.round(a + state.w)]);
  const rows = sets.map((s) => {
    let cum = 0;
    return cls.map(([a, b]) => { const n = s.values.filter((v) => v >= a - 1e-9 && v < b - 1e-9).length; cum += n; return { a, b, n, rel: n / s.values.length, cum, crel: cum / s.values.length }; });
  });
  return { sets, cls, rows };
}
// 累積相対度数の折れ線の上で x 未満の割合（直線でつないだ値）
function cumAt(rows, x) {
  if (x <= rows[0].a) return 0;
  for (const r of rows) if (x <= r.b) { const prev = r.crel - r.rel; return prev + ((x - r.a) / (r.b - r.a)) * r.rel; }
  return 1;
}

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 10, xLabel: '', yLabel: '', pad: { l: 44, r: 14, t: 16, b: 26 } });
function draw() {
  const t = table(), d = DS[state.ds], hidden = lesson.answer !== 'show';
  const { cls } = t;
  const xmin = cls[0][0] - state.w, xmax = cls[cls.length - 1][1] + state.w;
  plane.xLabel = `〔${d.unit}〕`;
  if (state.g === 'hist') {
    const s0 = t.rows[0];
    const ymax = Math.max(...s0.map((r) => r.n)) * 1.2 + 1;
    plane.yLabel = '度数〔人〕';
    plane.setView({ xmin, xmax, ymin: 0, ymax, yStep: ymax > 12 ? 2 : 1 });
    plane.begin(); plane.grid(); plane.axes({ ox: xmin });
    for (const r of s0) plane.rect(r.a, 0, r.b, r.n, { fill: 'rgba(31,122,209,0.25)', stroke: COLORS.main, width: 1.5 });
    const pts = [[cls[0][0] - state.w / 2, 0], ...s0.map((r) => [(r.a + r.b) / 2, r.n]), [cls[cls.length - 1][1] + state.w / 2, 0]];
    plane.poly(pts, { color: COLORS.red, width: 2.5 });
    pts.forEach(([x, y]) => plane.point(x, y, { r: 3.5, color: COLORS.red }));
    plane.text(`${t.sets[0].title}`, xmin, ymax, { dx: 8, dy: 12, size: 12, color: COLORS.soft });
    return;
  }
  if (state.g === 'rel') {
    const ymax = Math.max(...t.rows.flat().map((r) => r.rel)) * 1.2;
    plane.yLabel = '相対度数';
    plane.setView({ xmin, xmax, ymin: 0, ymax, yStep: 0.05 });
    plane.begin(); plane.grid(); plane.axes({ ox: xmin, yFormat: (y) => fmt(y, 2) });
    t.rows.forEach((rows, i) => {
      const pts = [[cls[0][0] - state.w / 2, 0], ...rows.map((r) => [(r.a + r.b) / 2, r.rel]), [cls[cls.length - 1][1] + state.w / 2, 0]];
      plane.poly(pts, { color: COL[i], width: 3 });
      pts.forEach(([x, y]) => plane.point(x, y, { r: 3.5, color: COL[i] }));
      plane.text(`${t.sets[i].short}（${t.sets[i].values.length} 人）`, xmax, ymax * (0.92 - i * 0.08), { align: 'right', color: COL[i], bold: true, size: 12 });
    });
    return;
  }
  plane.yLabel = '累積相対度数';
  plane.setView({ xmin, xmax, ymin: 0, ymax: 1.08, yStep: 0.1 });
  plane.begin(); plane.grid(); plane.axes({ ox: xmin, yFormat: (y) => fmt(y, 1) });
  t.rows.forEach((rows, i) => {
    const pts = [[rows[0].a, 0], ...rows.map((r) => [r.b, r.crel])];
    plane.poly(pts, { color: COL[i], width: 3 });
    pts.forEach(([x, y]) => plane.point(x, y, { r: 3.5, color: COL[i] }));
    if (!hidden) {
      const y = cumAt(rows, state.x);
      plane.segment(state.x, 0, state.x, y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
      plane.segment(xmin, y, state.x, y, { color: COL[i], width: 1.5, dash: [4, 4] });
      plane.point(state.x, y, { r: 5, color: COL[i] });
    }
  });
  plane.segment(xmin, 0.5, xmax, 0.5, { color: 'rgba(91,102,114,0.4)', width: 1, dash: [2, 3] });
}
const redraw = redrawer(draw);

function update() {
  const d = DS[state.ds], t = table(), hidden = lesson.answer !== 'show';
  $('dSel').value = state.ds; $('dSel').disabled = lesson.lock;
  const wr = $('wR');
  wr.min = d.wmin; wr.max = d.wmax; wr.step = d.wstep; wr.value = state.w; wr.disabled = lesson.lock;
  $('wV').textContent = `${fmt(state.w, 2)} ${d.unit}`;
  document.querySelectorAll('#gSeg button').forEach((b) => b.classList.toggle('active', b.dataset.g === state.g));
  const xr = $('xR');
  xr.min = t.cls[0][0]; xr.max = t.cls[t.cls.length - 1][1]; xr.step = d.wstep;
  state.x = Math.min(Number(xr.max), Math.max(Number(xr.min), state.x));
  xr.value = state.x; $('xV').textContent = `${fmt(state.x, 2)} ${d.unit}`;
  $('readRow').hidden = state.g !== 'cum';
  if (state.g === 'cum') {
    $('read').hidden = false;
    $('read').innerHTML = t.rows.map((rows, i) => `<span style="color:${COL[i]};font-weight:700">${t.sets[i].short}</span>：${fmt(state.x, 2)} ${d.unit} 未満は全体の約 <b></b>`).join('<br>');
    [...$('read').querySelectorAll('b')].forEach((b, i) => hideable(b, `${fmt(cumAt(t.rows[i], state.x) * 100, 1)} ％`, hidden));
  } else $('read').hidden = true;
  // 表（1つ目のデータ。くらべるときは相対度数を2つ）
  const two = t.rows.length > 1;
  $('tblLabel').textContent = `度数分布表（${two ? `${t.sets[0].short}・${t.sets[1].short}` : t.sets[0].title}）`;
  const head = two ? ['階級', `${t.sets[0].short} 度数`, '相対度数', '累積相対度数', `${t.sets[1].short} 度数`, '相対度数', '累積相対度数'] : ['階級', '度数', '相対度数', '累積度数', '累積相対度数'];
  let html = `<tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  t.cls.forEach(([a, b], k) => {
    const cells = [`${fmt(a, 2)}〜${fmt(b, 2)}`];
    t.rows.forEach((rows) => { const r = rows[k]; cells.push(r.n, `<i class="h">${fmt(r.rel, 2)}</i>`); if (!two) cells.push(`<i class="h">${r.cum}</i>`); cells.push(`<i class="h">${fmt(r.crel, 2)}</i>`); });
    html += `<tr class="${state.g === 'cum' && state.x > a && state.x <= b ? 'hit' : ''}">${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  });
  html += `<tr><td>合計</td>${t.rows.map((rows) => `<td>${rows[rows.length - 1].cum}</td><td>1.00</td>${two ? '' : '<td></td>'}<td></td>`).join('')}</tr>`;
  $('tbl').innerHTML = html;
  $('tbl').querySelectorAll('i.h').forEach((el) => { const td = el.parentElement; hideable(td, el.textContent, hidden || lesson.cols === 'freq'); });
  redraw();
}

$('dSel').addEventListener('change', (e) => { state.ds = e.target.value; state.w = DS[state.ds].w; update(); });
$('wR').addEventListener('input', (e) => { state.w = Number(e.target.value); update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
document.querySelectorAll('#gSeg button').forEach((b) => b.addEventListener('click', () => { state.g = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cumulative-frequency', (v, { entered }) => {
  if (entered) {
    if (v.data && DS[v.data]) { state.ds = v.data; state.w = DS[v.data].w; }
    const w = Number(v.width);
    if (v.width !== null && v.width !== '' && Number.isFinite(w) && w > 0) state.w = w;
    if (v.graph) state.g = v.graph;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.cols = v.cols;
  update();
});

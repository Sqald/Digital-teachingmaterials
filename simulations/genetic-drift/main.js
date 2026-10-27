'use strict';

/*
 * 遺伝的浮動とびん首効果（生物 (2) 進化のしくみ）
 * ライト・フィッシャーのモデル：次の世代の 2N 個の遺伝子を、今の頻度 p で二項分布から選ぶ。10 集団を同時に。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { N: 50, p0: 0.5, bn: false, runs: [] };
const lesson = { answer: 'show', lock: false };
const G = 100, COLS = ['#1f7ad1', '#d0402b', '#2f9a4a', '#9a4ab0', '#e2703a', '#c8a640', '#5bb0e0', '#7a8a9a', '#d06aa0', '#1f2933'];
function binom(n, p) { if (n < 60) { let k = 0; for (let i = 0; i < n; i++) if (Math.random() < p) k++; return k; } const m = n * p, s = Math.sqrt(n * p * (1 - p)); let u = 0; for (let i = 0; i < 12; i++) u += Math.random(); return Math.max(0, Math.min(n, Math.round(m + s * (u - 6)))); }
function run() { state.runs = COLS.map(() => { let p = state.p0; const out = [[0, p]]; for (let g = 1; g <= G; g++) { const N = state.bn && g >= 30 && g <= 35 ? 5 : state.N; p = binom(2 * N, p) / (2 * N); out.push([g, p]); } return out; }); }
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: G, ymin: 0, ymax: 1, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); if (state.bn) plane.rect(30, 0, 35, 1, { fill: 'rgba(208,64,43,0.1)' }); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 1) });
  plane.text('世代 →', G - 1, 0.04, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  if (!hidden) state.runs.forEach((r, i) => plane.poly(r, { color: COLS[i], width: 1.6 }));
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  for (const [id, k, d] of [['nR', 'N', 0], ['pR', 'p0', 2]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], d); }
  $('bnChk').checked = state.bn;
  const fin = state.runs.map((r) => r[r.length - 1][1]), fix = fin.filter((p) => p === 1).length, lost = fin.filter((p) => p === 0).length, sd = fin.length ? Math.sqrt(fin.reduce((a, p) => a + (p - state.p0) ** 2, 0) / fin.length) : 0;
  $('calc').innerHTML = state.runs.length ? `100 世代後（10 集団）：<br>A が固定（頻度 1）：<b data-k="fix"></b><br>A が消えた（頻度 0）：<b data-k="lost"></b><br>はじめからのずれの大きさ（めやす）：<b data-k="sd"></b>` : '「100 世代すすめる」を押そう';
  const vals = { fix: `${fix} 集団`, lost: `${lost} 集団`, sd: fmt(sd, 3) };
  $('calc').querySelectorAll('b[data-k]').forEach((b) => hideable(b, vals[b.dataset.k], hidden));
  redraw();
}
$('runBtn').addEventListener('click', () => { run(); update(); });
for (const [id, k] of [['nR', 'N'], ['pR', 'p0']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.runs = []; update(); });
$('bnChk').addEventListener('change', (e) => { state.bn = e.target.checked; state.runs = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('genetic-drift', (v, { entered }) => {
  if (entered) { const n = Number(v.N); if (v.N !== null && v.N !== '' && v.N !== undefined && Number.isFinite(n)) state.N = n; if (v.bottleneck !== undefined) state.bn = !!v.bottleneck; state.runs = []; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

'use strict';

/*
 * 放射性崩壊と半減期（物理 (4) 原子核）
 * 原子核はでたらめなタイミングで崩壊する。どの原子核も、短い時間 Δt のあいだに崩壊する確率は λΔt で同じ。
 * そのため、残っている数は N ＝ N₀ (1/2)^(t/T) となり、半減期 T ごとに半分になる。
 * 年代測定：生物が死ぬと炭素 14 の割合がへっていくので、残っている割合から経過した時間がわかる（t ＝ T log₂(100/割合)）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const NUC = {
  c14: { name: '炭素 14', sym: '¹⁴C', T: 5730, unit: '年', mode: 'β', daughter: '窒素 14' },
  i131: { name: 'ヨウ素 131', sym: '¹³¹I', T: 8.0, unit: '日', mode: 'β', daughter: 'キセノン 131' },
  rn222: { name: 'ラドン 222', sym: '²²²Rn', T: 3.8, unit: '日', mode: 'α', daughter: 'ポロニウム 218' },
  co60: { name: 'コバルト 60', sym: '⁶⁰Co', T: 5.27, unit: '年', mode: 'β', daughter: 'ニッケル 60' },
};
const HMAX = 5; // グラフは半減期の 5 倍まで

const state = { nuc: 'c14', N: 400, speed: 3, h: 0, playing: false, pct: 25 };
const lesson = { answer: 'show', graph: 'show' };
let alive = [], flashes = [], hist = [], runs = [], lastSample = 0;
const nuc = () => NUC[state.nuc];
const remain = () => alive.reduce((a, x) => a + (x ? 1 : 0), 0);

function init() {
  alive = new Array(state.N).fill(true);
  state.h = 0; flashes = []; hist = [[0, state.N]]; lastSample = 0;
}

// ---------- かく ----------
const box = new Plane($('nuclei'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 8, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: HMAX, ymin: 0, ymax: 1.1, xStep: 0.5, yStep: 0.125, xLabel: '', yLabel: 'N', pad: { l: 40, r: 14, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function gridPos(i) {
  const n = state.N, cols = Math.round(Math.sqrt(n * 2)), rows = Math.ceil(n / cols);
  const w = 15 / cols, h = 7.2 / rows;
  return { x: 0.5 + (i % cols + 0.5) * w, y: 7.6 - (Math.floor(i / cols) + 0.5) * h, r: Math.min(w, h) * 0.38 };
}
function drawBox() {
  box.begin();
  for (let i = 0; i < alive.length; i++) {
    const p = gridPos(i);
    box.circle(p.x, p.y, Math.max(1.5, p.r * box.sx), { px: true, fill: alive[i] ? COLORS.main : '#d3d9df' });
  }
  for (const f of flashes) {
    const p = gridPos(f.i), k = 1 - f.t / 0.6;
    box.circle(p.x, p.y, Math.max(3, p.r * box.sx) + 10 * k, { px: true, color: `rgba(242,160,40,${k})`, width: 2 });
    // 飛び出す α 線・β 線
    const d = (1 - k) * 1.5;
    box.circle(p.x + Math.cos(f.a) * d, p.y + Math.sin(f.a) * d, nuc().mode === 'α' ? 4 : 2.5, { px: true, fill: nuc().mode === 'α' ? COLORS.red : COLORS.warm });
  }
}

function drawGraph() {
  const N0 = state.N, T = nuc().T;
  graph.setView({ ymax: N0 * 1.1, yStep: N0 / 8 });
  graph.xLabel = `t〔${nuc().unit}〕`;
  graph.begin();
  graph.grid();
  graph.axes({ xFormat: (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? fmt(x * T, T < 10 ? 1 : 0) : ''), yFormat: (y) => (Math.abs(y / N0 * 8 - Math.round(y / N0 * 8)) < 1e-6 && Math.round(y / N0 * 8) % 2 === 0 ? fmt(y, 0) : '') });
  if (lesson.graph === 'show') {
    if (lesson.answer === 'show') {
      graph.func((h) => N0 * 0.5 ** h, { from: 0, to: HMAX, color: 'rgba(208,64,43,0.6)', width: 2, dash: [6, 4] });
      for (let k = 1; k <= 4; k++) {
        graph.segment(k, 0, k, N0 * 0.5 ** k, { color: 'rgba(208,64,43,0.35)', width: 1, dash: [3, 3] });
        graph.segment(0, N0 * 0.5 ** k, k, N0 * 0.5 ** k, { color: 'rgba(208,64,43,0.35)', width: 1, dash: [3, 3] });
        graph.text(`1/${2 ** k}`, k, N0 * 0.5 ** k, { dx: 4, dy: -8, size: 11, color: COLORS.red });
      }
    }
    for (const r of runs) if (r.N === N0) graph.poly(r.pts, { color: 'rgba(91,102,114,0.4)', width: 2, clip: true });
    if (hist.length > 1) graph.poly(hist, { color: COLORS.main, width: 3, clip: true });
  }
  sketch.draw();
}

function draw() { drawBox(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, n = nuc(), hidden = lesson.answer !== 'show', r = remain();
  $('nucSel').value = s.nuc;
  $('nucSel').disabled = !!lesson.nucLock;
  document.querySelectorAll('#NSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.n) === s.N); b.disabled = !!lesson.NLock && Number(b.dataset.n) !== s.N; });
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === s.speed));
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('readout').innerHTML = `${n.name}（${n.sym}）→ ${n.daughter}（${n.mode} 崩壊）<br>半減期 T ＝ ${n.T} ${n.unit}<br>`
    + `経過した時間 t ＝ ${fmt(s.h * n.T, n.T < 10 ? 1 : 0)} ${n.unit}（半減期の ${fmt(s.h, 2)} 倍）<br>`
    + `残っている数 ＝ ${r} 個（${fmt((r / s.N) * 100, 1)} ％）<br>式で求めた数 N₀(1/2)^(t/T) ＝ <b></b>`;
  hideable($('readout').querySelector('b'), `${fmt(s.N * 0.5 ** s.h, 1)} 個`, hidden);
  $('pctRange').value = s.pct; $('pctVal').textContent = `${s.pct} ％`;
  $('dating').innerHTML = `炭素 14 の割合が生きていたときの ${s.pct} ％ なら<br>経過した時間 ＝ 5730 × log₂(100/${s.pct}) ＝ <b></b>`;
  hideable($('dating').querySelector('b'), `約 ${fmt(5730 * Math.log2(100 / s.pct), 0)} 年`, hidden);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now(), lastText = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.playing) {
    const dh = dt / state.speed; // 半減期 1 つ分を speed 秒で進める
    const p = 1 - 0.5 ** dh;
    for (let i = 0; i < alive.length; i++) if (alive[i] && Math.random() < p) { alive[i] = false; if (flashes.length < 80) flashes.push({ i, t: 0, a: Math.random() * 6.28 }); }
    state.h += dh;
    if (state.h - lastSample >= 0.02) { hist.push([state.h, remain()]); lastSample = state.h; }
    if (state.h >= HMAX || remain() === 0) { state.playing = false; update(); }
    if (now - lastText > 200) { lastText = now; update(); }
  }
  for (const f of flashes) f.t += dt;
  flashes = flashes.filter((f) => f.t < 0.6);
  drawBox();
  if (state.playing) drawGraph();
  requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => { if (state.h >= HMAX || remain() === 0) init(); state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; init(); update(); });
$('againBtn').addEventListener('click', () => {
  if (hist.length > 1) { runs.push({ N: state.N, pts: hist.slice() }); if (runs.length > 5) runs.shift(); }
  init(); state.playing = true; update();
});
$('nucSel').addEventListener('change', (e) => { state.nuc = e.target.value; state.playing = false; runs = []; init(); update(); });
document.querySelectorAll('#NSeg button').forEach((b) => b.addEventListener('click', () => { state.N = Number(b.dataset.n); state.playing = false; init(); update(); }));
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.s); update(); }));
$('pctRange').addEventListener('input', (e) => { state.pct = Number(e.target.value); update(); });
init();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('half-life', (v, { entered }) => {
  if (entered) {
    if (v.nuc && NUC[v.nuc]) state.nuc = v.nuc;
    const N = Number(v.N), pct = Number(v.pct);
    if ([100, 400, 1600].includes(N)) state.N = N;
    if (v.pct !== null && v.pct !== '' && Number.isFinite(pct)) state.pct = Math.min(99, Math.max(1, Math.round(pct)));
    if (v.reset) runs = [];
    state.playing = false;
    init();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.nucLock = !!v.nucLock;
  lesson.NLock = !!v.NLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

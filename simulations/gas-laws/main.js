'use strict';

/*
 * 気体の法則（化学 (1) 気体の性質）
 * ボイルの法則：温度一定なら PV ＝ 一定（P-V グラフは反比例の曲線）。
 * シャルルの法則：圧力一定なら V は絶対温度 T に比例（V-t グラフの直線をのばすと −273 ℃ で V ＝ 0）。
 * 体積一定なら P は T に比例。まとめると PV/T ＝ 一定、PV ＝ nRT（気体の状態方程式）。
 * 容器の中の分子は、温度が高いほど速く動く。体積が小さいほど壁にぶつかる回数が増える。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const R = 8.31;

const state = { mode: 'T', n: 0.5, T: 300, V: 20, P: 100, recs: [] };
const lesson = { answer: 'show', graph: 'show' };
// その場面で決まる量（ほかの量から計算する）
const derived = () => ({ T: 'P', P: 'V', V: 'P' })[state.mode];
const P = () => (derived() === 'P' ? (state.n * R * state.T) / state.V : state.P);
const V = () => (derived() === 'V' ? (state.n * R * state.T) / state.P : state.V);

const GRAPH = {
  T: { xmin: 0, xmax: 32, ymin: 0, ymax: 600, xStep: 5, yStep: 100, xLabel: 'V〔L〕', yLabel: 'P〔kPa〕', label: '体積 V と圧力 P（温度一定）' },
  P: { xmin: -300, xmax: 350, ymin: 0, ymax: 80, xStep: 50, yStep: 10, xLabel: 't〔℃〕', yLabel: 'V〔L〕', label: '温度 t と体積 V（圧力一定）' },
  V: { xmin: -300, xmax: 350, ymin: 0, ymax: 600, xStep: 50, yStep: 100, xLabel: 't〔℃〕', yLabel: 'P〔kPa〕', label: '温度 t と圧力 P（体積一定）' },
};
const point = () => (state.mode === 'T' ? [V(), P()] : state.mode === 'P' ? [state.T - 273, V()] : [state.T - 273, P()]);

const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 8, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, pad: { l: 44, r: 12, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// ---------- 容器と分子 ----------
const CX0 = 1.5, CX1 = 6.5, CY0 = 0.8, CY1 = 7.4;
const vmaxScene = () => (state.mode === 'P' ? 80 : 32);
const pistonY = () => CY0 + (CY1 - CY0 - 0.4) * Math.min(1, V() / vmaxScene());
let mols = [];
function initMols() {
  mols = [];
  const N = Math.round(state.n * 60), top = pistonY();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 2 * Math.PI;
    mols.push({ x: CX0 + 0.15 + Math.random() * (CX1 - CX0 - 0.3), y: CY0 + 0.15 + Math.random() * (top - CY0 - 0.3), dx: Math.cos(a), dy: Math.sin(a) });
  }
}
let lastTop = null;
function moveMols(dt) {
  const top = pistonY(), sp = 2.2 * Math.sqrt(state.T / 300);
  // ピストンが動いたら、分子の高さを同じ割合でちぢめる・のばす
  if (lastTop !== null && Math.abs(top - lastTop) > 1e-9) for (const m of mols) m.y = CY0 + ((m.y - CY0) * (top - CY0)) / (lastTop - CY0);
  lastTop = top;
  for (const m of mols) {
    m.x += m.dx * sp * dt; m.y += m.dy * sp * dt;
    if (m.x < CX0 + 0.12) { m.x = CX0 + 0.12; m.dx = Math.abs(m.dx); }
    if (m.x > CX1 - 0.12) { m.x = CX1 - 0.12; m.dx = -Math.abs(m.dx); }
    if (m.y < CY0 + 0.12) { m.y = CY0 + 0.12; m.dy = Math.abs(m.dy); }
    if (m.y > top - 0.12) { m.y = top - 0.12; m.dy = -Math.abs(m.dy); }
  }
}

function drawScene() {
  scene.begin();
  const top = pistonY(), heat = Math.min(1, Math.max(0, (state.T - 100) / 500));
  // 温度で容器の下の色を変える（低い：青、高い：赤）
  scene.rect(CX0 - 0.3, 0.2, CX1 + 0.3, CY0, { fill: `rgb(${Math.round(90 + 160 * heat)},${Math.round(150 - 70 * heat)},${Math.round(230 - 190 * heat)})` });
  scene.rect(CX0, CY0, CX1, top, { fill: `rgba(${Math.round(90 + 160 * heat)},120,${Math.round(230 - 190 * heat)},0.08)` });
  // 目もり（10 L ごと）
  const vm = vmaxScene();
  for (let v = 10; v < vm; v += 10) {
    const y = CY0 + ((CY1 - CY0 - 0.4) * v) / vm;
    scene.segment(CX1, y, CX1 + 0.25, y, { color: COLORS.soft, width: 1.5 });
    scene.text(`${v} L`, CX1 + 0.3, y, { size: 11, color: COLORS.soft });
  }
  for (const m of mols) scene.circle(m.x, m.y, 4, { px: true, fill: COLORS.main });
  // 壁とピストン
  scene.poly([[CX0, CY1], [CX0, CY0], [CX1, CY0], [CX1, CY1]], { color: COLORS.ink, width: 3 });
  scene.rect(CX0 + 0.04, top, CX1 - 0.04, top + 0.35, { fill: '#9aa5b1', stroke: COLORS.ink, width: 2 });
  scene.rect((CX0 + CX1) / 2 - 0.12, top + 0.35, (CX0 + CX1) / 2 + 0.12, Math.min(7.95, top + 1.2), { fill: '#c3cad1', stroke: COLORS.ink, width: 1 });
  if (V() > vm) scene.text('（容器より大きい）', (CX0 + CX1) / 2, 7.6, { align: 'center', size: 12, color: COLORS.red });
  // 圧力計
  const gx = 9.5, gy = 5, gr = 1.6, p = P(), pm = 600;
  scene.circle(gx, gy, gr * scene.sy, { px: true, fill: '#fff', color: COLORS.ink, width: 2 });
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * (1.25 - (1.5 * k) / 6);
    scene.segment(gx + 0.8 * gr * Math.cos(a) * (scene.sy / scene.sx), gy + 0.8 * gr * Math.sin(a), gx + gr * Math.cos(a) * (scene.sy / scene.sx), gy + gr * Math.sin(a), { width: 1.5 });
    if (k % 2 === 0) scene.text(String(k * 100), gx + 0.6 * gr * Math.cos(a) * (scene.sy / scene.sx), gy + 0.6 * gr * Math.sin(a), { align: 'center', size: 10, color: COLORS.soft });
  }
  const a = Math.PI * (1.25 - 1.5 * Math.min(1.05, p / pm));
  scene.vector(gx, gy, gx + 0.9 * gr * Math.cos(a) * (scene.sy / scene.sx), gy + 0.9 * gr * Math.sin(a), { color: COLORS.red, width: 2.5, head: 9 });
  scene.text('圧力計〔kPa〕', gx, gy - gr - 0.35, { align: 'center', size: 12, bold: true });
  // 温度計
  const tx = 13.6, t0 = 1.2, t1 = 6.8, ty = t0 + ((t1 - t0) * (state.T - 0)) / 650;
  scene.rect(tx - 0.15, t0, tx + 0.15, t1, { fill: '#fff', stroke: COLORS.ink, width: 1.5 });
  scene.rect(tx - 0.1, t0, tx + 0.1, ty, { fill: COLORS.red });
  scene.circle(tx, t0, 9, { px: true, fill: COLORS.red });
  for (const T of [0, 273, 600]) {
    const y = t0 + ((t1 - t0) * T) / 650;
    scene.segment(tx + 0.15, y, tx + 0.4, y, { width: 1.5 });
    scene.text(`${T} K`, tx + 0.45, y, { size: 11, color: COLORS.soft });
  }
  scene.text('温度計', tx, 7.4, { align: 'center', size: 12, bold: true });
}

// ---------- グラフ ----------
function drawGraph() {
  const g = GRAPH[state.mode];
  graph.setView(g);
  graph.xLabel = g.xLabel; graph.yLabel = g.yLabel;
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const show = lesson.answer === 'show', n = state.n;
    if (show) {
      if (state.mode === 'T') {
        const [x, y] = point();
        graph.rect(0, 0, x, y, { fill: 'rgba(31,122,209,0.08)' });
        graph.func((v) => (n * R * state.T) / v, { from: 0.5, to: 32, color: COLORS.main, width: 2.5 });
      } else {
        const k = state.mode === 'P' ? (n * R) / state.P : (n * R) / state.V;
        graph.func((t) => k * (t + 273), { from: -273, to: -173, color: COLORS.main, width: 2, dash: [6, 5] });
        graph.func((t) => k * (t + 273), { from: -173, to: 350, color: COLORS.main, width: 2.5 });
        graph.point(-273, 0, { r: 5, color: COLORS.third, label: '−273 ℃', dy: -8, dx: 6 });
      }
    }
    for (const r of state.recs) graph.point(r[0], r[1], { r: 5.5, color: COLORS.red });
    const [x, y] = point();
    graph.point(x, y, { r: 7, color: COLORS.warm, ring: COLORS.ink });
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, d = derived(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === s.mode); b.disabled = !!lesson.modeLock && b.dataset.m !== s.mode; });
  for (const k of ['T', 'V', 'P']) $(`${k}Row`).hidden = k === d;
  $('TRange').value = s.T; $('TVal').textContent = `${s.T} K`;
  $('VRange').value = s.V; $('VVal').textContent = `${s.V} L`;
  $('PRange').value = s.P; $('PVal').textContent = `${s.P} kPa`;
  $('nRange').value = s.n; $('nVal').textContent = `${fmt(s.n, 1)} mol`;
  for (const k of ['T', 'V', 'P', 'n']) $(`${k}Range`).disabled = !!lesson[`${k}Lock`];
  $('graphLabel').textContent = GRAPH[s.mode].label;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const p = P(), v = V();
  const tC = `（${s.T - 273} ℃）`;
  const law = { T: 'PV ＝ 一定（ボイルの法則）', P: 'V/T ＝ 一定（シャルルの法則）', V: 'P/T ＝ 一定' }[s.mode];
  $('readout').innerHTML = (s.mode === 'T' ? '' : `温度 T ＝ ${s.T} K${tC}<br>`) + `一定：${{ T: `温度 T ＝ ${s.T} K${tC}`, P: `圧力 P ＝ ${s.P} kPa`, V: `体積 V ＝ ${s.V} L` }[s.mode]}<br>`
    + `${d === 'P' ? '圧力 P' : '体積 V'} ＝ <b></b><br>`
    + `PV ＝ <b></b><br>PV/T ＝ <b></b><br>${law}`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], d === 'P' ? `${fmt(p, 1)} kPa` : `${fmt(v, 1)} L`, hidden);
  hideable(bs[1], `${fmt(p * v, 0)} kPa·L`, hidden);
  hideable(bs[2], `${fmt((p * v) / s.T, 2)}（＝ nR ＝ ${fmt(s.n * R, 2)}）`, hidden);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  moveMols(dt);
  drawScene();
  requestAnimationFrame(tick);
}
for (const k of ['T', 'V', 'P']) $(`${k}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); state.recs = []; initMols(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  if (state.mode === b.dataset.m) return;
  state.mode = b.dataset.m; state.recs = []; lastTop = null; initMols(); update();
}));
$('recBtn').addEventListener('click', () => {
  const [x, y] = point();
  state.recs = state.recs.filter((r) => Math.abs(r[0] - x) > 1e-6);
  state.recs.push([x, y]);
  update();
});
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
initMols();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('gas-laws', (v, { entered }) => {
  if (entered) {
    if (v.mode && GRAPH[v.mode]) state.mode = v.mode;
    for (const k of ['n', 'T', 'V', 'P']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.reset) state.recs = [];
    lastTop = null;
    initMols();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.modeLock = !!v.modeLock;
  lesson.TLock = lesson.VLock = lesson.PLock = !!v.lock;
  lesson.nLock = !!v.nLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

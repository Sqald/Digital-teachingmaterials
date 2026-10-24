'use strict';

/*
 * 反応速度（化学 (2) 化学反応の速さ）
 * A と B がぶつかり、そのエネルギーが活性化エネルギー以上のときだけ C ができる（A ＋ B → C）。
 * 濃度が大きい → ぶつかる回数が増えて速くなる。温度が高い → 活性化エネルギーをこえる分子の割合が増えて速くなる。
 * 触媒 → 活性化エネルギーの小さい道すじができて速くなる（反応熱は変わらない）。
 * ぶつかったとき反応する確率は、エネルギーの分布（3次元のマクスウェル・ボルツマン分布）で活性化エネルギー以上の割合にした。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const W = 1.6, H = 0.8, R = 0.018, TMAX = 40;
const EA = 4, EA_CAT = 3, E_REACT = 3, E_PROD = 1;

const state = { N: 40, T: 300, cat: false };
const lesson = { answer: 'show', graph: 'show', dist: 'show' };
let runLabel = '', parts = [], running = false, simT = 0, hist = [], runs = [], lastSample = 0;
const kT = () => state.T / 300;
const Ea = () => (state.cat ? EA_CAT : EA);
// 3次元の分布で E ≧ Ea となる割合
function erfc(x) {
  const t = 1 / (1 + 0.5 * x);
  return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}
const fracAbove = (ea, kt) => { const x = ea / kt; return erfc(Math.sqrt(x)) + 2 * Math.sqrt(x / Math.PI) * Math.exp(-x); };
const fE = (E, kt) => (2 / Math.sqrt(Math.PI)) * Math.sqrt(E) * kt ** -1.5 * Math.exp(-E / kt);
const speed = () => 0.4 * Math.sqrt(state.T / 300);

function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function init() {
  parts = [];
  const s = speed();
  for (const k of ['A', 'B']) for (let i = 0; i < state.N; i++) parts.push({ k, x: R + Math.random() * (W - 2 * R), y: R + Math.random() * (H - 2 * R), vx: randn() * s, vy: randn() * s });
  simT = 0; hist = [[0, state.N]]; lastSample = 0; runLabel = label();
}
function count(k) { return parts.reduce((a, p) => a + (p.k === k), 0); }

function step(dt) {
  const s = speed();
  for (const p of parts) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    const r = p.k === 'C' ? R * 1.3 : R;
    if (p.x < r) { p.x = r; p.vx = Math.abs(p.vx); }
    if (p.x > W - r) { p.x = W - r; p.vx = -Math.abs(p.vx); }
    if (p.y < r) { p.y = r; p.vy = Math.abs(p.vy); }
    if (p.y > H - r) { p.y = H - r; p.vy = -Math.abs(p.vy); }
  }
  // A と B の衝突
  const pr = fracAbove(Ea(), kT()), d2 = (2 * R) ** 2, dead = new Set(), born = [];
  for (const a of parts) {
    if (a.k !== 'A' || dead.has(a)) continue;
    for (const b of parts) {
      if (b.k !== 'B' || dead.has(b)) continue;
      const dx = b.x - a.x, dy = b.y - a.y, r2 = dx * dx + dy * dy;
      if (r2 >= d2 || r2 === 0) continue;
      const dvx = b.vx - a.vx, dvy = b.vy - a.vy, dot = dvx * dx + dvy * dy;
      if (dot >= 0) continue;
      if (running && Math.random() < pr) {
        dead.add(a); dead.add(b);
        born.push({ k: 'C', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, flash: 0.4 });
        break;
      }
      const k = dot / r2;
      a.vx += k * dx; a.vy += k * dy; b.vx -= k * dx; b.vy -= k * dy;
    }
  }
  if (dead.size) parts = parts.filter((p) => !dead.has(p)).concat(born);
  for (const p of parts) if (p.flash) p.flash = Math.max(0, p.flash - dt);
  // 速さがずれていかないように、たまに温度に合わせる
  if (Math.random() < 0.02) {
    const m2 = parts.reduce((a, p) => a + (p.vx ** 2 + p.vy ** 2) * (p.k === 'C' ? 2 : 1), 0) / Math.max(1, parts.length) / 2;
    const f = s / Math.sqrt(m2 || s * s);
    for (const p of parts) { p.vx *= f; p.vy *= f; }
  }
  if (running) {
    simT += dt;
    if (simT - lastSample >= 0.1) { hist.push([simT, count('A')]); lastSample = simT; }
    if (simT >= TMAX || count('A') === 0) { running = false; finishRun(); }
  }
}
function label() { return `${state.N} 個・${state.T} K${state.cat ? '・触媒' : ''}`; }
function finishRun() { runs.push({ pts: hist.slice(), label: runLabel }); if (runs.length > 4) runs.shift(); update(); }
function rate5(pts) {
  const p = pts.find((q) => q[0] >= 5);
  return p ? (pts[0][1] - p[1]) / p[0] : null;
}

// ---------- かく ----------
const box = new Plane($('box'), { equal: false, xmin: 0, xmax: W, ymin: 0, ymax: H, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TMAX, ymin: 0, ymax: 65, xStep: 5, yStep: 10, xLabel: '時間〔s〕', yLabel: 'A の数', pad: { l: 34, r: 12, t: 14, b: 24 } });
const dist = new Plane($('dist'), { equal: false, xmin: 0, xmax: 8, ymin: 0, ymax: 0.6, xStep: 1, yStep: 0.1, xLabel: 'E', yLabel: '', pad: { l: 10, r: 10, t: 12, b: 22 } });
const prof = new Plane($('prof'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 8.2, xStep: 1, yStep: 1, xLabel: '反応の進み方', yLabel: 'エネルギー', pad: { l: 10, r: 10, t: 12, b: 22 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const COL = { A: COLORS.main, B: COLORS.red, C: COLORS.third };

function drawBox() {
  box.begin();
  box.rect(0, 0, W, H, { fill: state.T > 300 ? `rgba(226,112,58,${(state.T - 300) / 1500})` : `rgba(31,122,209,${(300 - state.T) / 800})`, stroke: COLORS.ink, width: 3 });
  if (state.cat) for (let x = 0.1; x < W; x += 0.2) box.rect(x, 0, x + 0.08, 0.025, { fill: '#7d8b99' });
  for (const p of parts) {
    const r = Math.max(3, (p.k === 'C' ? R * 1.3 : R) * box.sx);
    if (p.flash) box.circle(p.x, p.y, r + 8 * p.flash / 0.4 + 2, { px: true, fill: 'rgba(242,201,76,0.7)' });
    box.circle(p.x, p.y, r, { px: true, fill: COL[p.k] });
  }
  box.text(`A ${count('A')}　B ${count('B')}　C ${count('C')}`, 0.02, H - 0.04, { size: 13, bold: true });
  if (running) box.text(`${fmt(simT, 1)} 秒`, W - 0.02, H - 0.04, { align: 'right', size: 13, bold: true });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    runs.forEach((r, i) => {
      graph.poly(r.pts, { color: 'rgba(91,102,114,0.45)', width: 2, clip: true });
      const e = r.pts[Math.min(r.pts.length - 1, 30 + i * 25)];
      graph.text(r.label, e[0], e[1], { dx: 4, dy: -8, size: 11, color: COLORS.soft });
    });
    if (hist.length > 1) graph.poly(hist, { color: COLORS.main, width: 3, clip: true });
    const p = hist.find((q) => q[0] >= 5);
    if (lesson.answer === 'show' && p) graph.segment(0, hist[0][1], p[0], p[1], { color: COLORS.warm, width: 2, dash: [5, 4] });
  }
  sketch.draw();
}

function drawDist() {
  dist.begin();
  dist.axes({ yFormat: () => '' });
  if (lesson.dist !== 'show') return;
  const kt = kT(), ea = Ea();
  // 活性化エネルギー以上の部分をぬる
  const pts = [[ea, 0]];
  for (let E = ea; E <= 8; E += 0.05) pts.push([E, fE(E, kt)]);
  pts.push([8, 0]);
  dist.poly(pts, { close: true, fill: 'rgba(208,64,43,0.25)' });
  if (state.T !== 300) dist.func((E) => fE(E, 1), { from: 0.001, to: 8, color: COLORS.soft, width: 1.5, dash: [5, 4] });
  dist.func((E) => fE(E, kt), { from: 0.001, to: 8, color: COLORS.main, width: 2.5 });
  dist.segment(EA, 0, EA, 0.55, { color: COLORS.red, width: 2 });
  dist.text('Ea', EA, 0.55, { dx: 4, size: 12, bold: true, color: COLORS.red });
  if (state.cat) {
    dist.segment(EA_CAT, 0, EA_CAT, 0.5, { color: COLORS.second, width: 2, dash: [5, 4] });
    dist.text('触媒の Ea', EA_CAT, 0.5, { dx: 4, size: 11, bold: true, color: COLORS.second });
  }
  if (state.T !== 300) dist.text('300 K', 0.5, fE(0.5, 1), { dx: 6, dy: -6, size: 11, color: COLORS.soft });
  dist.text(`${state.T} K`, 2.2, fE(2.2, kt), { dx: 4, dy: -10, size: 12, bold: true, color: COLORS.main });
}

function drawProf() {
  prof.begin();
  prof.axes({ yFormat: () => '', xFormat: () => '' });
  const curve = (peak) => (x) => {
    if (x < 2.5) return E_REACT;
    if (x < 5) return E_REACT + ((peak - E_REACT) * (1 - Math.cos((Math.PI * (x - 2.5)) / 2.5))) / 2;
    if (x < 7.5) return peak + ((E_PROD - peak) * (1 - Math.cos((Math.PI * (x - 5)) / 2.5))) / 2;
    return E_PROD;
  };
  prof.func(curve(E_REACT + EA), { from: 0.2, to: 9.8, color: COLORS.ink, width: 2.5 });
  if (state.cat) prof.func(curve(E_REACT + EA_CAT), { from: 0.2, to: 9.8, color: COLORS.second, width: 2.5, dash: [6, 4] });
  prof.text('A ＋ B', 1.2, E_REACT, { align: 'center', dy: -12, size: 12, bold: true });
  prof.text('C', 8.8, E_PROD, { align: 'center', dy: -12, size: 12, bold: true });
  const ea = Ea();
  prof.segment(2.5, E_REACT, 5.6, E_REACT, { color: COLORS.soft, width: 1, dash: [3, 3] });
  prof.vector(5.4, E_REACT, 5.4, E_REACT + ea, { color: COLORS.red, width: 2, head: 8 });
  prof.text(state.cat ? '活性化エネルギー（触媒）' : '活性化エネルギー', 5.6, E_REACT + ea / 2, { size: 11, bold: true, color: COLORS.red });
  prof.vector(9.3, E_REACT, 9.3, E_PROD, { color: COLORS.warm, width: 2, head: 8 });
  prof.segment(7.5, E_REACT, 9.6, E_REACT, { color: COLORS.soft, width: 1, dash: [3, 3] });
  prof.text('反応熱', 9.2, (E_REACT + E_PROD) / 2, { align: 'right', size: 11, bold: true, color: COLORS.warm });
}

function draw() { drawBox(); drawGraph(); drawDist(); drawProf(); }
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  $('NRange').value = s.N; $('NVal').textContent = `${s.N} 個`;
  $('TRange').value = s.T; $('TVal').textContent = `${s.T} K`;
  $('catChk').checked = s.cat;
  $('NRange').disabled = !!lesson.NLock;
  $('TRange').disabled = !!lesson.TLock;
  $('catChk').disabled = !!lesson.catLock;
  $('startBtn').textContent = running ? '↺ はじめから' : '▶ 反応を始める';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('distStage').classList.toggle('covered', lesson.dist !== 'show');
  const r = rate5(hist);
  $('readout').innerHTML = `条件：${label()}<br>活性化エネルギー以上の割合 ＝ <b></b><br>はじめの 5 秒の平均の速さ ＝ <b></b>`
    + (runs.length ? '<br>' + runs.map((x) => `・${x.label}：${rate5(x.pts) === null ? '−' : fmt(rate5(x.pts), 2) + ' 個/秒'}`).join('<br>') : '');
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(fracAbove(Ea(), kT()) * 100, 1)} ％`, hidden);
  hideable(bs[1], r === null ? '（5 秒たつと出ます）' : `${fmt(r, 2)} 個/秒`, hidden && r !== null);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now(), lastText = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  for (let i = 0; i < 3; i++) step(dt / 3);
  drawBox();
  if (running) { drawGraph(); if (now - lastText > 500) { lastText = now; update(); } }
  requestAnimationFrame(tick);
}
$('startBtn').addEventListener('click', () => {
  if (running && simT > 3) runs.push({ pts: hist.slice(), label: runLabel }); // とちゅうの結果ものこす
  if (runs.length > 4) runs.shift();
  init(); running = true; update();
});
$('clearBtn').addEventListener('click', () => { runs = []; update(); });
$('NRange').addEventListener('input', (e) => { state.N = Number(e.target.value); running = false; init(); update(); });
$('TRange').addEventListener('input', (e) => {
  const f = Math.sqrt(Number(e.target.value) / state.T);
  state.T = Number(e.target.value);
  for (const p of parts) { p.vx *= f; p.vy *= f; }
  update();
});
$('catChk').addEventListener('change', (e) => { state.cat = e.target.checked; update(); });
init();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('reaction-rate', (v, { entered }) => {
  if (entered) {
    const N = Number(v.N), T = Number(v.T);
    if (v.N !== null && v.N !== '' && Number.isFinite(N)) state.N = N;
    if (v.T !== null && v.T !== '' && Number.isFinite(T)) state.T = T;
    if (v.cat === 'on' || v.cat === 'off') state.cat = v.cat === 'on';
    if (v.reset) runs = [];
    running = false;
    init();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.NLock = !!v.NLock;
  lesson.TLock = !!v.TLock;
  lesson.catLock = !!v.catLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  lesson.dist = v.dist;
  predict.apply(v.predict, entered);
  update();
});

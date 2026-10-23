'use strict';

/*
 * 気体分子の運動と圧力・温度（物理 (1) 気体分子の運動）
 * 気体の圧力は、たくさんの分子が壁にぶつかってあたえる力の平均。分子の平均の運動エネルギーは絶対温度に比例する。
 * 体積を小さくすると壁にぶつかる回数が増えて圧力が上がり、温度を上げると速くなって圧力が上がる（pV ∝ NT）。
 * 分子どうしも弾性衝突させるので、速さはいろいろな値に分かれる（2次元のマクスウェル分布 f(v) ∝ v e^(−mv²/2kT)）。
 * 2次元のモデルなので、圧力は「壁の長さあたりの力」として求めている。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const R = 0.009, H = 1;

const state = { T: 300, V: 1, N: 100, m: 1, playing: true, trace: false };
const lesson = { answer: 'show', hist: 'show' };
let mols = [], impulse = [], simT = 0, path = [];
const scale = () => 0.35 * Math.sqrt(state.T / 300 / state.m); // 速さの目安 √(kT/m)

function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function init() {
  mols = [];
  const s = scale();
  for (let i = 0; i < state.N; i++) mols.push({ x: R + Math.random() * (state.V - 2 * R), y: R + Math.random() * (H - 2 * R), vx: randn() * s, vy: randn() * s });
  impulse = []; simT = 0; path = [];
}
function setT(T) {
  const f = Math.sqrt(T / state.T);
  for (const p of mols) { p.vx *= f; p.vy *= f; }
  state.T = T;
}
function setN(N) {
  const s = scale();
  while (mols.length < N) mols.push({ x: R + Math.random() * (state.V - 2 * R), y: R + Math.random() * (H - 2 * R), vx: randn() * s, vy: randn() * s });
  mols.length = N;
  state.N = N;
}

function step(dt) {
  const W = state.V;
  let J = 0;
  for (const p of mols) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < R) { p.x = 2 * R - p.x; p.vx = Math.abs(p.vx); J += 2 * state.m * p.vx; }
    if (p.x > W - R) { p.x = Math.min(W - R, 2 * (W - R) - p.x); if (p.vx > 0) { J += 2 * state.m * p.vx; p.vx = -p.vx; } }
    if (p.y < R) { p.y = 2 * R - p.y; p.vy = Math.abs(p.vy); J += 2 * state.m * p.vy; }
    if (p.y > H - R) { p.y = 2 * (H - R) - p.y; p.vy = -Math.abs(p.vy); J += 2 * state.m * Math.abs(p.vy); }
  }
  // 分子どうしの衝突（同じ質量の弾性衝突）
  const n = mols.length, d2 = (2 * R) ** 2;
  for (let i = 0; i < n; i++) {
    const a = mols[i];
    for (let j = i + 1; j < n; j++) {
      const b = mols[j];
      const dx = b.x - a.x, dy = b.y - a.y, r2 = dx * dx + dy * dy;
      if (r2 >= d2 || r2 === 0) continue;
      const dvx = b.vx - a.vx, dvy = b.vy - a.vy, dot = dvx * dx + dvy * dy;
      if (dot >= 0) continue;
      const k = dot / r2;
      a.vx += k * dx; a.vy += k * dy; b.vx -= k * dx; b.vy -= k * dy;
    }
  }
  simT += dt;
  impulse.push([simT, J]);
  while (impulse.length && impulse[0][0] < simT - 2) impulse.shift();
  if (state.trace) { path.push([mols[0].x, mols[0].y]); if (path.length > 600) path.shift(); }
}
function pressure() {
  if (impulse.length < 2) return 0;
  const span = impulse[impulse.length - 1][0] - impulse[0][0];
  const J = impulse.reduce((s, x) => s + x[1], 0);
  const perim = 2 * (state.V + H);
  return span > 0 ? J / span / perim : 0;
}

const box = new Plane($('box'), { xmin: -0.05, xmax: 1.25, ymin: -0.04, ymax: 1.04, pad: { l: 0, r: 0, t: 0, b: 0 } });
const hist = new Plane($('hist'), { equal: false, xmin: 0, xmax: 1.6, ymin: 0, ymax: 3, xStep: 0.2, yStep: 0.5, xLabel: '速さ', yLabel: '', pad: { l: 30, r: 10, t: 12, b: 24 } });

function drawBox() {
  box.begin();
  const W = state.V;
  const heat = Math.min(1, (state.T - 100) / 500);
  box.rect(0, 0, W, H, { fill: `rgba(${Math.round(80 + 170 * heat)},${Math.round(140 - 60 * heat)},${Math.round(230 - 180 * heat)},0.08)`, stroke: COLORS.ink, width: 3 });
  box.rect(W, -0.02, W + 0.04, H + 0.02, { fill: '#9aa5b1', stroke: COLORS.ink, width: 1.5 });
  box.rect(W + 0.04, 0.45, 1.25, 0.55, { fill: '#c3cad1' });
  if (state.trace && path.length > 1) box.poly(path, { color: 'rgba(208,64,43,0.5)', width: 1.5 });
  const rp = Math.max(2.5, R * box.sx);
  mols.forEach((p, i) => box.circle(p.x, p.y, i === 0 && state.trace ? rp + 2 : rp, { px: true, fill: i === 0 && state.trace ? COLORS.red : state.m > 1 ? COLORS.third : COLORS.main }));
}

function drawHist() {
  const peak = 1 / (scale() * Math.sqrt(Math.E));
  hist.setView({ ymax: Math.max(3, peak * 1.3), yStep: peak > 4 ? 1 : 0.5 });
  hist.begin();
  hist.grid();
  hist.axes();
  if (lesson.hist !== 'show') return;
  const bins = 16, w = 1.6 / bins, cnt = new Array(bins).fill(0);
  for (const p of mols) { const v = Math.hypot(p.vx, p.vy); const k = Math.floor(v / w); if (k < bins) cnt[k]++; }
  for (let k = 0; k < bins; k++) hist.rect(k * w, 0, (k + 1) * w, cnt[k] / (mols.length * w), { fill: 'rgba(31,122,209,0.45)', stroke: COLORS.main, width: 1 });
  const s2 = scale() ** 2;
  hist.func((v) => (v / s2) * Math.exp((-v * v) / (2 * s2)), { from: 0, to: 1.6, color: COLORS.red, width: 2.5 });
}

function draw() { drawBox(); drawHist(); }
const redraw = redrawer(draw);

function update() {
  const s = state;
  for (const [k, d] of [['T', 0], ['V', 1], ['N', 0]]) {
    $(`${k}Range`).value = s[k];
    $(`${k}Range`).disabled = !!lesson[`${k}Lock`];
    $(`${k}Val`).textContent = fmt(s[k], d);
  }
  document.querySelectorAll('#massSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.m) === s.m));
  $('traceChk').checked = s.trace;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('histStage').classList.toggle('covered', lesson.hist !== 'show');
  redraw();
}
function updateReadout() {
  const p = pressure(), hidden = lesson.answer !== 'show';
  const ke = mols.reduce((a, q) => a + 0.5 * state.m * (q.vx ** 2 + q.vy ** 2), 0) / mols.length;
  $('readout').innerHTML = `圧力 p ≒ <b></b><br>分子 1 個の平均の運動エネルギー ≒ ${fmt(ke * 1000, 1)}<br>pV/(NT) ≒ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], fmt(p, 1), hidden);
  hideable(bs[1], `${fmt((p * state.V * 1000) / (state.N * state.T), 3)}（いつもほぼ同じ）`, hidden);
}

// ---------- 操作 ----------
let last = performance.now(), lastText = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.playing) {
    for (let i = 0; i < 4; i++) step(dt / 4);
    draw();
    if (now - lastText > 300) { updateReadout(); lastText = now; }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('traceChk').addEventListener('change', (e) => { state.trace = e.target.checked; path = []; update(); });
$('TRange').addEventListener('input', (e) => { setT(Number(e.target.value)); impulse = []; update(); });
$('VRange').addEventListener('input', (e) => { state.V = Number(e.target.value); for (const p of mols) p.x = Math.min(p.x, state.V - R); impulse = []; update(); });
$('NRange').addEventListener('input', (e) => { setN(Number(e.target.value)); impulse = []; update(); });
document.querySelectorAll('#massSeg button').forEach((b) => b.addEventListener('click', () => {
  // 温度を同じにしたまま質量を変える（速さは 1/√m 倍）
  const f = Math.sqrt(state.m / Number(b.dataset.m));
  state.m = Number(b.dataset.m);
  for (const p of mols) { p.vx *= f; p.vy *= f; }
  impulse = [];
  update();
}));
init();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
updateReadout();

// ---------- 授業の流れ ----------
window.Steps.init('gas-molecules', (v, { entered }) => {
  if (entered) {
    const T = Number(v.T), V = Number(v.V), N = Number(v.N);
    if (v.m) state.m = Number(v.m);
    if (v.T !== null && v.T !== '' && Number.isFinite(T)) state.T = T;
    if (v.V !== null && v.V !== '' && Number.isFinite(V)) state.V = V;
    if (v.N !== null && v.N !== '' && Number.isFinite(N)) state.N = N;
    init();
    state.trace = !!v.trace;
    state.playing = true;
  }
  lesson.TLock = !!v.TLock;
  lesson.VLock = !!v.VLock;
  lesson.NLock = !!v.NLock;
  document.querySelectorAll('#massSeg button').forEach((b) => { b.disabled = !!v.massLock && Number(b.dataset.m) !== state.m; });
  lesson.answer = v.answer;
  lesson.hist = v.hist;
  update();
  updateReadout();
});

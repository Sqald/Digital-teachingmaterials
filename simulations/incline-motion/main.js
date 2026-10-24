'use strict';

/*
 * 斜面を下る運動（中3 理1-(5) 運動の規則性）
 * 記録タイマーの打点を 0.1 秒ごとに切ってはると、テープの長さ（速さ）が一定の割合で増える。
 * 角度を大きくすると速さの増え方が大きくなり、90° で自由落下になる。0° では等速直線運動。
 */

const { Plane, Sketch, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const G = 9.8;
const L = 1.2;     // 斜面の長さ [m]
const V0 = 0.5;    // 0° のときに手でおし出す速さ [m/s]
const PIECE_COLORS = ['#fde2cf', '#d6e8f8'];

const state = {
  angle: 10,
  freq: 50,
  speed: 0.25,
  chart: 'tape',
  t: 0,
  running: false,
  dots: [], // 打点の位置 [m]
};
const lesson = { graph: 'show', readouts: true };

const accel = () => G * Math.sin((state.angle * Math.PI) / 180);
const v0 = () => (state.angle === 0 ? V0 : 0);
const posAt = (t) => Math.min(L, v0() * t + 0.5 * accel() * t * t);
const tEnd = () => {
  const a = accel();
  if (a < 1e-9) return L / V0;
  return (-v0() + Math.sqrt(v0() * v0() + 2 * a * L)) / a;
};
const dotsPerPiece = () => (state.freq === 50 ? 5 : 6);

// 打点をつくり直す（いまの時刻までの点）
function updateDots() {
  const dt = 1 / state.freq;
  const n = Math.floor(Math.min(state.t, tEnd()) / dt + 1e-9);
  state.dots = [];
  for (let i = 0; i <= n; i++) state.dots.push(posAt(i * dt));
}

// 0.1 秒ごとのテープ（完成した分だけ）
function pieces() {
  const k = dotsPerPiece();
  const out = [];
  for (let i = 0; i + k < state.dots.length; i += k) out.push((state.dots[i + k] - state.dots[i]) * 100); // [cm]
  return out;
}

// ---------- 斜面の図 ----------

const scene = $('scene');
const sctx = scene.getContext('2d');

function fit(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  return { W: rect.width, H: rect.height };
}

function drawScene() {
  const { W, H } = fit(scene);
  const ctx = sctx;
  ctx.clearRect(0, 0, W, H);
  const th = (state.angle * Math.PI) / 180;
  const fall = state.angle === 90;
  const pad = 40;
  // 斜面の上のはし（記録タイマーの位置）と下のはし
  let len = Math.min((W - pad * 2 - 60) / Math.max(0.2, Math.cos(th)), (H - pad * 2) / Math.max(0.05, Math.sin(th)));
  if (fall) len = H - pad * 2;
  const ux = fall ? 0 : Math.cos(th), uy = fall ? 1 : Math.sin(th);
  const x0 = fall ? W / 2 : pad + 50;
  const y0 = fall ? pad : Math.max(pad, (H - uy * len) / 2 - 10); // 上下のまん中に置く
  const x1 = x0 + ux * len, y1 = y0 + uy * len;
  const s = posAt(state.t) / L;

  if (!fall) {
    // 斜面（三角形の台）
    ctx.fillStyle = '#e9e4d8';
    ctx.strokeStyle = '#a99f88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 6);
    ctx.lineTo(x1, y1 + 6);
    ctx.lineTo(x0, y1 + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.soft;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    if (state.angle > 0) ctx.fillText(`${state.angle}°`, x1 - 60 * Math.cos(th / 2) - 24, y1 - 6);
  } else {
    ctx.strokeStyle = '#d3d9df';
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
  }

  // 記録タイマー
  ctx.fillStyle = '#3d4852';
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(fall ? 0 : th);
  ctx.fillRect(-46, -16, 36, 22);
  ctx.fillStyle = '#fff';
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('タイマー', -28, -1);
  ctx.restore();

  // 台車（またはおもり）とテープ
  const cx = x0 + ux * len * s, cy = y0 + uy * len * s;
  ctx.strokeStyle = '#d9c27a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0 - (fall ? 0 : ux * 12), y0 - (fall ? 0 : uy * 12)); ctx.lineTo(cx, cy); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  if (fall) {
    ctx.fillStyle = COLORS.warm;
    ctx.fillRect(-14, 0, 28, 28);
  } else {
    ctx.rotate(th);
    ctx.fillStyle = COLORS.main;
    ctx.fillRect(0, -22, 54, 18);
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(12, -2, 5, 0, Math.PI * 2); ctx.arc(42, -2, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- テープ ----------

const tape = $('tape');
const tctx = tape.getContext('2d');

function drawTape() {
  const { W, H } = fit(tape);
  const ctx = tctx;
  ctx.clearRect(0, 0, W, H);
  const left = 8, right = W - 8;
  const k = dotsPerPiece();
  const scale = (right - left) / L;
  ctx.fillStyle = '#fbf6e6';
  ctx.fillRect(left, 14, right - left, 32);
  // 0.1 秒ごとに色分け
  for (let i = 0, p = 0; i + k < state.dots.length; i += k, p++) {
    ctx.fillStyle = PIECE_COLORS[p % 2];
    ctx.fillRect(left + state.dots[i] * scale, 14, (state.dots[i + k] - state.dots[i]) * scale, 32);
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(left + state.dots[i + k] * scale, 10); ctx.lineTo(left + state.dots[i + k] * scale, 50); ctx.stroke();
  }
  ctx.fillStyle = COLORS.ink;
  for (const d of state.dots) {
    ctx.beginPath();
    ctx.arc(left + d * scale, 30, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.soft;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('打点の始まり', left, 60);
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, pad: { l: 44, r: 14, t: 24, b: 28 } });
const sketch = new Sketch(plane, { onChange: () => { syncPredicting(); redraw(); } });
// グラフを隠すおおいがあっても、予想をかいている間とかいた予想があるときは、おおいをどけて予想が見えるようにする
function syncPredicting() {
  const st = $('plane').closest('.stage');
  if (st) st.classList.toggle('predicting', sketch.enabled || sketch.strokes.length > 0);
}

function chartView() {
  // 横軸は、いまの角度で斜面の下に着くまでの時間に合わせる
  const T = Math.max(0.5, Math.ceil(tEnd() * 10) / 10);
  const vmax = (v0() + accel() * tEnd()) * 100;
  if (state.chart === 'xt') return { xmin: 0, xmax: T, ymin: 0, ymax: L * 100 * 1.1, xLabel: '時間〔s〕', yLabel: '距離〔cm〕' };
  if (state.chart === 'vt') return { xmin: 0, xmax: T, ymin: 0, ymax: Math.max(60, vmax * 1.15), xLabel: '時間〔s〕', yLabel: '速さ〔cm/s〕' };
  return { xmin: 0, xmax: T, ymin: 0, ymax: Math.max(6, vmax * 0.1 * 1.15), xLabel: '時間〔s〕', yLabel: 'テープの長さ〔cm〕' };
}

function draw() {
  const v = chartView();
  plane.xLabel = v.xLabel;
  plane.yLabel = v.yLabel;
  plane.setView({ xmin: v.xmin, xmax: v.xmax, ymin: v.ymin, ymax: v.ymax, xStep: v.xmax > 1.2 ? 0.2 : 0.1, yStep: 0 });
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show') {
    const ps = pieces();
    if (state.chart === 'tape') {
      ps.forEach((len, i) => plane.rect(i * 0.1 + 0.005, 0, (i + 1) * 0.1 - 0.005, len, { fill: PIECE_COLORS[i % 2], stroke: '#c9b77a', width: 1.5 }));
    } else if (state.chart === 'vt') {
      // 0.1 秒間の平均の速さ（テープの長さ ÷ 0.1 s）を、その真ん中の時刻にとる
      const pts = ps.map((len, i) => [i * 0.1 + 0.05, len * 10]);
      if (pts.length >= 2) plane.func((t) => (v0() + accel() * t) * 100, { color: COLORS.main, width: 2.5, from: 0, to: Math.min(state.t, tEnd()) });
      pts.forEach(([t, v]) => plane.point(t, v, { r: 5, color: COLORS.red }));
    } else {
      const dt = 1 / state.freq;
      const k = dotsPerPiece();
      plane.func((t) => posAt(t) * 100, { color: COLORS.main, width: 2.5, from: 0, to: Math.min(state.t, tEnd()) });
      state.dots.forEach((d, i) => { if (i % k === 0) plane.point(i * dt, d * 100, { r: 4.5, color: COLORS.red }); });
    }
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function render() {
  drawScene();
  drawTape();
  redraw();
  const t = Math.min(state.t, tEnd());
  const v = (v0() + accel() * t) * 100;
  $('readout').innerHTML = lesson.readouts
    ? `時間 <b>${fmt(t, 2)}</b> s　進んだ距離 <b>${fmt(posAt(t) * 100, 1)}</b> cm<br>速さ <b>${fmt(v, 0)}</b> cm/s`
    : `時間 <b>${fmt(t, 2)}</b> s`;
}

function update() {
  $('angleRange').value = Math.min(30, state.angle);
  $('angleVal').textContent = `${state.angle}°`;
  $('fallBtn').setAttribute('aria-pressed', String(state.angle === 90));
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === state.speed));
  document.querySelectorAll('#freqSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.freq) === state.freq));
  document.querySelectorAll('#chartSeg button').forEach((b) => b.classList.toggle('active', b.dataset.chart === state.chart));
  $('runBtn').textContent = state.running ? '❚❚ 止める' : state.t > 0 && state.t < tEnd() ? '▶ 続ける' : '▶ 手をはなす';
  $('runBtn').disabled = state.t >= tEnd();
  $('tapeNote').textContent = `（${state.freq} Hz：1秒間に ${state.freq} 回打つ。${dotsPerPiece()} 打点ごと ＝ 0.1 秒ごとに色分け）`;
  $('chartStage').classList.toggle('covered', lesson.graph === 'hide');
  $('chartNote').textContent = {
    tape: '0.1 秒ごとに切ったテープを、順に左からはりました。テープの長さは 0.1 秒間に進んだ距離です。',
    vt: '● はテープの長さ ÷ 0.1 s で求めた平均の速さです。',
    xt: '● は 0.1 秒ごとの位置です。',
  }[state.chart];
  updateDots();
  render();
}

// ---------- 動かす ----------

let last = 0;
function loop(now) {
  if (!state.running) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.t = Math.min(tEnd(), state.t + dt * state.speed);
  updateDots();
  render();
  if (state.t >= tEnd()) { state.running = false; update(); return; }
  requestAnimationFrame(loop);
}

function setRunning(on) {
  state.running = on && state.t < tEnd();
  if (state.running) { last = performance.now(); requestAnimationFrame(loop); }
  update();
}

function reset() {
  state.running = false;
  state.t = 0;
  update();
}

$('runBtn').addEventListener('click', () => setRunning(!state.running));
$('resetBtn').addEventListener('click', reset);
$('angleRange').addEventListener('input', (e) => { state.angle = Number(e.target.value); reset(); });
$('fallBtn').addEventListener('click', () => { state.angle = 90; reset(); });
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.speed); update(); }));
document.querySelectorAll('#freqSeg button').forEach((b) => b.addEventListener('click', () => { state.freq = Number(b.dataset.freq); update(); }));
document.querySelectorAll('#chartSeg button').forEach((b) => b.addEventListener('click', () => { state.chart = b.dataset.chart; sketch.clear(); update(); }));

function setPredictMode(on) {
  sketch.enabled = on;
  syncPredicting();
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

new ResizeObserver(() => render()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('incline-motion', (v, { entered }) => {
  if (entered) {
    const a = v.angle === null || v.angle === '' ? NaN : Number(v.angle);
    if (Number.isFinite(a)) state.angle = a >= 90 ? 90 : Math.max(0, Math.min(30, Math.round(a)));
    if (v.freq) state.freq = Number(v.freq);
    if (v.chart) state.chart = v.chart;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    state.running = false;
    state.t = 0;
  }
  $('angleRange').disabled = !!v.angleLock;
  $('fallBtn').disabled = !!v.angleLock;
  document.querySelectorAll('#chartSeg button').forEach((b) => { b.disabled = !!v.chartLock && b.dataset.chart !== state.chart; });
  lesson.graph = v.graph;
  lesson.readouts = !!v.readouts;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

'use strict';

/*
 * 等加速度直線運動と v-t グラフ（物理基礎 (1) 運動の表し方）
 * v ＝ v₀ ＋ at、x ＝ v₀t ＋ ½at²、v² − v₀² ＝ 2ax。
 * v-t グラフの傾きが加速度、v-t グラフと t 軸の間の面積が変位（t 軸より下はマイナス）。
 * x-t グラフの接線の傾きが速度。台車の上には 1 秒ごとの位置（ストロボ写真）をかく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const T = 10;

const state = { v0: 0, a: 1, t: 0, area: false, playing: false };
const lesson = { answer: 'show', xg: 'show', vg: 'show', ag: 'show' };
const X = (t) => state.v0 * t + 0.5 * state.a * t * t;
const V = (t) => state.v0 + state.a * t;

const track = new Plane($('track'), { equal: false, xmin: -5, xmax: 50, ymin: 0, ymax: 1, pad: { l: 14, r: 14, t: 8, b: 26 } });
const pad = { l: 40, r: 10, t: 16, b: 24 };
const xg = new Plane($('xg'), { equal: false, xmin: 0, xmax: T + 0.5, ymin: -10, ymax: 50, xStep: 2, xLabel: 't', yLabel: 'x', pad });
const vg = new Plane($('vg'), { equal: false, xmin: 0, xmax: T + 0.5, ymin: -5, ymax: 10, xStep: 2, xLabel: 't', yLabel: 'v', pad });
const ag = new Plane($('ag'), { equal: false, xmin: 0, xmax: T + 0.5, ymin: -2.5, ymax: 2.5, xStep: 2, yStep: 1, xLabel: 't', yLabel: 'a', pad });
const sketchV = new Sketch(vg, { onChange: () => redraw() });
const sketchX = new Sketch(xg, { onChange: () => redraw() });
const predict = predictTools(sketchV, { onChange: () => { sketchX.enabled = sketchV.enabled; syncX(); redraw(); } });
// x-t グラフにも同じボタンで予想をかけるようにする
const syncX = () => $('xStage').classList.toggle('predicting', sketchX.enabled || sketchX.strokes.length > 0);
const clearX = () => { sketchX.clear(); syncX(); };
$('clearPredictBtn').addEventListener('click', clearX);
sketchX.onChange = () => { syncX(); redraw(); };

function range(f) {
  let lo = 0, hi = 0;
  for (let i = 0; i <= 100; i++) { const y = f((T * i) / 100); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  if (hi - lo < 4) hi = lo + 4;
  const p = (hi - lo) * 0.08;
  return [lo - (lo < 0 ? p : 0), hi + p];
}

function drawTrack() {
  const [lo, hi] = range(X);
  track.setView({ xmin: Math.min(-2, lo), xmax: Math.max(10, hi), xStep: niceStep(hi - lo, 10), yStep: 1 });
  track.begin();
  const { ctx } = track;
  // レール
  track.segment(track.r.xmin, 0.12, track.r.xmax, 0.12, { color: COLORS.ink, width: 2 });
  ctx.save();
  ctx.font = '12px sans-serif';
  ctx.fillStyle = COLORS.soft;
  ctx.textAlign = 'center';
  const st = niceStep(track.r.xmax - track.r.xmin, 10);
  for (let x = Math.ceil(track.r.xmin / st) * st; x <= track.r.xmax; x += st) {
    track.segment(x, 0.08, x, 0.16, { color: COLORS.ink, width: 1 });
    ctx.fillText(`${fmt(x)}`, track.X(x), track.Y(0.12) + 16);
  }
  ctx.restore();
  track.text('x〔m〕', track.r.xmax, 0.12, { dx: -4, dy: 22, align: 'right', size: 12 });
  // 1 秒ごとの位置（ストロボ）
  for (let k = 0; k <= Math.floor(state.t + 1e-9); k++) {
    track.point(X(k), 0.62, { r: 5, color: 'rgba(31,122,209,0.45)' });
    track.text(`${k}`, X(k), 0.62, { dy: -14, align: 'center', size: 11, color: COLORS.soft });
  }
  // 台車
  const x = X(state.t);
  const w = 16 / track.sx, h = 20 / track.sy;
  track.rect(x - w, 0.18, x + w, 0.18 + h, { fill: '#f2b01e', stroke: COLORS.ink, width: 1.5 });
  track.circle(x - w * 0.55, 0.17, 4, { px: true, fill: COLORS.ink });
  track.circle(x + w * 0.55, 0.17, 4, { px: true, fill: COLORS.ink });
  const v = V(state.t);
  if (Math.abs(v) > 0.05) track.vector(x, 0.18 + h / 2, x + (v * 12) / track.sx, 0.18 + h / 2, { color: COLORS.red, width: 3 });
}

function drawGraph(g, f, show, ylab, extra) {
  const isA = g === ag;
  if (!isA) {
    const [lo, hi] = range(f);
    g.setView({ ymin: lo, ymax: hi, yStep: niceStep(hi - lo, 6) });
  }
  g.begin();
  g.grid();
  g.axes();
  if (show) {
    if (extra) extra();
    g.func(f, { from: 0, to: T, color: 'rgba(31,122,209,0.25)', width: 2 });
    g.func(f, { from: 0, to: state.t, color: COLORS.main, width: 3 });
    g.point(state.t, f(state.t), { r: 5, color: COLORS.red });
  }
}

function draw() {
  drawTrack();
  const lsn = lesson;
  drawGraph(xg, X, lsn.xg === 'show', 'x', null);
  sketchX.draw();
  drawGraph(vg, V, lsn.vg === 'show', 'v', () => {
    if (!state.area || state.t <= 0) return;
    // 面積（変位）：t 軸より上は青、下は橙
    const pts = [[0, 0]];
    for (let i = 0; i <= 60; i++) { const t = (state.t * i) / 60; pts.push([t, V(t)]); }
    pts.push([state.t, 0]);
    vg.poly(pts, { fill: 'rgba(31,122,209,0.18)', close: true });
  });
  sketchV.draw();
  drawGraph(ag, () => state.a, lsn.ag === 'show', 'a', null);
}
const redraw = redrawer(draw);

function update() {
  const s = state;
  $('tRange').value = s.t; $('tVal').textContent = `${fmt(s.t, 2)} s`;
  $('v0Range').value = s.v0; $('v0Val').textContent = fmt(s.v0, 2);
  $('aRange').value = s.a; $('aVal').textContent = fmt(s.a, 2);
  for (const e of [$('v0Range'), $('aRange'), ...document.querySelectorAll('#presets button')]) e.disabled = !!lesson.lock;
  $('areaChk').checked = s.area;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('xStage').classList.toggle('covered', lesson.xg !== 'show');
  $('vStage').classList.toggle('covered', lesson.vg !== 'show');
  $('aStage').classList.toggle('covered', lesson.ag !== 'show');
  $('readout').innerHTML = `t ＝ ${fmt(s.t, 2)} s のとき<br>速度 v ＝ <b></b><br>位置 x ＝ <b></b>${s.a < 0 && s.v0 > 0 ? `<br>止まる（v ＝ 0）時刻：<b></b>` : ''}`;
  const bs = $('readout').querySelectorAll('b');
  const hidden = lesson.answer !== 'show';
  hideable(bs[0], `${fmt(V(s.t), 2)} m/s`, hidden);
  hideable(bs[1], `${fmt(X(s.t), 2)} m`, hidden);
  if (bs[2]) hideable(bs[2], `${fmt(-s.v0 / s.a, 2)} s（x ＝ ${fmt(X(-s.v0 / s.a), 2)} m）`, hidden);
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t = Math.min(T, state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)));
  last = now;
  if (state.t >= T) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= T) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
$('v0Range').addEventListener('input', (e) => { state.v0 = Number(e.target.value); update(); });
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('areaChk').addEventListener('change', (e) => { state.area = e.target.checked; update(); });
document.querySelectorAll('#presets button').forEach((b) => b.addEventListener('click', () => {
  state.v0 = Number(b.dataset.v); state.a = Number(b.dataset.a); state.t = 0; state.playing = false; update();
}));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('vt-graph', (v, { entered }) => {
  if (entered) {
    const v0 = Number(v.v0), a = Number(v.a), t = Number(v.t);
    if (v.v0 !== null && v.v0 !== '' && Number.isFinite(v0)) state.v0 = v0;
    if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = a;
    state.t = v.t !== null && v.t !== '' && Number.isFinite(t) ? Math.max(0, Math.min(T, t)) : 0;
    state.area = !!v.area;
    state.playing = false;
    if (v.predict !== 'on') { sketchV.clear(); clearX(); }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.xg = v.xg; lesson.vg = v.vg; lesson.ag = v.ag;
  predict.apply(v.predict, entered);
  sketchX.enabled = sketchV.enabled;
  syncX();
  update();
});

'use strict';

/*
 * 運動量の保存と衝突（物理 (1) 運動量）
 * 運動量 p ＝ mv。2つの物体が衝突しても、外から力がはたらかなければ運動量の和は変わらない：
 *   m₁v₁ ＋ m₂v₂ ＝ m₁v₁′ ＋ m₂v₂′
 * はねかえり係数 e ＝ −(v₁′ − v₂′)/(v₁ − v₂) と合わせて、衝突後の速度が決まる：
 *   v₁′ ＝ (m₁v₁ ＋ m₂v₂ − m₂e(v₁ − v₂))/(m₁ ＋ m₂)、v₂′ ＝ (m₁v₁ ＋ m₂v₂ ＋ m₁e(v₁ − v₂))/(m₁ ＋ m₂)
 * 運動エネルギーは e ＝ 1 のときだけ保存され、e ＜ 1 では減る（熱や音になる）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C1 = COLORS.main, C2 = COLORS.red;

const SL = [['m1', 0.5, 4, 0.5, 'm₁', 'kg'], ['v1', -3, 3, 0.5, 'v₁', 'm/s'], ['m2', 0.5, 4, 0.5, 'm₂', 'kg'], ['v2', -3, 3, 0.5, 'v₂', 'm/s'], ['e', 0, 1, 0.1, 'e', '']];
const state = { m1: 1, v1: 2, m2: 1, v2: 0, e: 1, t: 0, playing: false };
const lesson = { answer: 'show', graph: 'show' };
const W = 0.5; // 台車の半分の幅〔m〕

function after() {
  const { m1, m2, v1, v2, e } = state, P = m1 * v1 + m2 * v2;
  return { u1: (P - m2 * e * (v1 - v2)) / (m1 + m2), u2: (P + m1 * e * (v1 - v2)) / (m1 + m2) };
}
// 衝突する時刻（台車 1 は x ＝ −2、台車 2 は x ＝ 2 から）
function tc() {
  const rel = state.v1 - state.v2;
  if (rel <= 0) return Infinity;
  return (4 - 2 * W) / rel;
}
function pos(t) {
  const T = tc();
  if (t <= T) return { x1: -2 + state.v1 * t, x2: 2 + state.v2 * t, v1: state.v1, v2: state.v2, hit: false };
  const { u1, u2 } = after();
  const x1c = -2 + state.v1 * T, x2c = 2 + state.v2 * T;
  return { x1: x1c + u1 * (t - T), x2: x2c + u2 * (t - T), v1: u1, v2: u2, hit: true };
}
const TMAX = 6;

const track = new Plane($('track'), { equal: false, xmin: -8, xmax: 8, ymin: -0.4, ymax: 1.6, pad: { l: 0, r: 0, t: 0, b: 0 } });
const bars = new Plane($('bars'), { equal: false, xmin: 0, xmax: 10, ymin: -1, ymax: 1, pad: { l: 0, r: 0, t: 10, b: 10 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TMAX + 0.2, ymin: -3.5, ymax: 3.5, xStep: 1, yStep: 1, xLabel: 't〔s〕', yLabel: 'v〔m/s〕', pad: { l: 36, r: 10, t: 14, b: 22 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function cart(x, m, color, label, v, show) {
  const h = 0.3 + m * 0.1;
  track.rect(x - W, 0.08, x + W, 0.08 + h, { fill: color, stroke: COLORS.ink, width: 1.5 });
  track.text(`${label} ${fmt(m)} kg`, x, 0.08 + h / 2, { align: 'center', size: 12, bold: true, color: '#fff', bg: false });
  track.circle(x - W * 0.6, 0.05, 5, { px: true, fill: COLORS.ink });
  track.circle(x + W * 0.6, 0.05, 5, { px: true, fill: COLORS.ink });
  if (Math.abs(v) > 0.01) {
    track.vector(x, 0.08 + h + 0.25, x + v * 0.8, 0.08 + h + 0.25, { color, width: 3 });
    if (show) track.text(`${fmt(v, 2)} m/s`, x + v * 0.4, 0.08 + h + 0.25, { dy: -12, align: 'center', size: 12, bold: true, color });
  }
}

function drawTrack() {
  track.begin();
  track.segment(-8, 0, 8, 0, { color: COLORS.ink, width: 2 });
  const p = pos(state.t), show = lesson.answer === 'show' || !p.hit;
  const x1 = Math.max(-7.5, Math.min(7.5, p.x1)), x2 = Math.max(-7.5, Math.min(7.5, p.x2));
  cart(x1, state.m1, C1, 'A', show ? p.v1 : 0, show);
  cart(x2, state.m2, C2, 'B', show ? p.v2 : 0, show);
  if (p.hit && !show) track.text('衝突後の速さは？', 0, 1.4, { align: 'center', size: 14, bold: true, color: COLORS.warm });
}

function drawBars() {
  bars.begin();
  const { m1, m2, v1, v2 } = state, { u1, u2 } = after(), show = lesson.answer === 'show';
  const before = [m1 * v1, m2 * v2], aft = [m1 * u1, m2 * u2];
  const all = [...before, ...aft, before[0] + before[1]];
  const hi = Math.max(0.5, ...all) * 1.2, lo = Math.min(0, ...all) * 1.2 - (hi - Math.min(0, ...all)) * 0.12;
  bars.setView({ ymin: lo, ymax: hi });
  bars.begin();
  bars.segment(0, 0, 10, 0, { color: COLORS.ink, width: 1.5 });
  const col = (x, vals, hidden) => {
    // A・B の棒を積み上げて、和を右に
    bars.rect(x, 0, x + 0.9, vals[0], { fill: 'rgba(31,122,209,0.6)' });
    bars.rect(x + 1, 0, x + 1.9, vals[1], { fill: 'rgba(208,64,43,0.6)' });
    bars.rect(x + 2.3, 0, x + 3.2, vals[0] + vals[1], { fill: 'rgba(138,79,209,0.55)', stroke: COLORS.third, width: 1.5 });
    if (hidden) { bars.rect(x - 0.1, lo, x + 3.3, hi, { fill: 'rgba(243,244,246,0.95)' }); bars.text('？', x + 1.6, (lo + hi) / 2, { align: 'center', size: 22, bold: true, color: COLORS.soft }); return; }
    bars.text(`${fmt(vals[0], 1)}`, x + 0.45, vals[0], { dy: vals[0] >= 0 ? -9 : 9, align: 'center', size: 11, color: C1 });
    bars.text(`${fmt(vals[1], 1)}`, x + 1.45, vals[1], { dy: vals[1] >= 0 ? -9 : 9, align: 'center', size: 11, color: C2 });
    bars.text(`和 ${fmt(vals[0] + vals[1], 1)}`, x + 2.75, vals[0] + vals[1], { dy: vals[0] + vals[1] >= 0 ? -9 : 9, align: 'center', size: 11, bold: true, color: COLORS.third });
  };
  col(0.6, before, false);
  col(5.6, aft, !show);
  bars.text('衝突前', 2.2, lo, { dy: -8, align: 'center', size: 12, bold: true, color: COLORS.soft });
  bars.text('衝突後', 7.2, lo, { dy: -8, align: 'center', size: 12, bold: true, color: COLORS.soft });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const T = Math.min(tc(), state.t);
    const { u1, u2 } = after();
    graph.segment(0, state.v1, T, state.v1, { color: C1, width: 3 });
    graph.segment(0, state.v2, T, state.v2, { color: C2, width: 3 });
    if (state.t > tc() && lesson.answer === 'show') {
      graph.segment(tc(), u1, state.t, u1, { color: C1, width: 3 });
      graph.segment(tc(), u2, state.t, u2, { color: C2, width: 3 });
    }
  }
  sketch.draw();
}

function draw() { drawTrack(); drawBars(); drawGraph(); }
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = SL.map(([k, lo, hi, st, name, u]) => `<div class="slider" data-k="${k}"><span class="name">${name}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>${k === 'v2' ? '<hr style="border:0;border-top:1px solid var(--line);margin:2px 0">' : ''}`).join('');
  $('sliders').querySelectorAll('.slider').forEach((row) => row.querySelector('input').addEventListener('input', (e) => { state[row.dataset.k] = Number(e.target.value); stop(); update(); }));
}

function update() {
  const s = state, { u1, u2 } = after(), hidden = lesson.answer !== 'show';
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL.find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k], 2)} ${def[5]}`;
  }
  document.querySelectorAll('#presets button').forEach((b) => { b.disabled = !!lesson.lock; });
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ ぶつける';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const K0 = 0.5 * s.m1 * s.v1 ** 2 + 0.5 * s.m2 * s.v2 ** 2, K1 = 0.5 * s.m1 * u1 ** 2 + 0.5 * s.m2 * u2 ** 2;
  const hits = Number.isFinite(tc());
  $('readout').innerHTML = hits
    ? `運動量の和：衝突前 ${fmt(s.m1 * s.v1 + s.m2 * s.v2, 2)} kg·m/s<br>衝突後の速度：A <b></b>、B <b></b><br>運動エネルギーの和：${fmt(K0, 2)} J → <b></b>`
    : 'このままでは衝突しない（A が B に追いつかない）。速度を変えよう。';
  if (hits) {
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(u1, 2)} m/s`, hidden);
    hideable(bs[1], `${fmt(u2, 2)} m/s`, hidden);
    hideable(bs[2], `${fmt(K1, 2)} J${K0 - K1 > 1e-6 ? `（${fmt(K0 - K1, 2)} J 減った）` : '（変わらない）'}`, hidden);
  }
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t = Math.min(TMAX, state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)));
  last = now;
  const p = pos(state.t);
  if (state.t >= TMAX || Math.abs(p.x1) > 7.5 || Math.abs(p.x2) > 7.5) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (!state.playing && (state.t >= TMAX || Math.abs(pos(state.t).x1) > 7.5 || Math.abs(pos(state.t).x2) > 7.5)) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
const stop = () => { state.t = 0; state.playing = false; };
$('resetBtn').addEventListener('click', () => { stop(); update(); });
const PRESETS = { swap: { m1: 1, v1: 2, m2: 1, v2: 0, e: 1 }, stick: { m1: 1, v1: 2, m2: 1, v2: 0, e: 0 }, heavy: { m1: 3, v1: 2, m2: 1, v2: 0, e: 1 } };
document.querySelectorAll('#presets button').forEach((b) => b.addEventListener('click', () => { Object.assign(state, PRESETS[b.dataset.p]); stop(); update(); }));
buildSliders();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('momentum-collision', (v, { entered }) => {
  if (entered) {
    for (const k of ['m1', 'v1', 'm2', 'v2', 'e']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    stop();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

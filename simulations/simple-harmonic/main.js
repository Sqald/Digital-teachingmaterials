'use strict';

/*
 * 単振動（物理 (1) 単振動）
 * 等速円運動（半径 A、角速度 ω）を真横から見た影は単振動 x ＝ A sin ωt。周期 T ＝ 2π/ω。
 * ばね振り子：復元力 F ＝ −kx、ω ＝ √(k/m)、T ＝ 2π√(m/k)（振幅によらない）。
 * 単振り子：ふれ角が小さいとき T ＝ 2π√(L/g)（おもりの質量によらない）。
 *   ここでは運動方程式 θ″ ＝ −(g/L) sin θ を数値計算するので、ふれ角が大きいと周期が少し長くなることも見える。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8, TMAX = 10;

const SL = {
  shadow: [['w', 0.5, 4, 0.25, 'ω', '角速度', 'rad/s']],
  spring: [['m', 0.5, 4, 0.5, 'm', 'おもりの質量', 'kg'], ['k', 5, 40, 5, 'k', 'ばね定数', 'N/m'], ['A', 0.05, 0.2, 0.05, 'A', '振幅', 'm']],
  pendulum: [['L', 0.25, 2, 0.25, 'L', '糸の長さ', 'm'], ['th0', 5, 80, 5, 'θ₀', 'はじめのふれ角', '°'], ['mp', 0.1, 1, 0.1, 'm', 'おもりの質量', 'kg']],
};
const state = { mode: 'spring', w: 1.5, m: 1, k: 20, A: 0.1, L: 1, th0: 10, mp: 0.2, t: 0, playing: false, vec: true, hist: [] };
const lesson = { answer: 'show', graph: 'show' };
const scene = new Plane($('scene'), { xmin: -2, xmax: 2.2, ymin: -1.2, ymax: 1.2, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TMAX + 0.2, ymin: -1.2, ymax: 1.2, xStep: 1, xLabel: 't〔s〕', yLabel: 'x', pad: { l: 44, r: 10, t: 14, b: 22 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const omega = () => (state.mode === 'shadow' ? state.w : state.mode === 'spring' ? Math.sqrt(state.k / state.m) : Math.sqrt(g / state.L));
// 単振り子は数値計算（RK4）。th, om は今の角と角速度
const pend = { th: 0, om: 0 };
function pendStep(dt) {
  const f = (th) => -(g / state.L) * Math.sin(th);
  const n = 8, h = dt / n;
  for (let i = 0; i < n; i++) {
    const { th, om } = pend;
    const k1t = om, k1o = f(th);
    const k2t = om + (h / 2) * k1o, k2o = f(th + (h / 2) * k1t);
    const k3t = om + (h / 2) * k2o, k3o = f(th + (h / 2) * k2t);
    const k4t = om + h * k3o, k4o = f(th + h * k3t);
    pend.th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    pend.om += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
  }
}
// 今の変位（グラフの縦軸）と速度
function now() {
  const s = state, t = s.t, w = omega();
  if (s.mode === 'shadow') return { x: Math.sin(w * t), v: w * Math.cos(w * t) };
  if (s.mode === 'spring') return { x: s.A * Math.cos(w * t), v: -s.A * w * Math.sin(w * t) };
  return { x: (pend.th * 180) / Math.PI, v: pend.om };
}
// 大きいふれ角での周期（数値計算：はじめて θ ＝ 0 をこえる時刻 × 4）
function pendPeriod() {
  let th = (state.th0 * Math.PI) / 180, om = 0, t = 0;
  const h = 0.0005;
  while (t < 20) {
    const a = -(g / state.L) * Math.sin(th);
    om += a * h; th += om * h; t += h;
    if (th <= 0) return 4 * t;
  }
  return NaN;
}

function drawScene() {
  const s = state, p = now(), show = lesson.answer === 'show';
  scene.begin();
  if (s.mode === 'shadow') {
    const R = 0.85, cx = -0.6, th = s.w * s.t;
    scene.circle(cx, 0, R, { color: '#c3cad1', width: 2, dash: [5, 4] });
    const px = cx + R * Math.cos(th), py = R * Math.sin(th);
    scene.segment(cx, 0, px, py, { color: COLORS.soft, width: 1.5 });
    scene.segment(px, py, 1.2, py, { color: 'rgba(226,112,58,0.5)', width: 1.5, dash: [4, 3] });
    scene.point(px, py, { r: 8, color: COLORS.main });
    // スクリーンと影
    scene.rect(1.2, -1.1, 1.26, 1.1, { fill: '#d9dee3' });
    scene.point(1.23, py, { r: 9, color: COLORS.warm });
    scene.text('光 →', -1.95, 1.0, { size: 13, color: COLORS.soft });
    scene.text('影（単振動）', 1.3, 1.0, { size: 13, bold: true, color: COLORS.warm });
    if (s.vec) {
      scene.vector(1.23, py, 1.23, py - 0.85 * Math.sin(th) * 0.4, { color: COLORS.red, width: 3 });
    }
  } else if (s.mode === 'spring') {
    const scale = 5; // 1 m を 5 目もりで
    const x = p.x * scale, xb = 0.4 + x;
    scene.rect(-2, -0.5, -1.85, 0.6, { fill: '#9aa5b1' });
    scene.segment(-2, -0.5, 2, -0.5, { color: COLORS.ink, width: 2 });
    // ばね（ジグザグ）
    const x0 = -1.85, x1 = xb - 0.25, n = 14, pts = [[x0, 0]];
    for (let i = 1; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, i % 2 ? 0.15 : -0.15]);
    pts.push([x1, 0]);
    scene.poly(pts, { color: COLORS.ink, width: 2 });
    const hb = 0.25 + s.m * 0.05;
    scene.rect(xb - 0.25, -0.5, xb + 0.25, -0.5 + hb * 2, { fill: COLORS.main, stroke: COLORS.ink, width: 1.5 });
    scene.segment(0.4, -0.7, 0.4, 0.9, { color: COLORS.soft, width: 1, dash: [4, 3] });
    scene.text('つり合いの位置', 0.4, 0.95, { align: 'center', size: 12, color: COLORS.soft });
    if (s.vec) {
      const F = -s.k * p.x;
      if (Math.abs(F) > 0.02) scene.vector(xb, 0.1, xb + F * 0.12, 0.1, { color: COLORS.red, width: 3 });
      if (Math.abs(p.v) > 0.01) scene.vector(xb, -0.15, xb + p.v * 1.5, -0.15, { color: COLORS.second, width: 3 });
    }
    // エネルギーの棒
    const K = 0.5 * s.m * p.v ** 2, U = 0.5 * s.k * p.x ** 2, E = 0.5 * s.k * s.A ** 2;
    if (show) {
      const bx = 1.75, H = 1.4;
      scene.rect(bx, -0.5, bx + 0.12, -0.5 + (K / E) * H, { fill: COLORS.second });
      scene.rect(bx + 0.18, -0.5, bx + 0.3, -0.5 + (U / E) * H, { fill: COLORS.red });
      scene.text('K', bx + 0.06, -0.5, { dy: 10, align: 'center', size: 12, bold: true, color: COLORS.second });
      scene.text('U', bx + 0.24, -0.5, { dy: 10, align: 'center', size: 12, bold: true, color: COLORS.red });
    }
  } else {
    const Ls = 0.9 + s.L * 0.35, th = pend.th;
    const px = Ls * Math.sin(th), py = 1.05 - Ls * Math.cos(th);
    scene.rect(-0.5, 1.05, 0.5, 1.15, { fill: '#9aa5b1' });
    scene.segment(0, 1.05, 0, 1.05 - Ls, { color: COLORS.soft, width: 1, dash: [4, 3] });
    scene.segment(0, 1.05, px, py, { color: COLORS.ink, width: 1.5 });
    scene.circle(px, py, 9 + s.mp * 10, { px: true, fill: COLORS.main, color: COLORS.ink, width: 1.5 });
    if (s.vec) {
      // 重力の接線方向の成分（復元力）
      const F = -s.mp * g * Math.sin(th);
      const ux = Math.cos(th), uy = Math.sin(th);
      if (Math.abs(F) > 0.01) scene.vector(px, py, px + ux * F * 0.25, py + uy * F * 0.25, { color: COLORS.red, width: 3 });
    }
  }
}

function drawGraph() {
  const s = state;
  const amp = s.mode === 'shadow' ? 1 : s.mode === 'spring' ? s.A : s.th0;
  graph.yLabel = s.mode === 'shadow' ? '影の位置' : s.mode === 'spring' ? 'x〔m〕' : 'θ〔°〕';
  graph.setView({ ymin: -amp * 1.25, ymax: amp * 1.25, yStep: s.mode === 'pendulum' ? (amp > 40 ? 20 : amp > 15 ? 10 : 5) : s.mode === 'spring' ? 0.05 : 0.5 });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    graph.poly(s.hist, { color: COLORS.main, width: 2.5 });
    if (s.hist.length) graph.point(...s.hist[s.hist.length - 1], { r: 5, color: COLORS.red });
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, sym, name] of SL[state.mode]) {
    const box = document.createElement('div');
    box.innerHTML = `<div class="label">${name}</div><div class="slider" data-k="${k}"><span class="name">${sym}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span></div>`;
    box.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); reset(); update(); });
    $('sliders').append(box);
  }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show', w = omega();
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k, def = SL[s.mode].find((d) => d[0] === k);
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = `${fmt(s[k], 2)} ${def[6]}`;
  }
  $('vecChk').checked = s.vec;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('graphLabel').textContent = s.mode === 'pendulum' ? 'ふれ角と時刻' : '変位と時刻';
  const T = (2 * Math.PI) / w;
  if (s.mode === 'shadow') {
    $('readout').innerHTML = `t ＝ ${fmt(s.t, 2)} s<br>周期 T ＝ 2π/ω ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(T, 2)} s`, hidden);
    $('hint').textContent = '等速円運動を真横から見た影は、どんな運動？　グラフはどんな形になる？';
  } else if (s.mode === 'spring') {
    $('readout').innerHTML = `t ＝ ${fmt(s.t, 2)} s<br>ω ＝ √(k/m) ＝ ${fmt(w, 2)} rad/s<br>周期 T ＝ 2π√(m/k) ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(T, 2)} s`, hidden);
    $('hint').textContent = '赤い矢印は復元力 F ＝ −kx（つり合いの位置を向く）、緑は速度。質量・ばね定数・振幅を変えると周期は？';
  } else {
    $('readout').innerHTML = `t ＝ ${fmt(s.t, 2)} s<br>小さいふれ角の式 T ＝ 2π√(L/g) ＝ <b></b><br>計算した周期（θ₀ ＝ ${s.th0}°）：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(T, 3)} s`, hidden);
    hideable(bs[1], `${fmt(pendPeriod(), 3)} s`, hidden);
    $('hint').textContent = '糸の長さ・おもりの質量・ふれ角を変えると周期は変わる？　ふれ角が大きいときは？';
  }
  redraw();
}

// ---------- 操作 ----------
function reset() {
  state.t = 0; state.playing = false; state.hist = [];
  pend.th = (state.th0 * Math.PI) / 180; pend.om = 0;
  state.hist.push([0, now().x]);
}
let last = 0;
function loop(t0) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (t0 - last) / 1000));
  last = t0;
  state.t += dt;
  if (state.mode === 'pendulum') pendStep(dt);
  if (state.t <= TMAX) state.hist.push([state.t, now().x]);
  else state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= TMAX) reset();
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('vecChk').addEventListener('change', (e) => { state.vec = e.target.checked; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; buildSliders(); reset(); update(); }));
buildSliders();
reset();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('simple-harmonic', (v, { entered }) => {
  if (entered) {
    if (v.mode && SL[v.mode]) { state.mode = v.mode; buildSliders(); }
    for (const k of ['w', 'm', 'k', 'A', 'L', 'th0', 'mp']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    reset();
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

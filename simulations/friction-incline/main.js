'use strict';

/*
 * 摩擦力と斜面（物理基礎 (1) 様々な力とそのはたらき）
 * 静止摩擦力は、物体が動かないようにつり合う大きさになる（引く力と同じ大きさ）。最大摩擦力 μN をこえるとすべり出し、
 * そのあとは動摩擦力 μ′N（μ′ ＜ μ）がはたらく。
 * 斜面：N ＝ mg cos θ、斜面にそった重力の成分 mg sin θ。tan θ ＞ μ ですべり出す（tan θ₀ ＝ μ：摩擦角）。
 * すべっているときの加速度 a ＝ g(sin θ − μ′cos θ)。水平に引くときは a ＝ (F − μ′mg)/m。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const rad = (d) => (d * Math.PI) / 180;

const state = { mode: 'incline', ang: 0, F: 0, mu: 0.5, muk: 0.3, m: 1, comp: true, playing: false, s: 0, v: 0 };
const lesson = { answer: 'show', graph: 'show' };

// 今の摩擦力と、すべるかどうか
function physics(mode = state.mode, x = mode === 'incline' ? state.ang : state.F) {
  const { mu, muk, m } = state;
  if (mode === 'incline') {
    const th = rad(x), N = m * g * Math.cos(th), down = m * g * Math.sin(th);
    if (down <= mu * N + 1e-9) return { N, f: down, slip: false, a: 0, drive: down };
    return { N, f: muk * N, slip: true, a: g * (Math.sin(th) - muk * Math.cos(th)), drive: down };
  }
  const N = m * g;
  if (x <= mu * N + 1e-9) return { N, f: x, slip: false, a: 0, drive: x };
  return { N, f: muk * N, slip: true, a: (x - muk * N) / m, drive: x };
}
const slipAt = () => (state.mode === 'incline' ? (Math.atan(state.mu) * 180) / Math.PI : state.mu * state.m * g);

const scene = new Plane($('scene'), { xmin: -1, xmax: 15, ymin: -0.5, ymax: 7.5, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 62, ymin: 0, ymax: 12, xStep: 10, xLabel: 'θ〔°〕', yLabel: '摩擦力〔N〕', pad: { l: 40, r: 12, t: 18, b: 26 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function arrow(x, y, dx, dy, color, label, k, opts = {}) {
  if (Math.hypot(dx, dy) * k < 0.05) return;
  scene.vector(x, y, x + dx * k, y + dy * k, { color, width: opts.width || 3.5, dash: opts.dash });
  if (label) scene.text(label, x + dx * k, y + dy * k, { dx: opts.ldx ?? 8, dy: opts.ldy ?? 0, size: 13, bold: true, color });
}

function drawScene() {
  scene.setView(state.mode === 'incline' ? { xmin: -1, xmax: 13, ymin: -0.5, ymax: 9.5 } : { xmin: -1, xmax: 15, ymin: -0.5, ymax: 6 });
  scene.begin();
  const p = physics(), show = lesson.answer === 'show';
  const k = 0.16 / Math.max(0.5, state.m / 1.5); // 1 N あたりの矢印の長さ
  if (state.mode === 'incline') {
    const th = rad(state.ang), L = 10;
    // 斜面：左下 O(1, 0) から右上へ。物体は右上から左下へすべる
    const O = { x: 1, y: 0 }, A = { x: 1 + L * Math.cos(th), y: L * Math.sin(th) };
    scene.poly([[O.x, O.y], [A.x, A.y], [A.x, 0]], { close: true, fill: '#efe6d8', color: COLORS.ink, width: 2 });
    scene.segment(-1, 0, 15, 0, { color: COLORS.ink, width: 2 });
    // 物体の位置（斜面にそって、上の端からの距離 s）
    const u = { x: Math.cos(th), y: Math.sin(th) }, n = { x: -Math.sin(th), y: Math.cos(th) };
    const along = Math.max(0.2, L - 2.2 - state.s);
    const w = 1.6, h = 1.0;
    const B = { x: O.x + u.x * along, y: O.y + u.y * along };
    const corners = [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]) => [B.x + u.x * a + n.x * b, B.y + u.y * a + n.y * b]);
    scene.poly(corners, { close: true, fill: p.slip ? 'rgba(208,64,43,0.8)' : COLORS.main, color: COLORS.ink, width: 2 });
    const C = { x: B.x + u.x * w / 2 + n.x * h / 2, y: B.y + u.y * w / 2 + n.y * h / 2 };
    const mg = state.m * g;
    arrow(C.x, C.y, 0, -mg, COLORS.ink, `mg`, k, { ldy: 8 });
    if (state.comp && state.ang > 0) {
      arrow(C.x, C.y, -u.x * mg * Math.sin(th), -u.y * mg * Math.sin(th), COLORS.soft, 'mg sinθ', k, { width: 2, dash: [5, 4], ldx: -60, ldy: -6 });
      arrow(C.x, C.y, -n.x * mg * Math.cos(th), -n.y * mg * Math.cos(th), COLORS.soft, 'mg cosθ', k, { width: 2, dash: [5, 4], ldy: 10 });
    }
    const Cb = { x: B.x + u.x * w / 2, y: B.y + u.y * w / 2 };
    arrow(Cb.x, Cb.y, n.x * p.N, n.y * p.N, COLORS.second, 'N', k);
    if (show || !p.slip) arrow(Cb.x, Cb.y, u.x * p.f, u.y * p.f, COLORS.red, p.slip ? '動摩擦力' : '静止摩擦力', k, { ldx: 6, ldy: -12 });
    scene.text(`θ ＝ ${state.ang}°`, O.x + 2.2, 0, { dy: -10, size: 14, bold: true });
  } else {
    scene.rect(-1, -0.5, 15, 1, { fill: '#efe6d8' });
    scene.segment(-1, 1, 15, 1, { color: COLORS.ink, width: 2 });
    const x = Math.min(2 + state.s, 9.5), w = 2.2, h = 1.4;
    scene.rect(x, 1, x + w, 1 + h, { fill: p.slip ? 'rgba(208,64,43,0.8)' : COLORS.main, stroke: COLORS.ink, width: 2 });
    const kk = k * 0.7;
    arrow(x + w, 1 + h / 2, state.F, 0, COLORS.warm, `F ＝ ${fmt(state.F)} N`, kk, { ldy: -12, ldx: -20 });
    arrow(x + w / 2, 1 + h / 2, 0, -state.m * g, COLORS.ink, 'mg', kk, { ldy: 8 });
    arrow(x + w / 2, 1, 0, p.N, COLORS.second, 'N', kk);
    if (show || !p.slip) arrow(x, 1.05, -p.f, 0, COLORS.red, p.slip ? '動摩擦力' : '静止摩擦力', kk, { ldx: -40, ldy: 14 });
  }
  scene.text(p.slip ? 'すべっている' : '止まっている', scene.r.xmin, scene.r.ymax, { dx: 10, dy: 16, size: 16, bold: true, color: p.slip ? COLORS.red : COLORS.main });
}

function drawGraph() {
  const inc = state.mode === 'incline';
  const xmax = inc ? 62 : 40;
  const ymax = inc ? state.m * g * 0.75 : state.m * g * 1.1;
  graph.xLabel = inc ? 'θ〔°〕' : 'F〔N〕';
  graph.setView({ xmin: 0, xmax, ymin: 0, ymax, xStep: inc ? 10 : 5, yStep: niceStep(ymax, 6) });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const cur = inc ? state.ang : state.F;
    const f = (x) => physics(state.mode, x).f;
    // 静止摩擦と動摩擦の境目で線を切る
    const x0 = slipAt();
    graph.func(f, { from: 0, to: Math.min(cur, x0), color: COLORS.main, width: 3 });
    if (cur > x0) graph.func(f, { from: x0 + 1e-6, to: cur, color: COLORS.red, width: 3 });
    if (lesson.answer === 'show' && cur > x0) graph.segment(x0, f(x0), x0, f(x0 + 1e-6), { color: COLORS.soft, width: 1.5, dash: [4, 3] });
    graph.point(cur, f(cur), { r: 6, color: physics().slip ? COLORS.red : COLORS.main });
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, inc = s.mode === 'incline', p = physics(), hidden = lesson.answer !== 'show';
  s.muk = Math.min(s.muk, s.mu);
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  $('angRow').hidden = !inc;
  $('FRow').hidden = inc;
  $('angRange').value = s.ang; $('angVal').textContent = `${s.ang}°`;
  $('FRange').value = s.F; $('FVal').textContent = `${fmt(s.F)} N`;
  for (const [k, d] of [['mu', 2], ['muk', 2], ['m', 1]]) {
    $(`${k}Range`).value = s[k];
    $(`${k}Range`).disabled = !!lesson.lock;
    $(`${k}Val`).textContent = fmt(s[k], d) + (k === 'm' ? ' kg' : '');
  }
  $('compChk').checked = s.comp;
  $('compChk').parentElement.hidden = !inc;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : inc ? '▶ 少しずつ傾ける' : '▶ 少しずつ強く引く';
  $('graphLabel').textContent = inc ? '斜面の角度 θ と摩擦力の大きさ' : '引く力 F と摩擦力の大きさ';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const x0 = slipAt();
  $('readout').innerHTML = `垂直抗力 N ＝ ${fmt(p.N, 2)} N<br>摩擦力 ＝ ${fmt(p.f, 2)} N（${p.slip ? '動摩擦力 μ′N' : '静止摩擦力'}）<br>最大摩擦力 μN ＝ ${fmt(s.mu * p.N, 2)} N<br>すべり出す${inc ? '角度' : '力'}：<b></b>${p.slip ? '<br>加速度 a ＝ <b></b>' : ''}`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], inc ? `tan θ₀ ＝ μ より θ₀ ≒ ${fmt(x0, 1)}°` : `μmg ＝ ${fmt(x0, 2)} N`, hidden);
  if (bs[1]) hideable(bs[1], `${fmt(p.a, 2)} m/s²`, hidden);
  $('hint').textContent = inc ? '角度を少しずつ大きくしていくと、どこですべり出す？　質量を変えるとその角度は変わる？'
    : '引く力を大きくしていくと、摩擦力はどう変わる？　すべり出したあとは？';
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const p = physics();
  if (p.slip) {
    // すべったら、そのまま動かす
    state.v += p.a * dt * 2;
    state.s += state.v * dt * 2;
    if (state.s > 7) state.playing = false;
  } else if (state.mode === 'incline') {
    state.ang = Math.min(60, Math.round((state.ang + dt * 6) * 100) / 100);
    if (state.ang >= 60) state.playing = false;
  } else {
    state.F = Math.min(40, Math.round((state.F + dt * 3) * 100) / 100);
    if (state.F >= 40) state.playing = false;
  }
  update();
  if (state.playing) requestAnimationFrame(loop);
}
const intShow = () => { state.ang = Math.round(state.ang); state.F = Math.round(state.F * 2) / 2; };
$('playBtn').addEventListener('click', () => {
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop); else intShow();
  update();
});
const reset = () => { state.ang = 0; state.F = 0; state.s = 0; state.v = 0; state.playing = false; };
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; reset(); update(); }));
$('angRange').addEventListener('input', (e) => { state.ang = Number(e.target.value); state.s = 0; state.v = 0; state.playing = false; update(); });
$('FRange').addEventListener('input', (e) => { state.F = Number(e.target.value); state.s = 0; state.v = 0; state.playing = false; update(); });
$('muRange').addEventListener('input', (e) => { state.mu = Number(e.target.value); state.s = 0; update(); });
$('mukRange').addEventListener('input', (e) => { state.muk = Number(e.target.value); state.mu = Math.max(state.mu, state.muk); update(); });
$('mRange').addEventListener('input', (e) => { state.m = Number(e.target.value); update(); });
$('compChk').addEventListener('change', (e) => { state.comp = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('friction-incline', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    reset();
    for (const k of ['mu', 'muk', 'm', 'ang', 'F']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

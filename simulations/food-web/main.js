'use strict';

/*
 * 食物連鎖と生物の数のつり合い（中3 理2-(7) 自然界のつり合い）
 * 植物（生産者）→ 草食動物 → 肉食動物（消費者）。数はふつう、植物がいちばん多く、上の段ほど少ないピラミッドの形でつり合っている。
 * 草食動物が一時的に増えると、植物が減り肉食動物が増え、やがて草食動物が減って、もとのつり合いにもどっていく。
 * 数の変化は「食べる・食べられる」関係の簡単なモデル（ロトカ・ヴォルテラ型）で計算した。値はめやす。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const EQ = { P: 687.5, H: 62.5, C: 10 };
const state = { P: EQ.P, H: EQ.H, C: EQ.C, t: 0, play: false, hist: [], guess: null, ev: '' };
const lesson = { answer: 'show', graph: 'show', lock: false };
function step(dt) {
  const { P, H, C } = state;
  const dP = 0.8 * P * (1 - P / 1000) - 0.004 * P * H;
  const dH = 0.0016 * P * H - 0.3 * H - 0.08 * H * C;
  const dC = 0.004 * H * C - 0.25 * C;
  state.P = Math.max(1, P + dP * dt); state.H = Math.max(0.1, H + dH * dt); state.C = Math.max(0.05, C + dC * dt);
  state.t += dt;
  state.hist.push([state.t, state.P / EQ.P, state.H / EQ.H, state.C / EQ.C]);
}
const EVENTS = [['herb', '草食動物が急に増える', () => { state.H *= 1.8; }], ['carn', '肉食動物が急に減る', () => { state.C *= 0.4; }], ['plant', '日照りで植物が減る', () => { state.P *= 0.6; }]];

const pc = $('pyr'), pctx = pc.getContext('2d');
function drawPyr() {
  const r = pc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  pc.width = r.width * dpr; pc.height = r.height * dpr;
  const c = pctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.clearRect(0, 0, W, H);
  const rows = [['肉食動物', state.C / EQ.C, '#d0402b', 0.25], ['草食動物', state.H / EQ.H, '#e2b04a', 0.55], ['植物', state.P / EQ.P, '#3f9a2a', 0.95]];
  rows.forEach(([n, k, col, base], i) => {
    const y = H * (0.12 + i * 0.28), w = W * base * Math.min(1.6, k) * 0.8, h = H * 0.22;
    c.fillStyle = col; c.globalAlpha = 0.8; c.fillRect((W - w) / 2, y, w, h); c.globalAlpha = 1;
    c.strokeStyle = '#1f2933'; c.setLineDash([4, 3]); c.strokeRect((W - W * base * 0.8) / 2, y, W * base * 0.8, h); c.setLineDash([]);
    c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, W / 2, y + h / 2);
  });
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.fillText('点線：つり合っているときの量', W / 2, H * 0.97);
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 60, ymin: 0, ymax: 2, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間', yLabel: 'つり合いを 1 とした量' });
const sketch = new Sketch(plane, { onChange: () => drawGraph() });
const predict = predictTools(sketch, { onChange: () => drawGraph() });
function drawGraph() {
  plane.setView({ xmin: 0, xmax: Math.max(60, state.t), ymin: 0, ymax: 2.2, yStep: 0.5 });
  plane.begin(); plane.grid(); plane.axes();
  plane.segment(0, 1, plane.r.xmax, 1, { color: COLORS.soft, width: 1, dash: [4, 4] });
  if (lesson.graph === 'show') {
    const st = Math.max(1, Math.floor(state.hist.length / 600));
    const pts = state.hist.filter((_, i) => i % st === 0);
    [[1, '#3f9a2a', '植物'], [2, '#e2b04a', '草食動物'], [3, '#d0402b', '肉食動物']].forEach(([k, col, n], i) => { plane.poly(pts.map((h) => [h[0], h[k]]), { color: col, width: 2.5 }); plane.text(n, plane.r.xmin, plane.r.ymax, { dx: 170 + i * 80, dy: 12, color: col, bold: true, size: 12 }); });
  }
  sketch.draw();
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  $('events').innerHTML = EVENTS.map(([k, n]) => `<button class="btn" type="button" data-e="${k}" ${lesson.lock ? 'disabled' : ''}>${n}</button>`).join('');
  $('events').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { EVENTS.find((e) => e[0] === b.dataset.e)[2](); state.ev = b.dataset.e; if (!state.play) { state.play = true; last = performance.now(); requestAnimationFrame(tick); } update(); }));
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 時間を進める';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === 'back' ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === 'back' ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = `植物 ${fmt(state.P / EQ.P * 100, 0)}%、草食動物 ${fmt(state.H / EQ.H * 100, 0)}%、肉食動物 ${fmt(state.C / EQ.C * 100, 0)}%（つり合いを 100%）<br><span id="exp"></span>`;
  hideable($('exp'), '草食動物が増える → 食べられる植物が減り、えさが増えた肉食動物が増える → 草食動物が減る → 植物が回復し、肉食動物も減る…をくり返しながら、もとのつり合いにもどっていく', hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  drawPyr(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = 0; i < 10; i++) step(dt * 0.6);
  update();
  requestAnimationFrame(tick);
}
const reset = () => { Object.assign(state, { P: EQ.P, H: EQ.H, C: EQ.C, t: 0, hist: [[0, 1, 1, 1]], play: false }); };
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { drawPyr(); drawGraph(); }).observe(document.querySelector('.sim'));
reset(); update();

window.Steps.init('food-web', (v, { entered }) => {
  if (entered) {
    reset(); state.guess = null;
    if (v.event) { const e = EVENTS.find((x) => x[0] === v.event); if (e) e[2](); }
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

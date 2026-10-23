'use strict';

/*
 * 運動方程式（物理基礎 (1) 様々な力とそのはたらき・運動の法則）
 * ma ＝ F：加速度は力に比例し、質量に反比例する。
 * 2つをつないで引く：m₁a ＝ F − T、m₂a ＝ T（後ろの物体 m₂ をひもで引く）→ a ＝ F/(m₁ ＋ m₂)、T ＝ m₂a。
 * 滑車でつるす：机の上の m₁ と、つるした m₂。m₁a ＝ T、m₂a ＝ m₂g − T → a ＝ m₂g/(m₁ ＋ m₂)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;

const state = { mode: 'single', F: 6, m1: 2, m2: 1, t: 0, playing: false, axis: 'F', recs: [] };
const lesson = { answer: 'show', graph: 'show' };

function solve() {
  const { mode, F, m1, m2 } = state;
  if (mode === 'single') return { a: F / m1, T: null };
  if (mode === 'pull') { const a = F / (m1 + m2); return { a, T: m2 * a }; }
  const a = (m2 * g) / (m1 + m2);
  return { a, T: m1 * a };
}

const scene = new Plane($('scene'), { equal: true, xmin: 0, xmax: 16, ymin: 0, ymax: 7, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 21, ymin: 0, ymax: 12, xStep: 2, yStep: 2, xLabel: 'F〔N〕', yLabel: 'a〔m/s²〕', pad: { l: 40, r: 12, t: 18, b: 26 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function block(x, y, w, h, color, label) {
  scene.rect(x, y, x + w, y + h, { fill: color, stroke: COLORS.ink, width: 2 });
  scene.text(label, x + w / 2, y + h / 2, { align: 'center', size: 15, bold: true, bg: false, color: '#fff' });
}
function force(x1, y1, x2, y2, color, label, below) {
  if (Math.hypot(x2 - x1, y2 - y1) < 0.05) return;
  scene.vector(x1, y1, x2, y2, { color, width: 4, head: 13 });
  const vertical = Math.abs(x2 - x1) < 1e-9;
  if (vertical) scene.text(label, x2, (y1 + y2) / 2, { dx: 10, align: 'left', size: 14, bold: true, color });
  else scene.text(label, (x1 + x2) / 2, (y1 + y2) / 2, { dy: below ? 16 : -14, align: 'center', size: 14, bold: true, color });
}

function drawScene() {
  scene.begin();
  const { mode, F, m1, m2 } = state;
  const { a, T } = solve();
  const ar = scene.r;
  const d = Math.min(0.5 * a * state.t * state.t, 7); // 動いた距離（画面の中だけ）
  const show = lesson.answer === 'show';
  const k = 0.25; // 1 N の矢印の長さ
  const w1 = 1 + m1 * 0.25, h1 = 0.8 + m1 * 0.15, w2 = 1 + m2 * 0.25, h2 = 0.8 + m2 * 0.15;
  if (mode !== 'pulley') {
    scene.rect(ar.xmin, 0, ar.xmax, 1, { fill: '#e8ebef' });
    scene.segment(ar.xmin, 1, ar.xmax, 1, { color: COLORS.ink, width: 2 });
    const x1 = (mode === 'single' ? 2 : 5) + d;
    block(x1, 1, w1, h1, COLORS.main, `${fmt(m1)} kg`);
    force(x1 + w1, 1 + h1 / 2, x1 + w1 + F * k, 1 + h1 / 2, COLORS.red, `F ＝ ${F} N`);
    if (mode === 'pull') {
      const x2 = x1 - 2 - w2;
      block(x2, 1, w2, h2, COLORS.second, `${fmt(m2)} kg`);
      scene.segment(x2 + w2, 1 + h2 / 2, x1, 1 + h1 / 2, { color: COLORS.ink, width: 2 });
      if (show) {
        force(x1, 1 + h1 / 2 + 0.25, x1 - T * k, 1 + h1 / 2 + 0.25, COLORS.third, `T`, true);
        force(x2 + w2, 1 + h2 / 2 + 0.25, x2 + w2 + T * k, 1 + h2 / 2 + 0.25, COLORS.third, `T`, true);
      }
    }
  } else {
    // 机と滑車
    const top = 3.8, edge = 10.5;
    scene.rect(ar.xmin, 0, edge, top, { fill: '#efe6d8', stroke: COLORS.ink, width: 2 });
    scene.circle(edge + 0.35, top + 0.35, 0.35, { fill: '#cfd6dd', color: COLORS.ink, width: 2 });
    const x1 = Math.min(2 + d, edge - w1 - 0.6);
    const yh = Math.max(top - 0.8 - h2 - d, 0.2);
    block(x1, top, w1, h1, COLORS.main, `${fmt(m1)} kg`);
    scene.segment(x1 + w1, top + Math.min(h1 / 2, 0.7), edge + 0.35, top + 0.7, { color: COLORS.ink, width: 2 });
    scene.segment(edge + 0.7, top + 0.35, edge + 0.7, yh + h2, { color: COLORS.ink, width: 2 });
    block(edge + 0.7 - w2 / 2, yh, w2, h2, COLORS.second, `${fmt(m2)} kg`);
    force(edge + 0.7, yh, edge + 0.7, yh - m2 * g * k * 0.4, COLORS.red, `m₂g ＝ ${fmt(m2 * g, 1)} N`, true);
    if (show) {
      force(x1 + w1, top + h1 / 2 + 0.3, x1 + w1 + T * k * 0.4, top + h1 / 2 + 0.3, COLORS.third, 'T');
      force(edge + 1.0, yh + h2, edge + 1.0, yh + h2 + T * k * 0.4, COLORS.third, 'T');
    }
  }
  // 加速度の矢印（右上）
  if (show && a > 0) {
    scene.vector(ar.xmax - 4, ar.ymax - 0.6, ar.xmax - 4 + Math.min(3, a * 0.3), ar.ymax - 0.6, { color: COLORS.warm, width: 3 });
    scene.text(`a ＝ ${fmt(a, 2)} m/s²`, ar.xmax - 4, ar.ymax - 0.6, { dy: 18, size: 13, bold: true, color: COLORS.warm });
  }
}

const MCOLOR = (m) => ['#1f7ad1', '#23885b', '#8a4fd1', '#e2703a', '#d0402b'][Math.round(m * 2 - 1) % 5];
function drawGraph() {
  const byF = state.axis === 'F';
  graph.xLabel = byF ? 'F〔N〕' : '1/m〔1/kg〕';
  const top = Math.max(10, ...state.recs.map((r) => r.a)) * 1.08;
  graph.setView(byF ? { xmin: 0, xmax: 21, xStep: 2 } : { xmin: 0, xmax: 2.1, xStep: 0.2 });
  graph.setView({ ymax: top, yStep: niceStep(top, 6) });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    for (const r of state.recs) {
      const x = byF ? r.F : 1 / r.m;
      graph.point(x, r.a, { r: 6, color: byF ? MCOLOR(r.m) : COLORS.main });
    }
  }
  sketch.draw();
}

function draw() { drawScene(); if (state.mode === 'single') drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, { a, T } = solve(), show = lesson.answer === 'show';
  const single = s.mode === 'single';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#axisSeg button').forEach((b) => b.classList.toggle('active', b.dataset.x === s.axis));
  $('FRow').hidden = s.mode === 'pulley';
  $('m2Row').hidden = single;
  $('m1Name').textContent = single ? 'm' : 'm₁';
  for (const [k, u] of [['F', ' N'], ['m1', ' kg'], ['m2', ' kg']]) {
    $(`${k}Range`).value = s[k];
    $(`${k}Range`).disabled = !!lesson.lock;
    $(`${k}Val`).textContent = fmt(s[k]) + u;
  }
  for (const id of ['recBtn', 'clearBtn', 'axisSeg', 'graphStage', 'graphLabel', 'predictTools']) $(id).hidden = !single || (id === 'predictTools' && lesson.predict === 'off');
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  if (single) $('eq').innerHTML = `<div>${fmt(s.m1)} × a ＝ ${s.F}</div>`;
  else if (s.mode === 'pull') $('eq').innerHTML = `<div>前：${fmt(s.m1)}a ＝ ${s.F} − T</div><div>後ろ：${fmt(s.m2)}a ＝ T</div>`;
  else $('eq').innerHTML = `<div>机の上：${fmt(s.m1)}a ＝ T</div><div>つるした物体：${fmt(s.m2)}a ＝ ${fmt(s.m2)} × 9.8 − T</div>`;
  $('readout').innerHTML = `加速度 a ＝ <b></b>${T !== null ? '<br>ひもの張力 T ＝ <b></b>' : ''}`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(a, 2)} m/s²`, !show);
  if (bs[1]) hideable(bs[1], `${fmt(T, 2)} N`, !show);
  $('hint').textContent = single ? '力 F と質量 m を変えて「記録する」。a と F、a と 1/m はどんな関係？'
    : s.mode === 'pull' ? '2つをまとめて1つの物体と見ると？　張力 T は F より大きい？小さい？'
      : 'つるした物体の重さ m₂g が、2つの物体全体を動かす。T は m₂g より大きい？小さい？';
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t += Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const d = 0.5 * solve().a * state.t * state.t;
  if (d >= 7 || state.t > 6) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (!state.playing && 0.5 * solve().a * state.t * state.t >= 7) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
const stop = () => { state.t = 0; state.playing = false; };
$('resetBtn').addEventListener('click', () => { stop(); update(); });
$('recBtn').addEventListener('click', () => {
  const { a } = solve();
  if (!state.recs.some((r) => r.F === state.F && r.m === state.m1)) state.recs.push({ F: state.F, m: state.m1, a });
  update();
});
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; stop(); update(); }));
document.querySelectorAll('#axisSeg button').forEach((b) => b.addEventListener('click', () => { state.axis = b.dataset.x; update(); }));
for (const k of ['F', 'm1', 'm2']) $(`${k}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); stop(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('newton-second-law', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const k of ['F', 'm1', 'm2']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.axis) state.axis = v.axis;
    if (v.reset) state.recs = [];
    stop();
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  lesson.predict = v.predict;
  predict.apply(v.predict, entered);
  update();
});

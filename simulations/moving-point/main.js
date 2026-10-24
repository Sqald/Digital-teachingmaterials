'use strict';

/*
 * 動点と面積の変化（中2 C(1) 一次関数／中3 C(1) 関数 y=ax²）
 * 図形の辺の上を点が動くとき、できる三角形の面積 y を、出発してからの時間 x の関数として調べる。
 * 辺ごとに式が変わり、グラフは折れ線（一次関数）や放物線（y=ax²）になる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = {
  rect: {
    name: '長方形の周を動く点 P（三角形 ABP）',
    text: '長方形 ABCD（AB＝4 cm、BC＝6 cm）で、点 P は B を出発し、毎秒 1 cm の速さで C・D を通って A まで動きます。x 秒後の △ABP の面積を y cm² とします。',
    pts: { A: [0, 4], B: [0, 0], C: [6, 0], D: [6, 4] },
    xmax: 16, ymax: 14,
    P(x) {
      if (x <= 6) return [x, 0];
      if (x <= 10) return [6, x - 6];
      return [6 - (x - 10), 4];
    },
    tri: (x, P) => [[0, 4], [0, 0], P],
    y(x) { return x <= 6 ? 2 * x : x <= 10 ? 12 : 2 * (16 - x); },
    pieces: [
      ['0 ≦ x ≦ 6（P が BC 上）', 'y ＝ 2x'],
      ['6 ≦ x ≦ 10（P が CD 上）', 'y ＝ 12'],
      ['10 ≦ x ≦ 16（P が DA 上）', 'y ＝ −2x ＋ 32'],
    ],
  },
  square2: {
    name: '正方形の辺を同時に動く2点 P・Q（三角形 APQ）',
    text: '1辺 6 cm の正方形 ABCD で、点 P は A から B へ、点 Q は A から D へ、どちらも毎秒 1 cm の速さで動きます。x 秒後の △APQ の面積を y cm² とします。',
    pts: { A: [0, 6], B: [0, 0], C: [6, 0], D: [6, 6] },
    xmax: 6, ymax: 20,
    P: (x) => [0, 6 - x],
    Q: (x) => [x, 6],
    tri: (x, P, Q) => [[0, 6], P, Q],
    y: (x) => (x * x) / 2,
    pieces: [['0 ≦ x ≦ 6', 'y ＝ ½ x²']],
  },
  rectArea: {
    name: '長方形の辺を動く点 P（三角形 APD）',
    text: '長方形 ABCD（AB＝6 cm、AD＝8 cm）で、点 P は B を出発し、毎秒 2 cm の速さで C を通って D まで動きます。x 秒後の △APD の面積を y cm² とします。',
    pts: { A: [0, 6], B: [0, 0], C: [8, 0], D: [8, 6] },
    xmax: 7, ymax: 28,
    P(x) { return x <= 4 ? [2 * x, 0] : [8, 2 * (x - 4)]; },
    tri: (x, P) => [[0, 6], P, [8, 6]],
    y(x) { return x <= 4 ? 24 : 0.5 * 8 * (6 - 2 * (x - 4)); },
    pieces: [
      ['0 ≦ x ≦ 4（P が BC 上）', 'y ＝ 24'],
      ['4 ≦ x ≦ 7（P が CD 上）', 'y ＝ −8x ＋ 56'],
    ],
  },
};

const state = { preset: 'rect', x: 0, playing: false };
const lesson = { graph: 'show', formulas: 'show', readouts: true };

const pre = () => PRESETS[state.preset];

// ---------- 図形 ----------

const fig = new Plane($('figure'), { xmin: -1.2, xmax: 9.2, ymin: -1.2, ymax: 7.2 });

function drawFigure() {
  const p = pre();
  const { A, B, C, D } = p.pts;
  fig.begin();
  fig.grid();
  fig.poly([A, B, C, D], { close: true, color: COLORS.ink, width: 2.5 });
  for (const [name, q] of Object.entries(p.pts)) {
    fig.text(name, q[0], q[1], { dx: q[0] <= 0 ? -14 : 14, dy: q[1] <= 0 ? 14 : -14, bold: true, align: 'center' });
  }
  const P = p.P(state.x);
  const Q = p.Q ? p.Q(state.x) : null;
  fig.poly(p.tri(state.x, P, Q), { close: true, fill: 'rgba(226,112,58,0.3)', color: COLORS.warm, width: 2 });
  fig.point(P[0], P[1], { r: 8, color: COLORS.red, label: 'P', labelColor: COLORS.red });
  if (Q) fig.point(Q[0], Q[1], { r: 8, color: COLORS.main, label: 'Q', labelColor: COLORS.main });
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 14, xStep: 1, xLabel: 'x〔秒〕', yLabel: 'y〔cm²〕', pad: { l: 36, r: 14, t: 22, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function drawGraph() {
  const p = pre();
  plane.setView({ xmin: 0, xmax: p.xmax + 0.5, ymin: 0, ymax: p.ymax, yStep: p.ymax > 20 ? 4 : 2 });
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show' && state.x > 0) {
    plane.func((x) => p.y(x), { color: COLORS.red, width: 3, from: 0, to: state.x });
  }
  if (lesson.graph === 'show') plane.point(state.x, p.y(state.x), { r: 6, color: COLORS.red });
  sketch.draw();
}

function redraw() { drawFigure(); drawGraph(); }

function update() {
  const p = pre();
  $('presetSel').value = state.preset;
  $('problem').textContent = p.text;
  $('xRange').max = p.xmax;
  $('xRange').value = state.x;
  $('xVal').textContent = `${fmt(state.x, 1)} 秒`;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('readout').innerHTML = `x ＝ ${fmt(state.x, 1)} のとき　y ＝ <b></b>`;
  hideable($('readout').querySelector('b'), `${fmt(p.y(state.x), 2)} cm²`, !lesson.readouts);
  $('pieces').innerHTML = p.pieces.map(([dom]) => `<li>${dom}：<b></b></li>`).join('');
  [...$('pieces').querySelectorAll('b')].forEach((b, i) => hideable(b, p.pieces[i][1].replace(/x/g, '<i>x</i>').replace(/y/g, '<i>y</i>'), lesson.formulas !== 'show'));
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  redraw();
}

// ---------- 操作 ----------

for (const [id, p] of Object.entries(PRESETS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = p.name;
  $('presetSel').append(o);
}
$('presetSel').addEventListener('change', (e) => { state.preset = e.target.value; state.x = 0; sketch.clear(); update(); });
$('xRange').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
$('resetBtn').addEventListener('click', () => { state.x = 0; state.playing = false; update(); });

let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.x = Math.min(pre().xmax, state.x + dt * 1.2);
  if (state.x >= pre().xmax) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.x >= pre().xmax) state.x = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('moving-point', (v, { entered }) => {
  if (entered) {
    if (v.preset) state.preset = v.preset;
    state.x = 0;
    state.playing = false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  $('presetSel').disabled = !!v.presetLock;
  lesson.graph = v.graph;
  lesson.formulas = v.formulas;
  lesson.readouts = !!v.readouts;
  predict.apply(v.predict, entered);
  update();
});

'use strict';

/*
 * 圧力・水圧・浮力（中1 理科 (1) 力のはたらき／中3 (5) 運動とエネルギー「水中の物体にはたらく力」）
 * 圧力〔Pa〕＝ 面を垂直におす力〔N〕÷ 力がはたらく面積〔m²〕。
 * 水圧は深いほど大きい（深さ 1 m ごとに約 10000 Pa。100 g の物体の重さを 1 N とする）。
 * 物体の下の面と上の面の水圧の差が浮力。浮力は水中の部分の体積で決まり、全部しずめると深さに関係ない。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const FACES = {
  large: { w: 6, h: 1.5, S: 0.02, label: '20 cm × 10 cm ＝ 200 cm²' },
  mid: { w: 6, h: 3, S: 0.01, label: '20 cm × 5 cm ＝ 100 cm²' },
  small: { w: 3, h: 6, S: 0.005, label: '10 cm × 5 cm ＝ 50 cm²' },
};
const OBJECTS = {
  al: { name: 'アルミニウム（100 cm³）', W: 2.7, V: 100, H: 5, color: '#aab4bf' },
  fe: { name: '鉄（100 cm³）', W: 7.9, V: 100, H: 5, color: '#6b7682' },
  alHalf: { name: 'アルミニウム（50 cm³）', W: 1.35, V: 50, H: 2.5, color: '#aab4bf' },
};

const state = { mode: 'pressure', face: 'large', count: 1, depth: 0.3, obj: 'al', bdepth: 0 };
const lesson = { answer: 'show', graph: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 12, ymin: -0.5, ymax: 9.5 });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 46, r: 12, t: 22, b: 28 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const pressure = () => (20 * state.count) / FACES[state.face].S;
const show = () => lesson.answer === 'show';

// ---------- 圧力 ----------
function drawPressure() {
  plane.setView({ xmin: 0, xmax: 12, ymin: -0.5, ymax: 9.5 });
  plane.begin();
  const f = FACES[state.face];
  const P = pressure();
  const dent = Math.min(1.5, (P / 4000) * 0.55);
  const cx = 6, x1 = cx - f.w / 2, x2 = cx + f.w / 2;
  const top = 2.6;
  // スポンジ（くぼみ）
  const pts = [[0.8, 0], [0.8, top], [x1 - 1.2, top], [x1 - 0.2, top - dent * 0.9], [x1, top - dent], [x2, top - dent], [x2 + 0.2, top - dent * 0.9], [x2 + 1.2, top], [11.2, top], [11.2, 0]];
  plane.poly(pts, { close: true, fill: '#f6e27a', color: '#c9ad2e', width: 2 });
  for (let x = 1.4; x < 11; x += 0.9) for (let y = 0.4; y < top - 0.3; y += 0.7) plane.circle(x + (y * 3) % 0.4, y, 0.08, { fill: '#d9bf4a' });
  // れんが
  for (let i = 0; i < state.count; i++) {
    const y0 = top - dent + i * f.h;
    plane.rect(x1, y0, x2, y0 + f.h, { fill: '#c0533a', stroke: '#7a2e1e', width: 2 });
  }
  plane.text(`れんが ${state.count} 個（${20 * state.count} N）`, cx, top - dent + state.count * f.h, { dy: -12, align: 'center', bold: true });
  plane.text(`くぼみ`, x2 + 0.4, top - dent / 2, { dx: 8, size: 13, color: '#8a6d00', bold: true });
  // 下向きの力の矢印
  plane.vector(cx, top - dent + state.count * f.h + 1.6, cx, top - dent + state.count * f.h + 0.3, { color: COLORS.red, width: 3 });
}

// ---------- 水圧 ----------
const UNIT = 0.1; // 1 目もり ＝ 10 cm
function drawWater() {
  plane.setView({ xmin: 0, xmax: 12, ymin: -0.5, ymax: 9.5 });
  plane.begin();
  const surf = 8;
  plane.rect(1, 0, 11, surf, { fill: 'rgba(80,160,230,0.25)' });
  plane.poly([[1, 9], [1, 0], [11, 0], [11, 9]], { color: COLORS.ink, width: 3 });
  plane.segment(1, surf, 11, surf, { color: '#3b82c4', width: 2 });
  const s = 2; // 立方体の1辺
  const d = 0.3 + state.depth * 5.2; // 上の面の深さ（目もり）
  const yt = surf - d, yb = yt - s, x1 = 6 - s / 2, x2 = 6 + s / 2;
  plane.rect(x1, yb, x2, yt, { fill: '#fff', stroke: COLORS.ink, width: 2.5 });
  const L = (depthUnits) => depthUnits * UNIT * 10000 / 3000; // 水圧 3000 Pa を 1 目もりの矢印に
  const col = COLORS.main;
  for (let i = 0; i < 3; i++) {
    const x = x1 + (s * (i + 0.5)) / 3;
    const lt = L(d), lb = L(d + s);
    plane.vector(x, yt + lt, x, yt + 0.05, { color: col, width: 2.5, head: 9 });
    plane.vector(x, yb - lb, x, yb - 0.05, { color: COLORS.red, width: 2.5, head: 9 });
  }
  for (let i = 0; i < 3; i++) {
    const y = yt - (s * (i + 0.5)) / 3;
    const l = L(surf - y);
    plane.vector(x1 - l, y, x1 - 0.05, y, { color: COLORS.second, width: 2.2, head: 8 });
    plane.vector(x2 + l, y, x2 + 0.05, y, { color: COLORS.second, width: 2.2, head: 8 });
  }
  // 深さのものさし
  plane.segment(10.4, surf, 10.4, yt, { color: COLORS.soft, width: 1.5, dash: [4, 3] });
  plane.text(`${fmt(d * 10, 0)} cm`, 10.4, (surf + yt) / 2, { dx: -6, align: 'right', size: 13, color: COLORS.soft, bold: true });
  plane.text('水面', 1, surf, { dx: 6, dy: -10, size: 13, color: '#3b82c4', bold: true });
}

// ---------- 浮力 ----------
const SURF = 3.6, CM = 0.32; // 水面の高さ、1 cm を何目もりにするか
const bottomDepth = () => -2 + state.bdepth * 14; // 物体の底の深さ（cm）
function subH() { const o = OBJECTS[state.obj]; return Math.max(0, Math.min(o.H, bottomDepth())); }
const buoy = () => { const o = OBJECTS[state.obj]; return (o.V / 100) * (subH() / o.H) * 1.0; };
const reading = () => OBJECTS[state.obj].W - buoy();

function drawBuoyancy() {
  plane.setView({ xmin: 0, xmax: 12, ymin: -0.5, ymax: 9.5 });
  plane.begin();
  const o = OBJECTS[state.obj];
  // 水そう
  plane.rect(2, 0, 10, SURF, { fill: 'rgba(80,160,230,0.25)' });
  plane.poly([[2, 5.2], [2, 0], [10, 0], [10, 5.2]], { color: COLORS.ink, width: 3 });
  plane.segment(2, SURF, 10, SURF, { color: '#3b82c4', width: 2 });
  // 物体
  const yb = SURF - bottomDepth() * CM;
  const yt = yb + o.H * CM;
  const w = 1.4;
  plane.rect(6 - w / 2, yb, 6 + w / 2, yt, { fill: o.color, stroke: COLORS.ink, width: 2 });
  // ばねばかり
  const top = 9.3;
  const bodyTop = top, bodyBot = Math.max(yt + 1.4, 6.2);
  plane.segment(6, yt, 6, bodyBot - 0.6, { color: COLORS.ink, width: 1.5 });
  plane.rect(5.2, bodyBot, 6.8, Math.min(9.4, bodyBot + 2.6), { fill: '#f1f3f5', stroke: COLORS.ink, width: 2 });
  const sTop = Math.min(9.4, bodyBot + 2.6) - 0.2;
  const ext = reading() / 8 * 1.9; // 目もり（0〜8 N）
  for (let n = 0; n <= 8; n += 1) {
    const y = sTop - 0.15 - (n / 8) * 1.9;
    plane.segment(6.35, y, 6.7, y, { color: COLORS.ink, width: 1 });
    if (n % 2 === 0) plane.text(`${n}`, 6.75, y, { size: 10, color: COLORS.soft, bg: false });
  }
  const py = sTop - 0.15 - ext;
  plane.segment(5.35, py, 6.35, py, { color: COLORS.red, width: 3 });
  plane.segment(6, sTop, 6, py, { color: '#888', width: 1.5 });
  plane.segment(6, bodyBot, 6, py, { color: COLORS.ink, width: 1.5 });
  plane.text(show() ? `${fmt(reading(), 2)} N` : '? N', 5.2, py, { dx: -8, align: 'right', bold: true, color: COLORS.red, size: 15 });
  // 浮力の矢印
  if (buoy() > 0.001) plane.vector(6, yb - 0.1, 6, yb - 0.1 + buoy() * 1.6, { color: COLORS.second, width: 3.5 });
  if (bottomDepth() > 0) plane.text(`水面から ${fmt(bottomDepth(), 1)} cm`, 10, yb, { dx: 6, size: 12, color: COLORS.soft });
}

// ---------- グラフ ----------
function drawGraph() {
  if (state.mode === 'pressure') {
    graph.xLabel = '面積〔cm²〕'; graph.yLabel = '圧力〔Pa〕';
    graph.setView({ xmin: 0, xmax: 220, ymin: 0, ymax: 13000, xStep: 50, yStep: 2000 });
    graph.begin(); graph.grid(); graph.axes();
    const F = 20 * state.count;
    if (lesson.graph === 'show') {
      graph.func((S) => F / (S / 10000), { color: COLORS.main, width: 2.5, from: 30 });
      for (const [id, f] of Object.entries(FACES)) graph.point(f.S * 10000, F / f.S, { r: id === state.face ? 7 : 4, color: id === state.face ? COLORS.red : COLORS.main });
    }
  } else if (state.mode === 'water') {
    graph.xLabel = '深さ〔cm〕'; graph.yLabel = '水圧〔Pa〕';
    graph.setView({ xmin: 0, xmax: 80, ymin: 0, ymax: 9000, xStep: 10, yStep: 1000 });
    graph.begin(); graph.grid(); graph.axes();
    if (lesson.graph === 'show') {
      graph.func((h) => 100 * h, { color: COLORS.main, width: 2.5 });
      const d = (0.3 + state.depth * 5.2) * 10;
      graph.point(d, 100 * d, { r: 6, color: COLORS.main });
      graph.point(d + 20, 100 * (d + 20), { r: 6, color: COLORS.red });
    }
  } else {
    graph.xLabel = '物体の底の深さ〔cm〕'; graph.yLabel = 'ばねばかり〔N〕';
    graph.setView({ xmin: -2, xmax: 12, ymin: 0, ymax: 8.5, xStep: 2, yStep: 1 });
    graph.begin(); graph.grid(); graph.axes();
    const o = OBJECTS[state.obj];
    const f = (h) => o.W - (o.V / 100) * (Math.max(0, Math.min(o.H, h)) / o.H);
    if (lesson.graph === 'show') {
      graph.func(f, { color: COLORS.main, width: 3, to: bottomDepth() });
      graph.point(bottomDepth(), f(bottomDepth()), { r: 6, color: COLORS.red });
    }
  }
  sketch.draw();
}

function draw() {
  if (state.mode === 'pressure') drawPressure();
  else if (state.mode === 'water') drawWater();
  else drawBuoyancy();
  drawGraph();
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('pressureBox').hidden = state.mode !== 'pressure';
  $('depthBox').hidden = state.mode === 'pressure';
  $('objSel').hidden = state.mode !== 'buoyancy';
  $('faceSel').value = state.face;
  $('countRange').value = state.count; $('countVal').textContent = `${state.count} 個`;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  const hidden = !show();
  let html = '';
  const vals = [];
  if (state.mode === 'pressure') {
    const f = FACES[state.face];
    html = `力：${20 * state.count} N　面積：${f.label}（${f.S} m²）<br>圧力 ＝ ${20 * state.count} N ÷ ${f.S} m² ＝ <b></b>`;
    vals.push(`${fmt(pressure(), 0)} Pa`);
    $('note').textContent = 'れんがを置く面を変えると、スポンジのへこみ方はどう変わるかな？';
    $('hint').textContent = '同じ力でも、面積がせまいほど圧力は大きくなります。';
    $('graphLabel').textContent = '面積と圧力（3つの面）';
  } else if (state.mode === 'water') {
    $('depthName').textContent = '深さ';
    $('depthRange').value = state.depth;
    const d = (0.3 + state.depth * 5.2) * 10;
    $('depthVal').textContent = `${fmt(d, 0)} cm`;
    html = `上の面（深さ ${fmt(d, 0)} cm）の水圧 ＝ <b></b><br>下の面（深さ ${fmt(d + 20, 0)} cm）の水圧 ＝ <b></b><br>下からの水圧の方が大きい → 上向きの力（浮力）`;
    vals.push(`${fmt(100 * d, 0)} Pa`, `${fmt(100 * (d + 20), 0)} Pa`);
    $('note').textContent = '矢印の長さは水圧の大きさ。水圧はあらゆる向きからはたらきます。';
    $('hint').textContent = '水圧は水の深さが深いほど大きい。上の面と下の面の水圧の差は、物体を深く沈めても変わらない。';
    $('graphLabel').textContent = '深さと水圧';
  } else {
    const o = OBJECTS[state.obj];
    $('depthName').textContent = '下げる';
    $('depthRange').value = state.bdepth;
    $('objSel').value = state.obj;
    $('depthVal').textContent = `${fmt(Math.max(0, bottomDepth()), 1)} cm`;
    html = `空気中での重さ：${fmt(o.W, 2)} N<br>ばねばかりの値：<b></b><br>浮力 ＝ ${fmt(o.W, 2)} − ばねばかりの値 ＝ <b></b>`;
    vals.push(`${fmt(reading(), 2)} N`, `${fmt(buoy(), 2)} N`);
    $('note').textContent = 'ばねばかりにつるした物体を、水の中に少しずつ下げていきます。';
    $('hint').textContent = '物体が全部水に入ったあとは、深くしても浮力は変わらない。体積が同じなら、重さがちがっても浮力は同じ。';
    $('graphLabel').textContent = '深さとばねばかりの値';
  }
  $('readout').innerHTML = html;
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
  redraw();
}

// ---------- 操作 ----------

for (const [id, o] of Object.entries(OBJECTS)) {
  const op = document.createElement('option');
  op.value = id;
  op.textContent = o.name;
  $('objSel').append(op);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; sketch.clear(); update(); }));
$('faceSel').addEventListener('change', (e) => { state.face = e.target.value; update(); });
$('countRange').addEventListener('input', (e) => { state.count = Number(e.target.value); update(); });
$('depthRange').addEventListener('input', (e) => {
  if (state.mode === 'water') state.depth = Number(e.target.value);
  else state.bdepth = Number(e.target.value);
  update();
});
$('objSel').addEventListener('change', (e) => { state.obj = e.target.value; update(); });

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('pressure-buoyancy', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.reset) { state.bdepth = 0; state.depth = 0.1; }
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

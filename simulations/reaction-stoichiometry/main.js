'use strict';

/*
 * 化学反応の量的関係（化学基礎 (3) 化学反応式）
 * 化学反応式の係数の比 ＝ 反応する物質量〔mol〕の比。一方を増やしていくと、もう一方がすべて反応した（使い切った）ところで
 * 生成物の量は増えなくなる（過不足）。グラフは折れ線になり、折れ曲がる点がちょうど反応する量。
 *   2H₂ ＋ O₂ → 2H₂O
 *   Mg ＋ 2HCl → MgCl₂ ＋ H₂（気体の体積は標準状態で 1 mol ＝ 22.4 L）
 *   CaCO₃ ＋ 2HCl → CaCl₂ ＋ H₂O ＋ CO₂
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const RX = {
  h2o: {
    eq: '2H₂ ＋ O₂ → 2H₂O',
    sp: [['H₂', 2, 'r'], ['O₂', 1, 'r'], ['H₂O', 2, 'p']],
    A: { name: 'H₂', label: '水素', min: 0, max: 8, step: 1, unit: 'mol', toMol: (x) => x },
    B: { name: 'O₂', label: '酸素の物質量', min: 1, max: 4, step: 1, unit: 'mol', toMol: (x) => x, def: 3 },
    out: { label: 'できた水〔mol〕', idx: 2, f: (n) => n, unit: 'mol', ymax: 9 },
    xLabel: 'H₂〔mol〕', def: 4, xs: 1, ys: 1,
    hint: '1 個を 1 mol として表している。酸素 3 mol に水素を加えていくと、水は何 mol まで増える？',
  },
  mg: {
    eq: 'Mg ＋ 2HCl → MgCl₂ ＋ H₂',
    sp: [['Mg', 1, 'r'], ['HCl', 2, 'r'], ['MgCl₂', 1, 'p'], ['H₂', 1, 'p']],
    A: { name: 'Mg', label: 'マグネシウム', min: 0, max: 0.72, step: 0.06, unit: 'g', toMol: (x) => x / 24 },
    B: { name: 'HCl', label: '1.0 mol/L 塩酸の体積', min: 20, max: 60, step: 10, unit: 'mL', toMol: (x) => x / 1000, def: 40 },
    out: { label: '発生した水素〔mL〕（標準状態）', idx: 3, f: (n) => n * 22400, unit: 'mL', ymax: 750 },
    xLabel: 'Mg〔g〕', def: 0.24, xs: 0.12, ys: 100,
    hint: '塩酸の量を決めて、マグネシウムを増やしていく。発生する水素の体積はどこで増えなくなる？',
  },
  caco3: {
    eq: 'CaCO₃ ＋ 2HCl → CaCl₂ ＋ H₂O ＋ CO₂',
    sp: [['CaCO₃', 1, 'r'], ['HCl', 2, 'r'], ['CaCl₂', 1, 'p'], ['H₂O', 1, 'p'], ['CO₂', 1, 'p']],
    A: { name: 'CaCO₃', label: '石灰石（炭酸カルシウム）', min: 0, max: 5, step: 0.25, unit: 'g', toMol: (x) => x / 100 },
    B: { name: 'HCl', label: '2.0 mol/L 塩酸の体積', min: 20, max: 50, step: 10, unit: 'mL', toMol: (x) => (2 * x) / 1000, def: 30 },
    out: { label: '発生した二酸化炭素〔g〕（減った質量）', idx: 4, f: (n) => n * 44, unit: 'g', ymax: 2.4 },
    xLabel: 'CaCO₃〔g〕', def: 1, xs: 1, ys: 0.4,
    hint: '発生した CO₂ は空気中に出ていくので、全体の質量が減る。減った質量はどこで増えなくなる？',
  },
};

const state = { rx: 'mg', a: 0.24, b: 40, recs: [] };
const lesson = { answer: 'show', graph: 'show' };
const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 7, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 48, r: 12, t: 16, b: 26 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function calc(a = state.a) {
  const r = RX[state.rx];
  const nA = r.A.toMol(a), nB = r.B.toMol(state.b);
  const xi = Math.min(nA / r.sp[0][1], nB / r.sp[1][1]);
  const before = [nA, nB, ...r.sp.slice(2).map(() => 0)];
  const change = r.sp.map(([, c, k]) => (k === 'r' ? -c * xi : c * xi));
  const after = before.map((v, i) => Math.max(0, v + change[i]));
  return { nA, nB, xi, before, change, after, out: r.out.f(after[r.out.idx]) };
}

// ---------- 図 ----------
function mol(x, y, kind, r) {
  // 分子のモデル（1 個 ＝ 1 mol）
  const H = (cx, cy) => scene.circle(cx, cy, r * 0.75, { px: true, fill: '#f4f6f8', color: '#5b6672', width: 1 });
  const O = (cx, cy) => scene.circle(cx, cy, r, { px: true, fill: '#e0473a', color: '#5b6672', width: 1 });
  const d = r / scene.sx;
  if (kind === 'H₂') { H(x - d * 0.6, y); H(x + d * 0.6, y); }
  if (kind === 'O₂') { O(x - d * 0.75, y); O(x + d * 0.75, y); }
  if (kind === 'H₂O') { O(x, y); H(x - d * 0.9, y - d * 0.6); H(x + d * 0.9, y - d * 0.6); }
}
function drawScene() {
  scene.begin();
  const c = calc(), r = RX[state.rx], show = lesson.answer === 'show';
  scene.rect(0.4, 0.5, 7.2, 6.4, { stroke: COLORS.soft, width: 1.5, fill: '#fafbfc' });
  scene.rect(8.8, 0.5, 15.6, 6.4, { stroke: COLORS.soft, width: 1.5, fill: '#fafbfc' });
  scene.text('反応前', 3.8, 6.4, { dy: 12, align: 'center', size: 13, bold: true, color: COLORS.soft });
  scene.text('反応後', 12.2, 6.4, { dy: 12, align: 'center', size: 13, bold: true, color: COLORS.soft });
  scene.vector(7.5, 3.4, 8.5, 3.4, { color: COLORS.ink, width: 3 });
  if (state.rx === 'h2o') {
    const place = (list, x0) => list.forEach((k, i) => mol(x0 + (i % 4) * 1.5 + 0.8, 5.6 - Math.floor(i / 4) * 1.1, k, 9));
    place([...Array(Math.round(c.before[0])).fill('H₂'), ...Array(Math.round(c.before[1])).fill('O₂')], 0.6);
    if (show) place([...Array(Math.round(c.after[2])).fill('H₂O'), ...Array(Math.round(c.after[0])).fill('H₂'), ...Array(Math.round(c.after[1])).fill('O₂')], 9);
    else scene.text('？', 12.2, 3.4, { align: 'center', size: 30, bold: true, color: COLORS.soft });
    return;
  }
  // ビーカーと固体（マグネシウムリボン・石灰石）
  const beaker = (x0, acid, solid, gas) => {
    scene.rect(x0 + 0.6, 0.9, x0 + 3.6, 1.0 + acid * 3.5, { fill: 'rgba(80,160,230,0.25)' });
    scene.poly([[x0 + 0.5, 4.8], [x0 + 0.5, 0.8], [x0 + 3.7, 0.8], [x0 + 3.7, 4.8]], { color: COLORS.ink, width: 2 });
    const piece = state.rx === 'mg' ? 0.06 : 0.25;
    const n = Math.round(solid / piece);
    for (let i = 0; i < n; i++) {
      const px = x0 + 0.85 + (i % 6) * 0.48, py = 1.05 + Math.floor(i / 6) * 0.3;
      if (state.rx === 'mg') scene.rect(px, py, px + 0.38, py + 0.1, { fill: '#b8bfc6', stroke: '#5b6672', width: 1 });
      else scene.circle(px + 0.18, py + 0.1, 5, { px: true, fill: '#efeee6', color: '#9a9480', width: 1 });
    }
    if (gas !== null) {
      // 発生した気体（メスシリンダー／出ていく泡）
      const g = gas / r.out.ymax;
      scene.rect(x0 + 4.4, 0.8, x0 + 5.6, 5.8, { stroke: COLORS.ink, width: 1.5 });
      scene.rect(x0 + 4.45, 0.85, x0 + 5.55, 0.85 + Math.min(1, g) * 4.9, { fill: 'rgba(242,176,30,0.45)' });
      scene.text(state.rx === 'mg' ? 'H₂' : 'CO₂', x0 + 5, 5.8, { dy: -10, align: 'center', size: 12, bold: true });
    }
  };
  const acid0 = state.b / r.B.max;
  beaker(0.6, acid0, state.a, null);
  if (show) {
    const left = c.after[1] / r.B.toMol(state.b);
    beaker(9, acid0 * (0.35 + 0.65 * left), c.after[0] / r.A.toMol(1) * 1, c.out);
  } else scene.text('？', 12.2, 3.4, { align: 'center', size: 30, bold: true, color: COLORS.soft });
}

function drawGraph() {
  const r = RX[state.rx];
  graph.xLabel = r.xLabel;
  graph.yLabel = r.out.unit;
  graph.setView({ xmin: 0, xmax: r.A.max * 1.05, ymin: 0, ymax: r.out.ymax, xStep: r.xs, yStep: r.ys });
  graph.begin();
  graph.grid();
  graph.axes({ xFormat: (x) => fmt(x, 2), yFormat: (y) => fmt(y, 2) });
  if (lesson.graph === 'show') {
    if (lesson.answer === 'show') graph.func((x) => calc(x).out, { from: 0, to: r.A.max, color: 'rgba(31,122,209,0.35)', width: 2.5 });
    for (const p of state.recs) graph.point(p[0], p[1], { r: 6, color: COLORS.red });
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, r = RX[s.rx], c = calc(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#rxSeg button').forEach((b) => b.classList.toggle('active', b.dataset.r === s.rx));
  $('eq').textContent = r.eq;
  for (const [key, id, val] of [['A', 'a', s.a], ['B', 'b', s.b]]) {
    const d = r[key], inp = $(`${id}Range`);
    inp.min = d.min; inp.max = d.max; inp.step = d.step; inp.value = val;
    $(`${id}Name`).textContent = d.name;
    $(`${id}Val`).textContent = `${fmt(val, 2)} ${d.unit}`;
  }
  $('aRange').disabled = !!lesson.aLock;
  $('bRange').disabled = !!lesson.bLock;
  $('bLabel').textContent = `${r.B.label}（決めておく量）`;
  $('graphLabel').textContent = `加えた ${r.A.label} と ${r.out.label}`;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const cell = (v) => (Math.abs(v) < 1e-12 ? '0' : fmt(v, 4));
  $('table').innerHTML = `<tr><th></th>${r.sp.map(([n]) => `<th>${n}</th>`).join('')}</tr>
    <tr><td>反応前</td>${c.before.map((v) => `<td>${cell(v)}</td>`).join('')}</tr>
    <tr><td>変化量</td>${c.change.map((v) => `<td>${hidden ? '？' : (v > 0 ? '＋' : '') + cell(v)}</td>`).join('')}</tr>
    <tr><td>反応後</td>${c.after.map((v) => `<td>${hidden ? '？' : cell(v)}</td>`).join('')}</tr>`;
  const lackA = c.nA / r.sp[0][1] < c.nB / r.sp[1][1] - 1e-12, just = Math.abs(c.nA / r.sp[0][1] - c.nB / r.sp[1][1]) < 1e-12;
  $('readout').innerHTML = `${r.out.label}：<b></b><br>過不足：<b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(c.out, 3)} ${r.out.unit}`, hidden);
  hideable(bs[1], just ? 'ちょうど反応した（どちらも残らない）' : lackA ? `${r.A.name} が全部反応し、${r.B.name} が残った` : `${r.B.name} が全部反応し、${r.A.name} が残った`, hidden);
  $('hint').textContent = r.hint;
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#rxSeg button').forEach((b) => b.addEventListener('click', () => {
  state.rx = b.dataset.r; state.a = RX[state.rx].def; state.b = RX[state.rx].B.def; state.recs = []; sketch.clear(); update();
}));
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); state.recs = []; update(); });
$('recBtn').addEventListener('click', () => {
  const c = calc();
  state.recs = state.recs.filter((p) => Math.abs(p[0] - state.a) > 1e-9);
  state.recs.push([state.a, c.out]);
  update();
});
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('reaction-stoichiometry', (v, { entered }) => {
  if (entered) {
    if (v.rx && RX[v.rx]) { state.rx = v.rx; state.a = RX[v.rx].def; state.b = RX[v.rx].B.def; state.recs = []; }
    const a = Number(v.a), b = Number(v.b);
    if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = a;
    if (v.b !== null && v.b !== '' && Number.isFinite(b)) state.b = b;
    if (v.reset) state.recs = [];
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#rxSeg button').forEach((b) => { b.disabled = !!v.rxLock && b.dataset.r !== state.rx; });
  lesson.aLock = !!v.aLock;
  lesson.bLock = !!v.bLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

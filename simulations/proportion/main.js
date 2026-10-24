'use strict';

/*
 * 比例と反比例（中1 C関数）
 * 比例定数 a を変えると、式・対応表・グラフがいっしょに変わる。
 * 表の点を1つずつとっていき、点を細かくすると線になることも確かめられる。
 */

const { Plane, Sketch, draggable, COLORS, fracHTML, fracText, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const RANGES = {
  prop: { min: -5, max: 5, step: 0.5 },
  inv: { min: -12, max: 12, step: 1 },
};
const TABLE_X = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];

const state = {
  mode: 'prop',
  a: 2,
  xStep: 1,
  line: true,
  plotting: null,  // 点を順にとっている途中なら、とった点の数
  tracerX: 2,
  revealed: new Set(), // 表で、隠していたのに開いたマス
};

// 授業の流れで決まる設定
const lesson = {
  table: 'show',   // show | hideY | hide
  graph: 'show',   // show | points | hide
  formula: true,
};

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -7, ymax: 7 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

function f(x) {
  return state.mode === 'prop' ? state.a * x : state.a / x;
}

// 表やグラフで点をとる x の一覧
function plotXs() {
  const xs = [];
  const n = Math.round(6 / state.xStep);
  for (let i = -n; i <= n; i++) {
    const x = Math.round(i * state.xStep * 10) / 10;
    if (state.mode === 'inv' && x === 0) continue;
    xs.push(x);
  }
  return xs;
}

// ---------- 描画 ----------

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();

  if (lesson.graph !== 'hide') {
    const xs = plotXs();
    const shown = state.plotting === null ? xs.length : state.plotting;
    if (lesson.graph === 'show' && state.line && state.plotting === null) {
      if (state.mode === 'prop') plane.func(f, { color: COLORS.main, width: 3.5 });
      else {
        plane.func(f, { color: COLORS.main, width: 3.5, to: -1e-6 });
        plane.func(f, { color: COLORS.main, width: 3.5, from: 1e-6 });
      }
    }
    const r = state.xStep < 0.5 ? 3 : 5;
    xs.slice(0, shown).forEach((x) => {
      const y = f(x);
      if (Number.isFinite(y)) plane.point(x, y, { r, color: COLORS.main });
    });

    // 調べる点（ドラッグできる）
    const tx = state.tracerX;
    const ty = f(tx);
    if (Number.isFinite(ty)) {
      plane.segment(tx, 0, tx, ty, { color: COLORS.red, width: 1.5, dash: [5, 4] });
      plane.segment(0, ty, tx, ty, { color: COLORS.red, width: 1.5, dash: [5, 4] });
      plane.point(tx, ty, {
        r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.15)',
        label: `(${fracText(tx)}, ${fracText(round(ty))})`,
      });
    }
  }

  sketch.draw();
}
const redraw = redrawer(draw);

function round(v) {
  return Math.round(v * 1000) / 1000;
}

function renderFormula() {
  const el = $('formula');
  const a = lesson.formula ? fracHTML(state.a) : '<span class="hidden-box"></span>';
  el.innerHTML = state.mode === 'prop'
    ? `<i>y</i> = ${a === '1' ? '' : a === '−1' ? '−' : a}<i>x</i>`
    : `<i>y</i> = <span class="frac"><span>${a}</span><span><i>x</i></span></span>`;
}

function renderTable() {
  const t = $('table');
  $('tableBox').hidden = lesson.table === 'hide';
  $('tableNote').textContent = lesson.table === 'hideY' ? '（かくれたマスを押すと開きます）' : '';
  t.textContent = '';
  const rx = document.createElement('tr');
  const ry = document.createElement('tr');
  rx.append(th('x'));
  ry.append(th('y'));
  for (const x of TABLE_X) {
    const tdx = document.createElement('td');
    tdx.textContent = fracText(x);
    const tdy = document.createElement('td');
    const y = f(x);
    tdy.innerHTML = Number.isFinite(y) ? fracHTML(round(y), 12) : '×';
    const key = `${state.mode}:${state.a}:${x}`;
    if (lesson.table === 'hideY' && Number.isFinite(y) && !state.revealed.has(key)) {
      tdy.classList.add('hidden', 'reveal');
      tdy.title = '押すと開きます';
      tdy.addEventListener('click', () => { state.revealed.add(key); renderTable(); });
    }
    if (x === state.tracerX) { tdx.classList.add('now'); tdy.classList.add('now'); }
    rx.append(tdx);
    ry.append(tdy);
  }
  t.append(rx, ry);
}

function th(text) {
  const e = document.createElement('th');
  e.textContent = text;
  return e;
}

function renderTracer() {
  const x = state.tracerX;
  const y = f(x);
  $('tracer').innerHTML = Number.isFinite(y)
    ? `x = <b>${fracText(x)}</b> のとき　y = <b>${lesson.table === 'show' || lesson.graph === 'show' ? fracText(round(y)) : '？'}</b>`
    : 'x = 0 のとき、反比例の y の値はありません';
}

function renderControls() {
  const R = RANGES[state.mode];
  const range = $('aRange');
  range.min = R.min;
  range.max = R.max;
  range.step = R.step;
  range.value = state.a;
  $('aVal').innerHTML = fracHTML(state.a);
  // 式を隠すときは、スライダーの位置からも a が分からないように隠す
  $('aSlider').hidden = !lesson.formula;
  $('aNote').hidden = !lesson.formula;
  $('aNote').textContent = state.mode === 'prop'
    ? 'a を変えると、グラフのかたむきが変わります。a が負のときは？'
    : 'a を変えると、双曲線の位置が変わります。xy の値はいつも a になります。';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#stepSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.step) === state.xStep));
  $('lineChk').checked = state.line;
  $('lineChk').disabled = lesson.graph !== 'show';
  $('plotBtn').disabled = lesson.graph === 'hide';
}

function update() {
  renderFormula();
  renderTable();
  renderTracer();
  renderControls();
  redraw();
}

// ---------- 操作 ----------

function setA(v) {
  v = snap(v, RANGES[state.mode].step);
  if (v === 0) v = RANGES[state.mode].step * (state.a < 0 ? -1 : 1); // a = 0 は比例・反比例ではない
  state.a = v;
  update();
}

function setMode(m) {
  if (m === state.mode) return;
  state.mode = m;
  state.a = m === 'prop' ? 2 : 6;
  if (m === 'inv' && state.tracerX === 0) state.tracerX = 1;
  update();
}

$('aRange').addEventListener('input', (e) => setA(Number(e.target.value)));
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('#stepSeg button').forEach((b) => b.addEventListener('click', () => {
  state.xStep = Number(b.dataset.step);
  update();
}));
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; redraw(); });

let plotTimer = 0;
$('plotBtn').addEventListener('click', () => {
  clearInterval(plotTimer);
  const total = plotXs().length;
  state.plotting = 0;
  const ms = Math.max(40, Math.min(300, 4000 / total));
  plotTimer = setInterval(() => {
    state.plotting++;
    if (state.plotting >= total) {
      clearInterval(plotTimer);
      state.plotting = null;
    }
    redraw();
  }, ms);
  redraw();
});

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

$('zoomIn').addEventListener('click', () => { plane.zoom(1 / 1.5); redraw(); });
$('zoomOut').addEventListener('click', () => { plane.zoom(1.5); redraw(); });

draggable(plane, [{
  get: () => ({ x: state.tracerX, y: Number.isFinite(f(state.tracerX)) ? f(state.tracerX) : 0 }),
  set: (x) => {
    let v = snap(x, state.xStep < 1 ? 0.1 : 0.5);
    if (state.mode === 'inv' && Math.abs(v) < 0.1) v = x < 0 ? -0.5 : 0.5;
    state.tracerX = Math.round(v * 10) / 10;
    renderTable();
    renderTracer();
  },
  enabled: () => lesson.graph !== 'hide' && !sketch.enabled,
}], redraw);

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('proportion', (v, { entered }) => {
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    const a = v.a === null || v.a === '' ? NaN : Number(v.a);
    if (v.mode) state.mode = v.mode;
    if (Number.isFinite(a) && a !== 0) state.a = a;
    else if (v.mode) state.a = v.mode === 'prop' ? 2 : 6;
    if (state.mode === 'inv' && state.tracerX === 0) state.tracerX = 1;
    state.revealed.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('aRange').disabled = !!v.aLock;
  $('aSlider').classList.toggle('locked', !!v.aLock);
  lesson.table = v.table;
  lesson.graph = v.graph;
  lesson.formula = !!v.formula;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

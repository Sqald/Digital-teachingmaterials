'use strict';

/*
 * 関数 y = ax²（中3 C関数）
 * a を変えるとグラフの開き方・向きが変わる。グラフ上の2点 P・Q の変化の割合は
 * 一定ではない（a(p+q) になる）ことを、直線の傾きで確かめる。
 */

const { Plane, Sketch, draggable, COLORS, fracHTML, fracText, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const TABLE_X = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

const state = {
  a: 1,
  p: 1,  // 点 P の x 座標
  q: 3,  // 点 Q の x 座標
  graph: true,
  secant: true,
  mirror: false,
  linear: false,
};

const lesson = {
  formula: true,
  table: 'show', // show | hideY | hide
};

const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -3, ymax: 12 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

const f = (x) => state.a * x * x;
const round = (v) => Math.round(v * 1000) / 1000;

// ---------- 描画 ----------

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();

  if (state.linear) plane.func((x) => 2 * x, { color: COLORS.second, width: 2.5, dash: [8, 6] });
  if (state.mirror) plane.func((x) => -f(x), { color: COLORS.soft, width: 2.5, dash: [8, 6] });

  if (state.graph) {
    plane.func(f, { color: COLORS.main, width: 3.5 });
    plane.point(0, 0, { r: 5, color: COLORS.main });
  }

  if (state.secant && state.p !== state.q) {
    const P = { x: state.p, y: f(state.p) };
    const Q = { x: state.q, y: f(state.q) };
    plane.line(P.x, P.y, Q.x, Q.y, { color: COLORS.warm, width: 2.5 });
    plane.segment(P.x, P.y, Q.x, P.y, { color: COLORS.warm, width: 1.5, dash: [5, 4] });
    plane.segment(Q.x, P.y, Q.x, Q.y, { color: COLORS.warm, width: 1.5, dash: [5, 4] });
    plane.point(P.x, P.y, { r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.15)', label: `P(${fracText(P.x)}, ${lesson.formula ? fracText(round(P.y), 16) : '?'})`, align: 'right', dx: -10 });
    plane.point(Q.x, Q.y, { r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.15)', label: `Q(${fracText(Q.x)}, ${lesson.formula ? fracText(round(Q.y), 16) : '?'})` });
  }

  sketch.draw();
}
const redraw = redrawer(draw);

function aTerm(a) {
  if (a === 1) return '';
  if (a === -1) return '−';
  return fracHTML(a);
}

function renderFormula() {
  $('formula').innerHTML = lesson.formula
    ? `<i>y</i> = ${aTerm(state.a)}<i>x</i><sup>2</sup>`
    : '<i>y</i> = <span class="hidden-box"></span><i>x</i><sup>2</sup>';
  $('aSlider').hidden = !lesson.formula;
  $('aRange').value = state.a;
  $('aVal').innerHTML = fracHTML(state.a);
}

function renderRate() {
  const el = $('rate');
  if (!state.secant) { el.textContent = ''; el.hidden = true; return; }
  el.hidden = false;
  if (state.p === state.q) { el.textContent = 'P と Q を別の場所にしてください'; return; }
  const x1 = Math.min(state.p, state.q);
  const x2 = Math.max(state.p, state.q);
  const dx = x2 - x1;
  const dy = round(f(x2) - f(x1));
  const rate = round(dy / dx);
  el.innerHTML = lesson.formula
    ? `x が ${fracText(x1)} から ${fracText(x2)} まで増加するとき<br>変化の割合 ＝ <span class="frac"><span>${fracText(dy, 16)}</span><span>${fracText(dx)}</span></span> ＝ <b>${fracHTML(rate, 16)}</b>`
    : `x が ${fracText(x1)} から ${fracText(x2)} まで増加するとき<br>変化の割合 ＝ <b>？</b>`;
}

function renderTable() {
  $('tableBox').hidden = lesson.table === 'hide';
  $('tableNote').textContent = lesson.table === 'hideY' ? '（かくれたマスを押すと開きます）' : '';
  const t = $('table');
  t.textContent = '';
  const rows = [['x', (x) => fracText(x)], ['y', (x) => fracHTML(round(f(x)), 16)]];
  if (state.linear) rows.push(['2x', (x) => fracText(2 * x)]);
  rows.forEach(([name, val], ri) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = name === '2x' ? 'y=2x' : name;
    tr.append(th);
    for (const x of TABLE_X) {
      const td = document.createElement('td');
      td.innerHTML = val(x);
      if (ri === 1 && lesson.table === 'hideY') {
        td.classList.add('hidden', 'reveal');
        td.title = '押すと開きます';
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      }
      tr.append(td);
    }
    t.append(tr);
  });
}

function renderLegend() {
  const items = [];
  if (state.graph) items.push(`<span><i style="border-color:${COLORS.main}"></i>y = ax²</span>`);
  if (state.mirror) items.push(`<span><i style="border-color:${COLORS.soft};border-top-style:dashed"></i>y = −ax²</span>`);
  if (state.linear) items.push(`<span><i style="border-color:${COLORS.second};border-top-style:dashed"></i>y = 2x</span>`);
  if (state.secant) items.push(`<span><i style="border-color:${COLORS.warm}"></i>P と Q を通る直線（傾き＝変化の割合）</span>`);
  if (sketch.strokes.length) items.push(`<span><i style="border-color:${COLORS.predict};border-top-style:dashed"></i>予想</span>`);
  $('legend').innerHTML = items.join('');
}

function update() {
  renderFormula();
  renderRate();
  renderTable();
  renderLegend();
  $('graphChk').checked = state.graph;
  $('secantChk').checked = state.secant;
  $('mirrorChk').checked = state.mirror;
  $('linearChk').checked = state.linear;
  redraw();
}

// ---------- 操作 ----------

$('aRange').addEventListener('input', (e) => {
  state.a = Number(e.target.value);
  if (state.a === 0) state.a = 0.25; // a = 0 は y = ax² の関数にならない
  update();
});
$('graphChk').addEventListener('change', (e) => { state.graph = e.target.checked; update(); });
$('secantChk').addEventListener('change', (e) => { state.secant = e.target.checked; update(); });
$('mirrorChk').addEventListener('change', (e) => { state.mirror = e.target.checked; update(); });
$('linearChk').addEventListener('change', (e) => { state.linear = e.target.checked; update(); });

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => { sketch.clear(); renderLegend(); });
$('zoomIn').addEventListener('click', () => { plane.zoom(1 / 1.5, 0, 0); redraw(); });
$('zoomOut').addEventListener('click', () => { plane.zoom(1.5, 0, 0); redraw(); });

function handle(key) {
  return {
    get: () => ({ x: state[key], y: f(state[key]) }),
    set: (x) => { state[key] = snap(Math.max(-6, Math.min(6, x)), 0.5); renderRate(); },
    enabled: () => state.secant && !sketch.enabled,
  };
}
draggable(plane, [handle('p'), handle('q')], redraw);
$('plane').addEventListener('pointerup', () => renderLegend());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('quadratic-ax2', (v, { entered }) => {
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    const a = v.a === null || v.a === '' ? NaN : Number(v.a);
    if (Number.isFinite(a) && a !== 0) state.a = a;
    state.graph = v.graph !== 'hide';
    state.secant = !!v.secant;
    state.linear = !!v.compareLinear;
    state.mirror = false;
  }
  $('aRange').disabled = !!v.aLock;
  $('graphChk').disabled = v.graph === 'hide';
  if (v.graph === 'hide') state.graph = false;
  lesson.formula = !!v.formula;
  lesson.table = v.table;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

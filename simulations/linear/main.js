'use strict';

/*
 * 一次関数 y = ax + b（中2 C関数）
 * a・b のスライダーで直線を動かす／2点をドラッグして直線を決め、式を求める。
 * 変化の割合を「x の増加量・y の増加量」の三角形で見せる。
 */

const { Plane, Sketch, draggable, COLORS, fracHTML, fracText, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = {
  mode: 'slider',
  a: 2,
  b: 1,
  A: { x: -2, y: -1 },
  B: { x: 2, y: 3 },
  run: 1,
  tri: true,
  intercept: true,
  prop: false,
};

const lesson = {
  formula: true,
  table: 'show', // show | hideY | hide
};

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -7, ymax: 7 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

// 2点モードのときは2点から a・b を求める（x が同じなら直線は一次関数にならない）
function line() {
  if (state.mode === 'points') {
    const dx = state.B.x - state.A.x;
    if (dx === 0) return null;
    const a = (state.B.y - state.A.y) / dx;
    return { a, b: state.A.y - a * state.A.x };
  }
  return { a: state.a, b: state.b };
}

function round(v) {
  return Math.round(v * 1000) / 1000;
}

// ---------- 描画 ----------

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const L = line();

  if (state.prop && L) {
    plane.func((x) => L.a * x, { color: COLORS.soft, width: 2, dash: [8, 6] });
  }

  if (L) {
    plane.func((x) => L.a * x + L.b, { color: COLORS.main, width: 3.5 });

    // 変化の割合の三角形：直線上の点から x を run だけ増やす
    if (state.tri) {
      const x0 = state.mode === 'points' ? state.A.x : 0;
      const x1 = x0 + state.run;
      const y0 = L.a * x0 + L.b;
      const y1 = L.a * x1 + L.b;
      plane.segment(x0, y0, x1, y0, { color: COLORS.warm, width: 3 });
      plane.segment(x1, y0, x1, y1, { color: COLORS.second, width: 3 });
      plane.text(`+${state.run}`, (x0 + x1) / 2, y0, { color: COLORS.warm, bold: true, align: 'center', dy: L.a >= 0 ? 14 : -14, size: 15 });
      if (lesson.formula) {
        const dy = round(y1 - y0);
        plane.text(`${dy >= 0 ? '+' : ''}${fracText(dy)}`, x1, (y0 + y1) / 2, { color: COLORS.second, bold: true, dx: 8, size: 15 });
      }
    }
    if (state.intercept) {
      plane.point(0, L.b, { r: 7, color: COLORS.red, label: lesson.formula ? `切片 ${fracText(round(L.b))}` : '切片', align: 'right', dx: -10, dy: L.a >= 0 ? -4 : 20 });
    }
  } else {
    plane.line(state.A.x, state.A.y, state.B.x, state.B.y, { color: COLORS.soft, width: 3, dash: [6, 5] });
  }

  if (state.mode === 'points') {
    plane.point(state.A.x, state.A.y, { r: 9, color: COLORS.third, halo: 'rgba(138,79,209,0.15)', label: `A(${fracText(state.A.x)}, ${fracText(state.A.y)})`, align: 'right', dx: -10 });
    plane.point(state.B.x, state.B.y, { r: 9, color: COLORS.third, halo: 'rgba(138,79,209,0.15)', label: `B(${fracText(state.B.x)}, ${fracText(state.B.y)})` });
  }

  sketch.draw();
}
const redraw = redrawer(draw);

function signed(v, html) {
  const s = html ? fracHTML(Math.abs(v), 12) : fracText(Math.abs(v), 12);
  return v < 0 ? ` − ${s}` : ` + ${s}`;
}

function renderFormula() {
  const L = line();
  const el = $('formula');
  if (!lesson.formula) {
    el.innerHTML = '<i>y</i> = <span class="hidden-box"></span><i>x</i> + <span class="hidden-box"></span>';
    return;
  }
  if (!L) {
    el.innerHTML = `<i>x</i> = ${fracHTML(state.A.x)}　（一次関数ではない）`;
    return;
  }
  const a = round(L.a);
  const b = round(L.b);
  let ax;
  if (a === 0) ax = '';
  else if (a === 1) ax = '<i>x</i>';
  else if (a === -1) ax = '−<i>x</i>';
  else ax = `${fracHTML(a, 12)}<i>x</i>`;
  let s = `<i>y</i> = ${ax}`;
  if (a === 0) s += fracHTML(b, 12);
  else if (b !== 0) s += signed(b, true);
  el.innerHTML = s;
}

function renderRate() {
  const L = line();
  if (!L) { $('rate').textContent = 'x の値が同じ2点を通る直線は、一次関数のグラフになりません'; return; }
  if (!lesson.formula) { $('rate').innerHTML = '変化の割合 ＝ <b>？</b>'; return; }
  const dy = round(L.a * state.run);
  $('rate').innerHTML = `変化の割合 ＝ <span class="frac"><span>y の増加量</span><span>x の増加量</span></span> ＝ <span class="frac"><span>${fracText(dy, 12)}</span><span>${state.run}</span></span> ＝ <b>${fracHTML(round(L.a), 12)}</b>`;
}

function renderTable() {
  $('tableBox').hidden = lesson.table === 'hide';
  const L = line();
  const t = $('table');
  t.textContent = '';
  const rx = document.createElement('tr');
  const ry = document.createElement('tr');
  rx.innerHTML = '<th>x</th>';
  ry.innerHTML = '<th>y</th>';
  for (let x = -3; x <= 3; x++) {
    const tdx = document.createElement('td');
    tdx.textContent = fracText(x);
    const tdy = document.createElement('td');
    if (L) tdy.innerHTML = fracHTML(round(L.a * x + L.b), 12);
    else tdy.textContent = '−';
    if (lesson.table === 'hideY') {
      tdy.classList.add('hidden', 'reveal');
      tdy.title = '押すと開きます';
      tdy.addEventListener('click', () => tdy.classList.remove('hidden', 'reveal'));
    }
    rx.append(tdx);
    ry.append(tdy);
  }
  t.append(rx, ry);
}

function renderControls() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#runSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.run) === state.run));
  $('sliders').hidden = state.mode !== 'slider' || !lesson.formula;
  $('pointsNote').hidden = state.mode !== 'points';
  $('aRange').value = state.a;
  $('bRange').value = state.b;
  $('aVal').innerHTML = fracHTML(state.a);
  $('bVal').innerHTML = fracHTML(state.b);
  $('triChk').checked = state.tri;
  $('interceptChk').checked = state.intercept;
  $('propChk').checked = state.prop;
  $('runRow').hidden = !state.tri;
  $('stageNote').textContent = state.mode === 'points'
    ? '点 A・B は格子点にくっつきます。'
    : 'b を変えると、直線は上下に平行移動します。a を変えると傾きが変わります。';
}

function update() {
  renderFormula();
  renderRate();
  renderTable();
  renderControls();
  redraw();
}

// ---------- 操作 ----------

$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode;
  update();
}));
document.querySelectorAll('#runSeg button').forEach((b) => b.addEventListener('click', () => {
  state.run = Number(b.dataset.run);
  update();
}));
$('triChk').addEventListener('change', (e) => { state.tri = e.target.checked; update(); });
$('interceptChk').addEventListener('change', (e) => { state.intercept = e.target.checked; update(); });
$('propChk').addEventListener('change', (e) => { state.prop = e.target.checked; update(); });

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());
$('zoomIn').addEventListener('click', () => { plane.zoom(1 / 1.5); redraw(); });
$('zoomOut').addEventListener('click', () => { plane.zoom(1.5); redraw(); });

function pointHandle(P) {
  return {
    get: () => P,
    set: (x, y) => { P.x = snap(x, 1); P.y = snap(y, 1); update(); },
    enabled: () => state.mode === 'points' && !sketch.enabled,
  };
}
draggable(plane, [pointHandle(state.A), pointHandle(state.B)], redraw);

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('linear', (v, { entered }) => {
  if (entered) {
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    if (v.mode) state.mode = v.mode;
    const a = v.a === null || v.a === '' ? NaN : Number(v.a);
    const b = v.b === null || v.b === '' ? NaN : Number(v.b);
    if (Number.isFinite(a)) state.a = a;
    if (Number.isFinite(b)) state.b = b;
    if (v.triangle !== undefined) state.tri = !!v.triangle;
    state.prop = !!v.showProp;
  }
  document.querySelectorAll('#modeSeg button').forEach((btn) => { btn.disabled = !!v.mode && !!v.modeLock && btn.dataset.mode !== v.mode; });
  $('aRange').disabled = !!v.lock;
  $('bRange').disabled = !!v.lock;
  lesson.formula = !!v.formula;
  lesson.table = v.table;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

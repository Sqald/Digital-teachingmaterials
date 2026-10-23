'use strict';

/*
 * 連立方程式と2つの直線の交点（中2 A(2)・C(1)）
 * 二元一次方程式 ax ＋ by ＝ c の解を座標とする点は直線上に並ぶ。
 * 2つの直線の交点の座標が、連立方程式の解になる。平行なら解はない。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fracHTML, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = {
  p1: { name: 'x＋y＝5、x−y＝1', v: [1, 1, 5, 1, -1, 1] },
  p2: { name: '2x＋y＝7、x−y＝2', v: [2, 1, 7, 1, -1, 2] },
  p3: { name: 'x＋2y＝4、3x−y＝5', v: [1, 2, 4, 3, -1, 5] },
  p4: { name: 'y＝2x＋1 と y＝−x＋4（−2x＋y＝1、x＋y＝4）', v: [-2, 1, 1, 1, 1, 4] },
  p5: { name: 'x＋2y＝4、2x＋4y＝4（平行）', v: [1, 2, 4, 2, 4, 4] },
  p6: { name: 'x＋y＝3、2x＋2y＝6（同じ直線）', v: [1, 1, 3, 2, 2, 6] },
};
const KEYS = ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'];

const state = { preset: 'p1', a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1, points: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -6, xmax: 8, ymin: -5, ymax: 8 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function solve() {
  const { a1, b1, c1, a2, b2, c2 } = state;
  const D = a1 * b2 - a2 * b1;
  if (D === 0) {
    // 平行か、同じ直線か
    const same = a1 * c2 === a2 * c1 && b1 * c2 === b2 * c1;
    return { kind: same ? 'same' : 'parallel' };
  }
  return { kind: 'one', x: (c1 * b2 - c2 * b1) / D, y: (a1 * c2 - a2 * c1) / D };
}

function drawLine(a, b, c, color) {
  if (a === 0 && b === 0) return;
  if (b === 0) plane.segment(c / a, plane.r.ymin, c / a, plane.r.ymax, { color, width: 3 });
  else plane.func((x) => (c - a * x) / b, { color, width: 3 });
}

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const { a1, b1, c1, a2, b2, c2 } = state;
  drawLine(a1, b1, c1, COLORS.main);
  drawLine(a2, b2, c2, COLORS.second);
  if (state.points && b1 !== 0) {
    for (let x = Math.ceil(plane.r.xmin); x <= plane.r.xmax; x++) {
      const y = (c1 - a1 * x) / b1;
      plane.point(x, y, { r: 4.5, color: COLORS.main });
    }
  }
  const s = solve();
  if (s.kind === 'one' && lesson.answer === 'show') {
    plane.point(s.x, s.y, { r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.18)', label: `(${fracText(round(s.x), 12)}, ${fracText(round(s.y), 12)})` });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

const round = (v) => Math.round(v * 1e6) / 1e6;

// y ＝ … の形
function slopeForm(a, b, c) {
  if (b === 0) return a === 0 ? '（式になっていません）' : `<i>x</i> ＝ ${fracHTML(round(c / a), 12)}`;
  const m = round(-a / b), k = round(c / b);
  let s = '<i>y</i> ＝ ';
  if (m === 0) return s + fracHTML(k, 12);
  s += m === 1 ? '' : m === -1 ? '−' : fracHTML(m, 12);
  s += '<i>x</i>';
  if (k > 0) s += ` ＋ ${fracHTML(k, 12)}`;
  if (k < 0) s += ` − ${fracHTML(-k, 12)}`;
  return s;
}

function update() {
  $('presetSel').value = state.preset;
  document.querySelectorAll('.eq input').forEach((inp) => { if (document.activeElement !== inp) inp.value = state[inp.dataset.k]; });
  $('pointsChk').checked = state.points;
  const { a1, b1, c1, a2, b2, c2 } = state;
  $('forms').innerHTML = `<span style="color:#1f7ad1">①</span> ${slopeForm(a1, b1, c1)}<br><span style="color:#23885b">②</span> ${slopeForm(a2, b2, c2)}`;
  const s = solve();
  const hidden = lesson.answer !== 'show';
  if (s.kind === 'one') {
    $('answer').innerHTML = '連立方程式の解：<b></b>';
    hideable($('answer').querySelector('b'), `<i>x</i> ＝ ${fracHTML(round(s.x), 12)}、<i>y</i> ＝ ${fracHTML(round(s.y), 12)}`, hidden);
    $('hint').textContent = hidden ? '2つの直線の交点の座標を読みとろう。' : '交点の座標は、2つの方程式のどちらにもあてはまる x・y の値の組です。';
  } else if (s.kind === 'parallel') {
    $('answer').innerHTML = '連立方程式の解：<b></b>';
    hideable($('answer').querySelector('b'), 'ない', hidden);
    $('hint').textContent = '2つの直線の傾きが等しく、切片がちがうと平行になります。交点がないので、解はありません。';
  } else {
    $('answer').innerHTML = '連立方程式の解：<b></b>';
    hideable($('answer').querySelector('b'), '無数にある', hidden);
    $('hint').textContent = '2つの式が同じ直線を表しています。直線上のどの点の座標も解になります。';
  }
  redraw();
}

// ---------- 操作 ----------

for (const [id, p] of Object.entries(PRESETS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = p.name;
  $('presetSel').append(o);
}
const custom = document.createElement('option');
custom.value = 'custom';
custom.textContent = '自分で入力';
$('presetSel').append(custom);

function loadPreset(id) {
  if (!PRESETS[id]) return;
  state.preset = id;
  KEYS.forEach((k, i) => { state[k] = PRESETS[id].v[i]; });
}
$('presetSel').addEventListener('change', (e) => { if (e.target.value !== 'custom') loadPreset(e.target.value); else state.preset = 'custom'; sketch.clear(); update(); });
document.querySelectorAll('.eq input').forEach((inp) => inp.addEventListener('input', () => {
  const v = Math.round(Number(inp.value));
  if (!Number.isFinite(v)) return;
  state[inp.dataset.k] = Math.max(Number(inp.min), Math.min(Number(inp.max), v));
  state.preset = 'custom';
  update();
}));
$('pointsChk').addEventListener('change', (e) => { state.points = e.target.checked; update(); });
$('zoomIn').addEventListener('click', () => { plane.zoom(1 / 1.5, 1, 1.5); redraw(); });
$('zoomOut').addEventListener('click', () => { plane.zoom(1.5, 1, 1.5); redraw(); });

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('simultaneous-lines', (v, { entered }) => {
  if (entered) {
    if (v.preset) loadPreset(v.preset);
    state.points = !!v.intPoints;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  $('presetSel').disabled = !!v.lock;
  document.querySelectorAll('.eq input').forEach((inp) => { inp.disabled = !!v.lock; });
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

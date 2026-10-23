'use strict';

/*
 * 二次関数のグラフ（数学Ⅰ (3) 二次関数）
 * y ＝ a(x − p)² ＋ q のグラフは、y ＝ ax² のグラフを x 軸方向に p、y 軸方向に q だけ平行移動した放物線。
 * 頂点 (p, q)、軸 x ＝ p。一般形 y ＝ ax² ＋ bx ＋ c は平方完成すると
 *   y ＝ a(x ＋ b/2a)² − (b² − 4ac)/4a
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, fracHTML, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { mode: 'vertex', a: 1, p: 2, q: -1, b: -4, c: 3, base: true };
const lesson = { answer: 'show', graph: 'show' };

const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -8, ymax: 8 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const X = '<i>x</i>', Y = '<i>y</i>';
const F = (v) => fracHTML(v, 8);

// いまの式の a, p, q と a, b, c
function coeffs() {
  if (state.mode === 'vertex') {
    const { a, p, q } = state;
    return { a, p, q, b: -2 * a * p, c: a * p * p + q };
  }
  const { a, b, c } = state;
  const p = -b / (2 * a);
  return { a, b, c, p, q: c - (b * b) / (4 * a) };
}

function aPart(a) { return a === 1 ? '' : a === -1 ? '−' : F(a); }
function vertexForm({ a, p, q }) {
  const inner = Math.abs(p) < 1e-12 ? X : `(${X} ${p > 0 ? '−' : '＋'} ${F(Math.abs(p))})`;
  const qq = Math.abs(q) < 1e-12 ? '' : ` ${q > 0 ? '＋' : '−'} ${F(Math.abs(q))}`;
  return `${Y} ＝ ${aPart(a)}${inner}<sup>2</sup>${qq}`;
}
function generalForm({ a, b, c }) {
  const bb = Math.abs(b) < 1e-12 ? '' : ` ${b > 0 ? '＋' : '−'} ${Math.abs(b) === 1 ? '' : F(Math.abs(b))}${X}`;
  const cc = Math.abs(c) < 1e-12 ? '' : ` ${c > 0 ? '＋' : '−'} ${F(Math.abs(c))}`;
  return `${Y} ＝ ${aPart(a)}${X}<sup>2</sup>${bb}${cc}`;
}

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const k = coeffs();
  const show = lesson.graph === 'show';
  if (state.base && show) {
    plane.func((x) => k.a * x * x, { color: COLORS.soft, width: 2, dash: [6, 5] });
    if (Math.hypot(k.p, k.q) > 0.3) plane.vector(0, 0, k.p, k.q, { color: COLORS.third, width: 2.5 });
  }
  if (show) {
    plane.segment(k.p, plane.r.ymin, k.p, plane.r.ymax, { color: COLORS.second, width: 1.5, dash: [5, 4] });
    plane.func((x) => k.a * (x - k.p) ** 2 + k.q, { color: COLORS.main, width: 3.5 });
    const label = lesson.answer === 'show' ? `頂点 (${fmt(k.p, 2)}, ${fmt(k.q, 2)})` : '頂点';
    plane.point(k.p, k.q, { r: 7, color: COLORS.red, label, labelColor: COLORS.red, dy: k.a > 0 ? 22 : -10 });
    if (lesson.answer === 'show') plane.point(0, k.c, { r: 4.5, color: COLORS.main, label: `y 切片 ${fmt(k.c, 2)}`, dx: 8, dy: k.a > 0 ? -6 : 18 });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

const SLIDERS = {
  vertex: [['a', -3, 3, 0.5], ['p', -5, 5, 0.5], ['q', -6, 6, 0.5]],
  general: [['a', -3, 3, 0.5], ['b', -8, 8, 1], ['c', -6, 6, 1]],
};
function buildSliders() {
  const box = $('sliders');
  box.innerHTML = '';
  for (const [k, lo, hi, st] of SLIDERS[state.mode]) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    const inp = row.querySelector('input');
    inp.value = state[k];
    inp.disabled = !!lesson.lock;
    inp.addEventListener('input', () => {
      let v = Number(inp.value);
      if (k === 'a' && v === 0) v = state.a > 0 ? -0.5 : 0.5; // a は 0 にしない
      state[k] = v;
      update();
    });
    box.append(row);
  }
}

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  [...$('sliders').querySelectorAll('.slider')].forEach((row, i) => {
    const k = SLIDERS[state.mode][i][0];
    row.querySelector('input').value = state[k];
    row.querySelector('.val').textContent = fmt(state[k], 2);
  });
  $('baseChk').checked = state.base;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  const k = coeffs();
  const hidden = lesson.answer !== 'show';
  if (state.mode === 'vertex') {
    $('formula').innerHTML = vertexForm(k);
    $('otherLabel').textContent = '展開すると（一般形）';
    $('other').innerHTML = '<span></span>';
    hideable($('other').firstChild, generalForm(k), hidden);
  } else {
    $('formula').innerHTML = generalForm(k);
    $('otherLabel').textContent = '平方完成すると（標準形）';
    $('other').innerHTML = '<span></span>';
    hideable($('other').firstChild, vertexForm(k), hidden);
  }
  $('readout').innerHTML = `頂点 <b></b>　軸 <b></b><br>${k.a > 0 ? '下に凸（a ＞ 0）' : '上に凸（a ＜ 0）'}　y ＝ ${aPart(k.a)}x² を x 軸方向に <b></b>、y 軸方向に <b></b> 平行移動`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `(${F(k.p)}, ${F(k.q)})`, hidden);
  hideable(bs[1], `${X} ＝ ${F(k.p)}`, hidden);
  hideable(bs[2], F(k.p), hidden);
  hideable(bs[3], F(k.q), hidden);
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  const k = coeffs();
  state.mode = b.dataset.mode;
  // 切りかえても同じグラフになるように（一般形はスライダーのきざみに丸める）
  if (state.mode === 'general') { state.b = Math.round(k.b); state.c = Math.round(k.c); }
  else { state.p = Math.round(k.p * 2) / 2; state.q = Math.round(k.q * 2) / 2; }
  buildSliders();
  update();
}));
$('baseChk').addEventListener('change', (e) => { state.base = e.target.checked; update(); });

buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('quadratic-function', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    state.base = v.base !== false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.lock; });
  buildSliders();
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

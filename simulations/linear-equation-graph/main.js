'use strict';

/*
 * 二元一次方程式のグラフ（中2 C(1) 一次関数）
 * ax ＋ by ＝ c の係数を無段階で変えると直線が動く。y について解いた形（傾き −a/b、切片 c/b）と、
 * b ＝ 0 のとき y 軸に平行（x ＝ c/a）、a ＝ 0 のとき x 軸に平行（y ＝ c/b）になることを見る。
 * 点 P を動かして、方程式を成り立たせる点（解）がグラフの上に並ぶことを確かめる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, fracHTML, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 2, b: 3, c: 12, P: { x: 3, y: 2 }, lattice: true };
const lesson = { answer: 'show', graph: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const snap = (x) => (Math.abs(x - Math.round(x)) < 0.25 ? Math.round(x) : Math.round(x * 10) / 10);
Plot.draggable(plane, [{ get: () => state.P, set: (x, y) => { state.P = { x: snap(x), y: snap(y) }; update(); } }], () => {});
const fr = (v) => fracHTML(v, 20);
const term = (k, v, first) => { if (Math.abs(k) < 1e-12) return ''; const s = k < 0 ? '−' : first ? '' : '＋'; const m = Math.abs(k); return `${first ? s : ` ${s} `}${m === 1 ? '' : fmt(m, 3)}<i>${v}</i>`; };

function draw() {
  const { a, b, c } = state, hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (lesson.graph === 'show') {
    if (Math.abs(b) > 1e-12) plane.func((x) => (c - a * x) / b, { color: COLORS.main });
    else if (Math.abs(a) > 1e-12) plane.segment(c / a, plane.r.ymin, c / a, plane.r.ymax, { color: COLORS.main, width: 3 });
    if (state.lattice && !hidden) {
      for (let x = Math.ceil(plane.r.xmin); x <= plane.r.xmax; x++) for (let y = Math.ceil(plane.r.ymin); y <= plane.r.ymax; y++) if (Math.abs(a * x + b * y - c) < 1e-9) plane.point(x, y, { r: 4, color: COLORS.second });
    }
    if (!hidden && Math.abs(b) > 1e-12) plane.point(0, c / b, { r: 5, color: COLORS.red, label: `y 切片 ${fmt(c / b, 2)}`, dx: 8 });
    if (!hidden && Math.abs(a) > 1e-12) plane.point(c / a, 0, { r: 5, color: COLORS.warm, label: `x 切片 ${fmt(c / a, 2)}`, dy: 18 });
  }
  const ok = Math.abs(a * state.P.x + b * state.P.y - c) < 1e-9;
  plane.point(state.P.x, state.P.y, { r: 7, color: ok ? COLORS.second : COLORS.third, label: `P(${fmt(state.P.x, 2)}, ${fmt(state.P.y, 2)})` });
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const { a, b, c } = state, hidden = lesson.answer !== 'show';
  for (const k of ['a', 'b', 'c']) { $(`${k}R`).value = state[k]; $(`${k}R`).disabled = lesson.lock; $(`${k}V`).textContent = fmt(state[k], 2); }
  $('latChk').checked = state.lattice;
  const lhs = (term(a, 'x', true) + term(b, 'y', !Math.abs(a))) || '0';
  $('eq').innerHTML = `${lhs} ＝ ${fmt(c, 2).replace('-', '−')}`;
  let yf, info;
  if (Math.abs(b) > 1e-12) {
    const m = -a / b, k = c / b;
    yf = `<i>y</i> ＝ ${Math.abs(m) < 1e-12 ? '' : `${m < 0 ? '−' : ''}${Math.abs(m) === 1 ? '' : fr(Math.abs(m))}<i>x</i>`}${Math.abs(k) < 1e-12 ? (Math.abs(m) < 1e-12 ? '0' : '') : ` ${k < 0 ? '−' : Math.abs(m) < 1e-12 ? '' : '＋'} ${fr(Math.abs(k))}`}`;
    info = Math.abs(a) < 1e-12 ? `a ＝ 0 なので、x 軸に平行な直線 y ＝ ${fr(k)}` : `傾き −a/b ＝ ${fr(m)}、切片 c/b ＝ ${fr(k)}`;
  } else if (Math.abs(a) > 1e-12) {
    yf = '（y について解けない）';
    info = `b ＝ 0 なので、y 軸に平行な直線 x ＝ c/a ＝ ${fr(c / a)}`;
  } else { yf = '—'; info = c === 0 ? 'すべての点が解（0 ＝ 0）' : '解はない（0 ＝ c）'; }
  hideable($('yform'), yf, hidden);
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), info, hidden);
  const v = a * state.P.x + b * state.P.y;
  const ok = Math.abs(v - c) < 1e-9;
  $('pinfo').innerHTML = `${fmt(a, 2)} × ${fmt(state.P.x, 2)} ＋ ${fmt(b, 2)} × ${fmt(state.P.y, 2)} ＝ ${fmt(v, 3)}<br><b style="color:${ok ? '#23885b' : '#8a4fd1'}">${ok ? `＝ ${fmt(c, 2)} なので、P は解（グラフの上）` : `≠ ${fmt(c, 2)} なので、P は解ではない`}</b>`;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}
for (const k of ['a', 'b', 'c']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('latChk').addEventListener('change', (e) => { state.lattice = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('linear-equation-graph', (v, { entered }) => {
  if (entered) {
    for (const k of ['a', 'b', 'c']) { const n = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(n)) state[k] = n; }
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

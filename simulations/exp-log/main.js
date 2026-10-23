'use strict';

/*
 * 指数関数・対数関数のグラフ（数学Ⅱ (3) 指数関数・対数関数）
 * y ＝ aˣ（a ＞ 0、a ≠ 1）は点 (0, 1) を通り、a ＞ 1 なら増加、0 ＜ a ＜ 1 なら減少。
 * y ＝ logₐ x は y ＝ aˣ の x と y を入れかえたもの（逆関数）なので、直線 y ＝ x に関して対称。
 * 片対数グラフ（縦の目もりが 1, 10, 100, …）では、y ＝ aˣ は直線になる（傾きは log₁₀ a）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = [['1/3', 1 / 3], ['1/2', 0.5], ['2', 2], ['e', Math.E], ['3', 3], ['10', 10]];
const state = { mode: 'graph', a: 2, log: true, line: true, inv: false, px: 1.5 };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -4, xmax: 6, ymin: -4, ymax: 6 });

// スライダーは 0.1〜10 を対数の目もりで（1 のところはとばす）
const toSlider = (a) => (Math.log10(a) + 1) / 2;
const fromSlider = (t) => 10 ** (t * 2 - 1);
const aName = () => (PRESETS.find(([, v]) => Math.abs(v - state.a) < 1e-9) || [fmt(state.a, 2)])[0];
const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const pow10 = (k) => (k === 0 ? '1' : k === 1 ? '10' : `10${String(k).split('').map((c) => SUP[c]).join('')}`);

function drawGraph() {
  plane.setView({ xmin: -4, xmax: 6, ymin: -4, ymax: 6, xStep: 1, yStep: 1 });
  plane.pad = { l: 8, r: 8, t: 8, b: 8 };
  plane.equal = true;
  plane.yLabel = 'y';
  plane.begin();
  plane.grid();
  plane.axes();
  const a = state.a, la = Math.log(a);
  if (state.line) plane.func((x) => x, { color: COLORS.soft, width: 1.5, dash: [6, 5] });
  if (state.inv) plane.func((x) => a ** -x, { color: COLORS.second, width: 2.5, dash: [8, 5] });
  plane.func((x) => a ** x, { color: COLORS.main, width: 3.5 });
  if (state.log) plane.func((x) => (x > 0 ? Math.log(x) / la : NaN), { from: 1e-6, color: COLORS.warm, width: 3.5 });
  // 点 P とその対称な点 Q
  const P = { x: state.px, y: a ** state.px };
  if (state.log && Math.abs(P.y) < 50) {
    const Q = { x: P.y, y: P.x };
    plane.segment(P.x, P.y, Q.x, Q.y, { color: COLORS.third, width: 1.5, dash: [4, 4] });
    plane.point(Q.x, Q.y, { r: 6, color: COLORS.warm, ring: '#fff', label: `Q(${fmt(Q.x, 2)}, ${fmt(Q.y, 2)})`, labelColor: COLORS.warm, dx: 8, dy: 18 });
  }
  if (lesson.answer === 'show') {
    plane.point(0, 1, { r: 5, color: COLORS.main, label: '(0, 1)', dx: -10, align: 'right' });
    plane.point(1, a, { r: 5, color: COLORS.main, label: `(1, ${aName()})`, dx: -10, align: 'right' });
    if (state.log) {
      plane.point(1, 0, { r: 5, color: COLORS.warm, label: '(1, 0)', labelColor: COLORS.warm, dy: 20 });
      plane.point(a, 1, { r: 5, color: COLORS.warm, label: `(${aName()}, 1)`, labelColor: COLORS.warm, dy: 20 });
    }
  }
  plane.point(P.x, P.y, { r: 7, color: COLORS.main, halo: 'rgba(31,122,209,0.15)', label: 'P', labelColor: COLORS.main });
}

function drawSemilog() {
  const a = state.a, l = Math.log10(a);
  // 縦軸は log₁₀ y。x は 0〜10
  const ymax = Math.max(1, Math.ceil(Math.max(l * 10, 0)) + 0.5);
  const ymin = Math.min(-1, Math.floor(Math.min(l * 10, 0)) - 0.5);
  plane.setView({ xmin: -0.5, xmax: 10.5, ymin, ymax, xStep: 1, yStep: 1 });
  // 縦の目もりの数字（10⁶ など）が入るように左を広げる。縦横の目もりはそろえない
  plane.pad = { l: 46, r: 10, t: 12, b: 24 };
  plane.equal = false;
  plane.yLabel = 'y';
  plane.begin();
  plane.grid();
  // 1 と 10 の間の細かい目もり（2, 3, …, 9）
  for (let k = Math.floor(ymin); k < ymax; k++) {
    for (let m = 2; m <= 9; m++) {
      const y = k + Math.log10(m);
      if (y > ymin && y < ymax) plane.segment(plane.r.xmin, y, plane.r.xmax, y, { color: '#eef1f4', width: 1 });
    }
  }
  plane.axes({ ox: plane.r.xmin, yFormat: (y) => pow10(Math.round(y)) });
  plane.text('1', plane.r.xmin, 0, { dx: -6, align: 'right', color: COLORS.soft, size: 13, bg: false });
  plane.func((x) => x * l, { from: 0, color: COLORS.main, width: 3 });
  for (let x = 0; x <= 10; x++) {
    plane.point(x, x * l, { r: 5, color: COLORS.main, ring: '#fff' });
  }
}

function draw() { if (state.mode === 'graph') drawGraph(); else drawSemilog(); }
const redraw = redrawer(draw);

function update() {
  const a = state.a;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('aRange').value = toSlider(a);
  $('aRange').disabled = !!lesson.lock;
  $('aVal').textContent = aName();
  $('presets').querySelectorAll('button').forEach((b) => { b.classList.toggle('primary', Math.abs(Number(b.dataset.v) - a) < 1e-9); b.disabled = !!lesson.lock; });
  $('logChk').checked = state.log; $('lineChk').checked = state.line; $('invChk').checked = state.inv;
  $('graphChecks').hidden = state.mode !== 'graph';
  const name = aName();
  const hidden = lesson.answer !== 'show';
  if (state.mode === 'graph') {
    $('formula').innerHTML = `<i>y</i> ＝ ${name}<sup><i>x</i></sup>${state.log ? `　と　<i>y</i> ＝ log<sub>${name}</sub> <i>x</i>` : ''}`;
    const P = { x: state.px, y: a ** state.px };
    $('readout').innerHTML = `P(${fmt(P.x, 2)}, ${fmt(P.y, 3)})：${name}<sup>${fmt(P.x, 2)}</sup> ≒ ${fmt(P.y, 3)}${state.log ? `<br>Q(${fmt(P.y, 3)}, ${fmt(P.x, 2)})：log<sub>${name}</sub> ${fmt(P.y, 3)} ≒ ${fmt(P.x, 2)}` : ''}<br>y ＝ ${name}<sup>x</sup> は <b></b><br>${state.log ? 'P と Q は <b></b>' : ''}`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], a > 1 ? '増加（右上がり）' : '減少（右下がり）', hidden);
    if (bs[1]) hideable(bs[1], '直線 y ＝ x に関して対称', hidden);
    $('note').textContent = '点 P はドラッグで動かせます。どんな a でも、y ＝ aˣ は (0, 1) を、y ＝ logₐ x は (1, 0) を通る。';
    $('stageNote').textContent = '';
  } else {
    $('formula').innerHTML = `<i>y</i> ＝ ${name}<sup><i>x</i></sup>（縦の目もりが対数）`;
    $('readout').innerHTML = `x が 1 増えると y は ${name} 倍<br>縦の目もりでは、いつも同じだけ上がる：log<sub>10</sub> ${name} ≒ <b></b><br>グラフの形：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], fmt(Math.log10(a), 3), hidden);
    hideable(bs[1], '直線', hidden);
    $('note').textContent = '片対数グラフは、細菌の数や人口のように「何倍ずつ」増えるものを調べるのに使う。';
    $('stageNote').textContent = '縦の目もりは 1 つ上がるごとに 10 倍です（1、10、100、…）。';
  }
  redraw();
}

// ---------- 操作 ----------
for (const [n, v] of PRESETS) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.type = 'button';
  b.dataset.v = v;
  b.textContent = n;
  b.addEventListener('click', () => { state.a = v; update(); });
  $('presets').append(b);
}
$('aRange').addEventListener('input', (e) => {
  let a = fromSlider(Number(e.target.value));
  if (Math.abs(a - 1) < 0.04) a = a < 1 ? 0.96 : 1.04; // a ＝ 1 はとばす
  const near = PRESETS.find(([, v]) => Math.abs(v - a) / v < 0.02);
  state.a = near ? near[1] : Math.round(a * 100) / 100;
  update();
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('logChk').addEventListener('change', (e) => { state.log = e.target.checked; update(); });
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; update(); });
$('invChk').addEventListener('change', (e) => { state.inv = e.target.checked; update(); });
draggable(plane, [{
  get: () => ({ x: state.px, y: state.a ** state.px }),
  set: (x) => { state.px = Math.max(-4, Math.min(6, Math.round(x * 20) / 20)); },
  enabled: () => state.mode === 'graph',
}], () => update());
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('exp-log', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const a = Number(v.a);
    if (v.a !== null && v.a !== '' && Number.isFinite(a) && a > 0 && a !== 1) state.a = a;
    state.log = v.log !== false;
    state.line = v.line !== false;
    state.inv = !!v.inv;
  }
  lesson.lock = !!v.lock;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  update();
});

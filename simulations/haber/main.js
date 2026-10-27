'use strict';

/*
 * アンモニアの工業的製法（化学 (3) 無機物質・(2) 化学平衡）
 * Kp ＝ exp(−ΔG/RT)、ΔG ＝ ΔH − TΔS（ΔH −92.2 kJ、ΔS −198.7 J/K、1 bar 基準）。N₂ : H₂ ＝ 1 : 3 で入れ、理想気体として平衡の割合を求める。
 * 実際の値（非理想性）とは少しずれる（めやす）。速さ：アレニウスの式、Ea 触媒あり 100 kJ/mol、なし 230 kJ/mol（めやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { T: 450, P: 200, cat: true };
const lesson = { answer: 'show', lock: false };
function y(Tc, P) {
  const T = Tc + 273.15, K = Math.exp(-(-92200 + 198.7 * T) / (8.314 * T)), t = K * P * P;
  const f = (x) => (4 * x * x * (4 - 2 * x) ** 2) / (27 * (1 - x) ** 4) - t;
  let lo = 0, hi = 0.999999; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
  const x = (lo + hi) / 2; return (2 * x) / (4 - 2 * x);
}
const rate = (Tc, cat) => Math.exp(-(cat ? 100e3 : 230e3) / (8.314 * (Tc + 273.15)));
const PS = [[1, '#9aa5b1'], [100, '#2f9a4a'], [200, COLORS.main], [300, '#9a4ab0'], [1000, COLORS.red]];
const plane = new Plane($('plane'), { equal: false, xmin: 200, xmax: 700, ymin: 0, ymax: 100, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 200, oy: 0, xFormat: (v) => `${v}℃`, yFormat: (v) => `${v}%` });
  plane.rect(400, 0, 500, 100, { fill: 'rgba(226,112,58,0.08)' }); plane.text('実際の工場', 405, 96, { size: 11, color: COLORS.warm });
  sketch.draw();
  if (!hidden) PS.forEach(([P, col]) => { plane.func((T) => 100 * y(T, P), { color: col, width: 2, from: 200, to: 700 }); plane.text(`${P}×10⁵ Pa`, 640, 100 * y(640, P) + 3, { size: 10, color: col }); });
  if (!hidden) { plane.func((T) => 100 * y(T, state.P), { color: COLORS.warm, width: 3, dash: [6, 4], from: 200, to: 700 }); plane.point(state.T, 100 * y(state.T, state.P), { r: 7, color: COLORS.warm }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', Y = 100 * y(state.T, state.P), rr = rate(state.T, state.cat), rmax = rate(700, true);
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`; $('pR').value = state.P; $('pV').textContent = `${state.P}×10⁵`; $('catChk').checked = state.cat;
  $('calc').innerHTML = `${state.T}℃、${state.P} × 10⁵ Pa${state.cat ? '、触媒あり' : ''}<br>平衡のアンモニアの割合：<b></b><br>速さ（450℃・触媒ありを 1）：${(rr / rate(450, true)).toPrecision(2)}`;
  hideable($('calc').querySelector('b'), `約 ${fmt(Y, 1)} %`, hidden);
  $('rateBar').style.width = `${Math.max(1, Math.min(100, 100 * (Math.log10(rr) + 20) / (Math.log10(rmax) + 20)))}%`;
  redraw();
}
for (const [id, k] of [['tR', 'T'], ['pR', 'P']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('catChk').addEventListener('change', (e) => { state.cat = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('haber', (v, { entered }) => {
  if (entered) { for (const k of ['T', 'P']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.catalyst !== undefined) state.cat = !!v.catalyst; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

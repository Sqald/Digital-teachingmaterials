'use strict';

/*
 * 大気の層構造（地学基礎 (3) 大気の構造）
 * 気温：国際標準大気に近い折れ線（0 km 15℃、11 km −56.5℃、20 km −56.5℃、32 km −44.5℃、47〜51 km −2.5℃、71 km −58.5℃、86 km −86℃、120 km 約 90℃、めやす）。
 * 気圧：p ＝ 1013 × e^{−h/7.6}（めやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PTS = [[0, 15], [11, -56.5], [20, -56.5], [32, -44.5], [47, -2.5], [51, -2.5], [71, -58.5], [86, -86], [95, -80], [105, -40], [120, 90]];
const T = (h) => { for (let i = 1; i < PTS.length; i++) if (h <= PTS[i][0]) { const [h0, t0] = PTS[i - 1], [h1, t1] = PTS[i]; return t0 + ((t1 - t0) * (h - h0)) / (h1 - h0); } return 90; };
const P = (h) => 1013 * Math.exp(-h / 7.6);
const LAY = [[0, 11, '対流圏', 'rgba(31,122,209,0.08)', '雲ができ、雨や雪が降る。天気の変化が起こる。'], [11, 50, '成層圏', 'rgba(47,154,74,0.08)', 'オゾン層（高さ 20〜30 km ぐらいでこい）が紫外線を吸収。'], [50, 80, '中間圏', 'rgba(154,74,176,0.08)', '流れ星（流星）が光る高さ。'], [80, 120, '熱圏', 'rgba(208,64,43,0.08)', 'オーロラが光る。国際宇宙ステーションはもっと上（約 400 km）。']];
const state = { h: 30 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -100, xmax: 100, ymin: 0, ymax: 120, pad: { l: 46, r: 10, t: 10, b: 24 } });
const pres = new Plane($('pres'), { equal: false, xmin: -5, xmax: 3.2, ymin: 0, ymax: 120, pad: { l: 46, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); LAY.forEach(([a, b, n, col]) => { plane.rect(-100, a, 100, b, { fill: col }); if (!hidden) plane.text(n, 95, (a + b) / 2, { size: 11, bold: true, color: '#5b6672', align: 'right' }); });
  plane.grid(); plane.axes({ ox: -100, oy: 0, xFormat: (v) => `${v}℃`, yFormat: (v) => `${v}km` });
  sketch.draw();
  if (!hidden) plane.poly(Array.from({ length: 241 }, (_, i) => [T(i / 2), i / 2]), { color: COLORS.red, width: 2.5 });
  plane.segment(-100, state.h, 100, state.h, { color: 'rgba(226,112,58,0.6)', width: 1.5 });
  if (!hidden) plane.point(T(state.h), state.h, { r: 6, color: COLORS.warm });
  pres.begin(); LAY.forEach(([a, b, , col]) => pres.rect(-5, a, 3.2, b, { fill: col })); pres.grid(); pres.axes({ ox: -5, oy: 0, xFormat: (v) => (Number.isInteger(v) ? `10^${v}` : ''), yFormat: (v) => `${v}km` });
  pres.text('hPa', 3.1, 3, { size: 10, color: '#5b6672', align: 'right' });
  if (!hidden) pres.poly(Array.from({ length: 241 }, (_, i) => [Math.log10(P(i / 2)), i / 2]), { color: COLORS.main, width: 2.5 });
  pres.segment(-5, state.h, 3.2, state.h, { color: 'rgba(226,112,58,0.6)', width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = LAY.find(([a, b]) => state.h >= a && state.h <= b) || LAY[3];
  $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 1)} km`;
  $('calc').innerHTML = `高さ ${fmt(state.h, 1)} km<br>層：<b></b><br>気温：<span></span><br>気圧：<i></i><br>${L[4]}`;
  hideable($('calc').querySelector('b'), L[2], hidden); hideable($('calc').querySelector('span'), `約 ${fmt(T(state.h), 0)}℃`, hidden); hideable($('calc').querySelector('i'), `約 ${P(state.h) >= 1 ? fmt(P(state.h), 0) : P(state.h).toPrecision(2)} hPa（地上の ${P(state.h) / 1013 >= 0.01 ? fmt((P(state.h) / 1013) * 100, 1) + '%' : (P(state.h) / 1013).toExponential(1)}）`, hidden);
  redraw();
}
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('atmosphere-layers', (v, { entered }) => {
  if (entered) { const h = Number(v.h); if (v.h !== null && v.h !== '' && v.h !== undefined && Number.isFinite(h)) state.h = h; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

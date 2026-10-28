'use strict';

/*
 * 温室効果ガスと気候変動（地学基礎 (3) 地球環境）
 * CO₂（めやす）：1958〜2025 は 315 ＋ 0.8(y − 1958) ＋ 0.0125(y − 1958)²（実測に近い）、季節の変化 ±3 ppm。
 * 2025 年からはシナリオ：2100 年に 大きく減らす 440・少し減らす 600・ふやし続ける 900 ppm になるなめらかな曲線。
 * 気温の上昇（めやす）＝ 0.65 × 気候感度 × log₂(CO₂/280) ＋ 0.15（ほかのガスなどの分）。0.65 は、海が温まるのに時間がかかる分。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const END = { low: 440, mid: 600, high: 900 };
const state = { sc: 'mid', S: 3, y: 2025 };
const lesson = { answer: 'show', lock: false };
const hist = (y) => 315 + 0.8 * (y - 1958) + 0.0125 * (y - 1958) ** 2;
const C25 = hist(2025), D25 = 0.8 + 0.025 * (2025 - 1958);
function co2(y, sc = state.sc) { if (y <= 2025) return y < 1958 ? 280 + (315 - 280) * Math.exp((y - 1958) / 60) : hist(y); const u = (y - 2025) / 75, e = END[sc]; return C25 + D25 * 75 * u * (1 - u) ** 2 + (e - C25) * u * u * (3 - 2 * u); }
const temp = (y, sc = state.sc) => 0.65 * state.S * Math.log2(co2(y, sc) / 280) + 0.15 * Math.min(1, Math.max(0, (y - 1900) / 100));
const co2p = new Plane($('co2'), { equal: false, xmin: 1960, xmax: 2100, ymin: 300, ymax: 950, pad: { l: 40, r: 10, t: 10, b: 24 } });
const plane = new Plane($('plane'), { equal: false, xmin: 1960, xmax: 2100, ymin: -0.5, ymax: 6, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const COL = { low: '#2f9a4a', mid: COLORS.warm, high: COLORS.red };
function draw() {
  const hidden = lesson.answer !== 'show';
  co2p.begin(); co2p.grid(); co2p.axes({ ox: 1960, oy: 300, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  co2p.poly(Array.from({ length: (2025 - 1960) * 12 + 1 }, (_, i) => { const y = 1960 + i / 12; return [y, co2(y) + 3 * Math.sin(2 * Math.PI * (i / 12 - 0.3))]; }), { color: COLORS.main, width: 1.5 });
  if (!hidden) Object.keys(END).forEach((k) => co2p.func((y) => co2(y, k), { color: COL[k], width: k === state.sc ? 3 : 1.2, from: 2025, to: 2100, dash: k === state.sc ? null : [4, 4] }));
  co2p.segment(state.y, 300, state.y, 950, { color: 'rgba(226,112,58,0.5)', width: 1.5 });
  plane.begin(); plane.grid(); plane.axes({ ox: 1960, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}℃` });
  plane.segment(1960, 1.5, 2100, 1.5, { color: 'rgba(208,64,43,0.4)', dash: [6, 4], width: 1.2 }); plane.text('1.5℃（パリ協定のめざす上限）', 1962, 1.7, { size: 10, color: COLORS.red });
  sketch.draw();
  plane.func((y) => temp(y), { color: '#1f2933', width: 2.5, from: 1960, to: 2025 });
  if (!hidden) Object.keys(END).forEach((k) => plane.func((y) => temp(y, k), { color: COL[k], width: k === state.sc ? 3 : 1.2, from: 2025, to: 2100, dash: k === state.sc ? null : [4, 4] }));
  plane.segment(state.y, -0.5, state.y, 6, { color: 'rgba(226,112,58,0.5)', width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show' && state.y > 2025;
  document.querySelectorAll('#scSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.sc); b.disabled = lesson.lock && b.dataset.s !== state.sc; });
  $('sR').value = state.S; $('sV').textContent = `${fmt(state.S, 2)}℃`; $('yR').value = state.y; $('yV').textContent = `${state.y}`;
  $('calc').innerHTML = `${state.y} 年：CO₂ <b></b>、気温の上昇 <span></span><br>2100 年の気温の上昇：<i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(co2(state.y), 0)} ppm`, hidden); hideable($('calc').querySelector('span'), `${fmt(temp(state.y), 2)}℃`, hidden);
  hideable($('calc').querySelector('i'), Object.keys(END).map((k) => `${{ low: '大きく減らす', mid: '少し減らす', high: 'ふやし続ける' }[k]} ${fmt(temp(2100, k), 1)}℃`).join('、'), lesson.answer !== 'show');
  redraw();
}
document.querySelectorAll('#scSeg button').forEach((b) => b.addEventListener('click', () => { state.sc = b.dataset.s; update(); }));
for (const [id, k] of [['sR', 'S'], ['yR', 'y']]) $(id).addEventListener('input', (e) => { state[k] = k === 'y' ? Math.round(Number(e.target.value)) : Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('greenhouse-gases', (v, { entered }) => {
  if (entered) { if (END[v.scenario]) state.sc = v.scenario; const s = Number(v.S); if (v.S !== null && v.S !== '' && v.S !== undefined && Number.isFinite(s)) state.S = s; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

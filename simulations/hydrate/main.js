'use strict';

/*
 * 水和水と結晶（化学基礎 (3) 物質量）
 * CuSO₄・5H₂O（250）→ 約 100℃ で CuSO₄・3H₂O（214）→ 約 120℃ で CuSO₄・H₂O（178）→ 約 250℃ で CuSO₄（160）。
 * 温度と残る水の数を、各段階の前後でなめらかに変わる形（めやす）でかく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { T: 20, m0: 2.5, recs: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 300, ymin: 1.4, ymax: 2.7, pad: { l: 44, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const step = (T, c, w) => 1 / (1 + Math.exp(-(T - c) / w));
const waters = (T) => 5 - 2 * step(T, 100, 3) - 2 * step(T, 120, 3) - 1 * step(T, 250, 6);
const mass = (T) => (state.m0 / 250) * (160 + 18 * waters(T));
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, w = waters(state.T), blue = (w / 5) ** 0.7;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#c3cad2'; ctx.fillRect(W * 0.2, H * 0.55, W * 0.6, 8);
  ctx.fillStyle = `rgb(${Math.round(240 - 200 * blue)},${Math.round(245 - 110 * blue)},${Math.round(250 - 10 * blue)})`;
  for (let k = 0; k < 18; k++) { const x = W * 0.25 + (k % 6) * W * 0.085, y = H * 0.55 - 10 - Math.floor(k / 6) * 12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y - 6); ctx.lineTo(x + 18, y); ctx.lineTo(x + 10, y + 6); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.moveTo(W * 0.42, H * 0.85); ctx.quadraticCurveTo(W * 0.5, H * 0.65 - (state.T / 300) * 20, W * 0.58, H * 0.85); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${state.T}℃`, W / 2, H * 0.12);
  ctx.font = `12px ${Plot.FONT}`; ctx.fillText(`質量 ${fmt(mass(state.T), 2)} g`, W / 2, H * 0.2);
  if (state.T > 95 && state.T < 260) { ctx.fillStyle = 'rgba(150,180,220,0.6)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(W * 0.3 + k * W * 0.1, H * 0.35 - (k % 2) * 10, 4, 0, 7); ctx.fill(); } ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('水蒸気', W / 2, H * 0.3); }
  plane.setView({ xmin: 0, xmax: 300, ymin: (state.m0 / 250) * 150, ymax: state.m0 * 1.04 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: (state.m0 / 250) * 150, xFormat: (v) => `${v}℃`, yFormat: (v) => `${fmt(v, 2)} g` });
  sketch.draw();
  if (!hidden) plane.func(mass, { color: COLORS.main, width: 2.5, from: 20, to: 300 });
  state.recs.forEach(([t, m]) => plane.point(t, m, { r: 5, color: COLORS.red }));
  plane.point(state.T, mass(state.T), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', m = mass(state.T), anh = (state.m0 / 250) * 160, water = state.m0 - m;
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`; $('mR').value = state.m0; $('mV').textContent = `${fmt(state.m0, 2)} g`; $('mR').disabled = lesson.lock;
  $('calc').innerHTML = `はじめ ${fmt(state.m0, 2)} g → 今 ${fmt(m, 3)} g（減った水 ${fmt(water, 3)} g）<br>${state.T >= 260 ? `無水物 CuSO₄ ${fmt(m, 3)} g ＝ ${fmt(m / 160, 4)} mol、水 ${fmt(state.m0 - m, 3)} g ＝ ${fmt((state.m0 - m) / 18, 4)} mol<br>` : ''}水和水の数 x（CuSO₄・xH₂O）：<b></b>`;
  hideable($('calc').querySelector('b'), `x ＝ (水の mol) ÷ (CuSO₄ の mol) ＝ ${fmt(((state.m0 - anh) / 18) / (anh / 160), 2)} → 5`, hidden);
  redraw();
}
$('recBtn').addEventListener('click', () => { state.recs.push([state.T, mass(state.T)]); update(); });
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); update(); });
$('mR').addEventListener('input', (e) => { state.m0 = Number(e.target.value); state.recs = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('hydrate', (v, { entered }) => {
  if (entered) { const x = Number(v.T); if (v.T !== null && v.T !== '' && v.T !== undefined && Number.isFinite(x)) state.T = x; state.recs = []; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

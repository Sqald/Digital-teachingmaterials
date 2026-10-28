'use strict';

/*
 * 潮の満ち干（地学）
 * 平衡潮汐のめやす：高さ ＝ cos 2(θ − 月の方向) ＋ 0.46 cos 2(θ − 太陽の方向)。港（地球の上の点）は 24 時間で 1 回転、月は 29.5 日で 1 周（地球から見て）。
 * 図は北極の上から見たもの（自転は反時計回り）。太陽は左。月齢 0 で月は太陽と同じ向き。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { age: 0, t: 0 };
const lesson = { answer: 'show', lock: false };
const moonAng = (age, t = 0) => Math.PI + ((age + t / 24) / 29.53) * 2 * Math.PI; // 左（太陽の方向）が π
const sunAng = Math.PI;
const portAng = (t) => Math.PI + (t / 24) * 2 * Math.PI; // 0 時に太陽の方向（正午）… ここでは正午を 0 時とせず、0 時は真夜中にする
const port = (t) => portAng(t) + Math.PI; // 0 時 ＝ 真夜中（太陽と反対側）
const height = (t) => { const p = port(t), m = moonAng(state.age, t); return Math.cos(2 * (p - m)) + 0.46 * Math.cos(2 * (p - sunAng)); };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 48, ymin: -1.8, ymax: 1.8, pad: { l: 30, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.18, m = moonAng(state.age, state.t); sctx.clearRect(0, 0, W, H); sctx.fillStyle = '#0f1a2e'; sctx.fillRect(0, 0, W, H);
  sctx.fillStyle = '#ffd040'; sctx.beginPath(); sctx.arc(10, cy, 26, -Math.PI / 2, Math.PI / 2); sctx.fill(); sctx.fillStyle = '#fff'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText('太陽の光', 40, cy - 30);
  // 海水のふくらみ
  if (!hidden) { sctx.fillStyle = 'rgba(80,160,240,0.6)'; sctx.beginPath(); for (let k = 0; k <= 120; k++) { const a = (k / 120) * 2 * Math.PI, h = Math.cos(2 * (a - m)) + 0.46 * Math.cos(2 * (a - sunAng)), rr = R * (1.12 + 0.12 * h); const x = cx + rr * Math.cos(a), y = cy - rr * Math.sin(a); k ? sctx.lineTo(x, y) : sctx.moveTo(x, y); } sctx.closePath(); sctx.fill(); }
  else { sctx.fillStyle = 'rgba(80,160,240,0.6)'; sctx.beginPath(); sctx.arc(cx, cy, R * 1.12, 0, 7); sctx.fill(); }
  sctx.fillStyle = '#4a8a3a'; sctx.beginPath(); sctx.arc(cx, cy, R, 0, 7); sctx.fill(); sctx.fillStyle = 'rgba(0,0,0,0.35)'; sctx.beginPath(); sctx.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2); sctx.fill();
  const p = port(state.t); sctx.fillStyle = COLORS.red; sctx.beginPath(); sctx.arc(cx + R * Math.cos(p), cy - R * Math.sin(p), 6, 0, 7); sctx.fill(); sctx.fillStyle = '#fff'; sctx.fillText('港', cx + (R + 12) * Math.cos(p) - 6, cy - (R + 12) * Math.sin(p) + 4);
  const mr = Math.min(W, H) * 0.4; sctx.fillStyle = '#ddd'; sctx.beginPath(); sctx.arc(cx + mr * Math.cos(m), cy - mr * Math.sin(m), 12, 0, 7); sctx.fill(); sctx.fillStyle = 'rgba(0,0,0,0.6)'; sctx.beginPath(); sctx.arc(cx + mr * Math.cos(m), cy - mr * Math.sin(m), 12, -Math.PI / 2, Math.PI / 2); sctx.fill(); sctx.fillStyle = '#fff'; sctx.fillText('月', cx + (mr + 18) * Math.cos(m) - 6, cy - (mr + 18) * Math.sin(m) + 4);
  sctx.strokeStyle = 'rgba(255,255,255,0.15)'; sctx.beginPath(); sctx.arc(cx, cy, mr, 0, 7); sctx.stroke();
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: -1.8, xFormat: (v) => `${v}時`, yFormat: (v) => fmt(v, 1) });
  sketch.draw();
  if (!hidden) plane.func(height, { color: COLORS.main, width: 2.5, from: 0, to: 48 });
  plane.point(state.t, hidden ? -1.6 : height(state.t), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', a = state.age, phase = a < 1.8 || a > 27.7 ? '新月' : Math.abs(a - 14.8) < 1.8 ? '満月' : Math.abs(a - 7.4) < 1.8 ? '上弦' : Math.abs(a - 22.1) < 1.8 ? '下弦' : '';
  $('mR').value = state.age; $('mV').textContent = `${fmt(state.age, 1)} 日`; $('tR').value = state.t; $('tV').textContent = `${Math.floor(state.t % 24)}:${String(Math.round((state.t % 1) * 60)).padStart(2, '0')}${state.t >= 24 ? '（2 日目）' : ''}`;
  // 満潮の時刻
  const highs = []; for (let t = 0.05; t < 48; t += 0.05) { if (height(t) > height(t - 0.05) && height(t) >= height(t + 0.05)) highs.push(t); }
  const range = Math.max(...Array.from({ length: 481 }, (_, i) => height(i / 10))) - Math.min(...Array.from({ length: 481 }, (_, i) => height(i / 10)));
  $('calc').innerHTML = `月齢 ${fmt(a, 1)}${phase ? `（${phase}のころ）` : ''}<br>満潮の時刻：<b></b><br>潮の差：<span></span>`;
  hideable($('calc').querySelector('b'), highs.map((t) => `${t >= 24 ? '2 日目 ' : ''}${Math.floor(t % 24)}:${String(Math.round((t % 1) * 60) % 60).padStart(2, '0')}`).join('、'), hidden);
  hideable($('calc').querySelector('span'), `${fmt(range, 2)}（${range > 2.5 ? '大潮' : range < 1.4 ? '小潮' : 'その間'}）`, hidden);
  redraw();
}
for (const [id, k] of [['mR', 'age'], ['tR', 't']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('tides', (v, { entered }) => {
  if (entered) { const x = Number(v.age); if (v.age !== null && v.age !== '' && v.age !== undefined && Number.isFinite(x)) state.age = x; state.t = 0; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

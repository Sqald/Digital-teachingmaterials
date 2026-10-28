'use strict';

/*
 * 地球のエネルギー収支と温室効果（地学基礎 (3) 地球のエネルギー収支）
 * 1 層大気モデル：太陽定数 1361 W/m²（平均すると ÷4）、σ ＝ 5.67 × 10⁻⁸。
 *   地表 Ts⁴ ＝ S(1 − a)/(4σ) × 2/(2 − ε)。ε ＝ 0.78、a ＝ 0.3 で約 288 K（15℃）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const S0 = 1361, SIG = 5.67e-8;
const state = { e: 0.78, a: 0.3 };
const lesson = { answer: 'show', lock: false };
const Te = (a = state.a) => Math.pow((S0 * (1 - a)) / (4 * SIG), 0.25);
const Ts = (e = state.e, a = state.a) => Te(a) * Math.pow(2 / (2 - e), 0.25);
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: -40, ymax: 60, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function arrow(x1, y1, x2, y2, w, col, t) { sctx.strokeStyle = col; sctx.fillStyle = col; sctx.lineWidth = Math.max(1, w); sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke(); const a = Math.atan2(y2 - y1, x2 - x1), h = 8 + w; sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4)); sctx.lineTo(x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4)); sctx.closePath(); sctx.fill(); if (t) { sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(t, (x1 + x2) / 2, (y1 + y2) / 2 - 6); } }
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, ground = H * 0.82, atm = H * 0.42, inS = S0 / 4, ts = Ts(), up = SIG * ts ** 4, escS = (1 - state.e) * up, atmE = state.e * up / 2 + (state.e * up) / 2 * 0; const Ta = ts * Math.pow(1 / 2, 0.25), atmOut = state.e * SIG * Ta ** 4;
  const sky = Math.min(1, (ts - 230) / 100); sctx.fillStyle = `rgb(${Math.round(20 + 30 * sky)},${Math.round(30 + 40 * sky)},${Math.round(70 + 40 * sky)})`; sctx.fillRect(0, 0, W, atm - 20);
  sctx.fillStyle = `rgba(${Math.round(150 + 80 * state.e)},${Math.round(180 - 60 * state.e)},${Math.round(200 - 100 * state.e)},0.6)`; sctx.fillRect(0, atm - 20, W, 40);
  sctx.fillStyle = '#cfe3f3'; sctx.fillRect(0, atm + 20, W, ground - atm - 20); sctx.fillStyle = '#6aa04a'; sctx.fillRect(0, ground, W, H - ground);
  sctx.fillStyle = '#fff'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText('宇宙', 6, 14); sctx.fillStyle = '#1f2933'; sctx.fillText('大気（温室効果ガス）', 6, atm + 4); sctx.fillText('地表', 6, H - 6);
  const k = 0.035;
  arrow(W * 0.15, 10, W * 0.15, ground, inS * (1 - state.a) * k, '#e8b830', `太陽 ${fmt(inS * (1 - state.a), 0)}`);
  arrow(W * 0.26, ground, W * 0.26, 10, inS * state.a * k, '#f0e090', `反射 ${fmt(inS * state.a, 0)}`);
  arrow(W * 0.45, ground, W * 0.45, atm, up * k, '#d0402b', hidden ? '地表から ？' : `地表から ${fmt(up, 0)}`);
  arrow(W * 0.58, atm, W * 0.58, 10, escS * k, '#d0402b', `そのまま宇宙へ ${fmt(escS, 0)}`);
  arrow(W * 0.74, atm, W * 0.74, 10, atmOut * k, '#e2703a', `大気から宇宙へ ${fmt(atmOut, 0)}`);
  arrow(W * 0.88, atm, W * 0.88, ground, atmOut * k, '#e2703a', hidden ? '大気から地表へ ？' : `大気から地表へ ${fmt(atmOut, 0)}`);
  sctx.fillStyle = '#fff'; sctx.font = `700 14px ${Plot.FONT}`; sctx.textAlign = 'right'; sctx.fillText(hidden ? '地表 ？℃' : `地表 ${fmt(ts - 273.15, 1)}℃`, W - 8, H - 8); void atmE;
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: -40, xFormat: (v) => fmt(v, 1), yFormat: (v) => `${v}℃` });
  plane.segment(0, 15, 1, 15, { color: 'rgba(47,154,74,0.5)', dash: [5, 4], width: 1.2 }); plane.text('今の地球 15℃', 0.02, 18, { size: 10, color: '#2f9a4a' });
  sketch.draw();
  if (!hidden) { plane.func((e) => Ts(e) - 273.15, { color: COLORS.red, width: 2.5 }); plane.point(state.e, Ts() - 273.15, { r: 6, color: COLORS.warm }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('eR').value = state.e; $('eV').textContent = fmt(state.e, 3); $('aR').value = state.a; $('aV').textContent = fmt(state.a, 3);
  $('calc').innerHTML = `受けとる太陽のエネルギー（平均）：${fmt((S0 / 4) * (1 - state.a), 0)} W/m²<br>大気がないときの温度：<b></b><br>地表の温度：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(Te() - 273.15, 1)}℃（${fmt(Te(), 0)} K）`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(Ts() - 273.15, 1)}℃（温室効果で ${fmt(Ts() - Te(), 1)}℃ 高い）`, hidden);
  redraw();
}
for (const [id, k] of [['eR', 'e'], ['aR', 'a']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('radiation-balance', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['e', 'greenhouse'], ['a', 'albedo']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

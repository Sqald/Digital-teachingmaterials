'use strict';

/*
 * 炭素の循環と地球温暖化（生物基礎 (3) 生態系のバランス）
 * めやすの 1 箱モデル：大気の炭素 C（GtC、1 ppm ＝ 2.13 GtC）。dC/dt ＝ 燃焼 ＋ 伐採 − 0.015·(C − C₀)（海と陸の吸収、余分の約 1.5%/年。1980 年 337、2020 年 416 ppm と実測に近くなるよう合わせた）。
 * 燃焼：1850 年 0.05 から 2020 年 10 GtC/年まで指数関数的にふえる（めやす）。2025 年からは今の量 × f。伐採：1.4 GtC/年 × d（1950 年までは 0.8）。
 * 気温の上昇（めやす）＝ 3℃ × log₂(CO₂/280)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { f: 1, d: 1, y: 2025 };
const lesson = { answer: 'show', lock: false };
const C0 = 280 * 2.13;
const burn = (y) => (y < 2025 ? Math.min(10, 0.05 * Math.exp(((y - 1850) * Math.log(200)) / 170)) : 10 * state.f);
const defo = (y) => (y < 1950 ? 0.8 : 1.4) * (y < 2025 ? 1 : state.d);
function series() { let C = C0; const out = [[1850, 280]]; for (let y = 1850; y < 2100; y++) { C += burn(y) + defo(y) - 0.015 * (C - C0); out.push([y + 1, C / 2.13]); } return out; }
const plane = new Plane($('plane'), { equal: false, xmin: 1850, xmax: 2100, ymin: 250, ymax: 900, pad: { l: 36, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function arrow(x1, y1, x2, y2, w, col, label) { if (w <= 0.05) return; sctx.strokeStyle = col; sctx.fillStyle = col; sctx.lineWidth = Math.min(12, 1 + w); sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x2 - 12 * Math.cos(a - 0.45), y2 - 12 * Math.sin(a - 0.45)); sctx.lineTo(x2 - 12 * Math.cos(a + 0.45), y2 - 12 * Math.sin(a + 0.45)); sctx.closePath(); sctx.fill(); sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillStyle = '#1f2933'; sctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 - 6); }
function drawScene(S) {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, ppm = S.find((p) => p[0] === state.y)[1]; sctx.clearRect(0, 0, W, H);
  sctx.fillStyle = `rgba(150,150,150,${Math.min(0.5, (ppm - 280) / 900)})`; sctx.fillRect(0, 0, W, H * 0.35); sctx.fillStyle = '#1f2933'; sctx.font = `700 13px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(`大気 CO₂ ${fmt(ppm, 0)} ppm`, W / 2, 22);
  sctx.fillStyle = '#8a6b4a'; sctx.fillRect(0, H * 0.72, W * 0.6, H * 0.28); sctx.fillStyle = '#5a8fd0'; sctx.fillRect(W * 0.6, H * 0.6, W * 0.4, H * 0.4); sctx.fillStyle = '#2a2420'; sctx.fillRect(W * 0.05, H * 0.86, W * 0.25, H * 0.1);
  sctx.fillStyle = '#fff'; sctx.font = `11px ${Plot.FONT}`; sctx.fillText('化石燃料', W * 0.175, H * 0.93); sctx.fillText('海', W * 0.8, H * 0.9); sctx.fillStyle = '#1f2933'; sctx.fillText('土・生物', W * 0.42, H * 0.92);
  for (let k = 0; k < 4; k++) { const x = W * (0.12 + k * 0.12), base = H * 0.72, h = 40 - (state.y >= 2025 ? (state.d - 1) * 12 : 0); sctx.fillStyle = '#7a5a3a'; sctx.fillRect(x - 2, base - h * 0.4, 4, h * 0.4); sctx.fillStyle = '#4a8a2a'; sctx.beginPath(); sctx.arc(x, base - h * 0.6, Math.max(6, h * 0.35), 0, 7); sctx.fill(); }
  const y = state.y; arrow(W * 0.22, H * 0.58, W * 0.22, H * 0.38, 5, '#2f9a4a', '光合成'); arrow(W * 0.34, H * 0.38, W * 0.34, H * 0.58, 4.6, '#c0583a', '呼吸・分解');
  arrow(W * 0.12, H * 0.86, W * 0.12, H * 0.4, burn(y), '#1f2933', '燃焼'); arrow(W * 0.5, H * 0.66, W * 0.5, H * 0.4, defo(y) * 2, '#a0501e', '伐採'); arrow(W * 0.78, H * 0.38, W * 0.78, H * 0.58, 2 + 0.015 * (ppm * 2.13 - C0) * 0.5, '#1f7ad1', '海がとけこませる');
}
function draw() {
  const hidden = lesson.answer !== 'show', S = series();
  drawScene(S);
  plane.begin(); plane.grid(); plane.axes({ ox: 1850, oy: 250, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  plane.segment(2025, 250, 2025, 900, { color: 'rgba(226,112,58,0.5)', dash: [5, 4], width: 1.5 }); plane.text('今', 2027, 880, { size: 11, color: COLORS.warm });
  sketch.draw();
  plane.poly(S.filter((p) => p[0] <= 2025), { color: COLORS.main, width: 2.5 });
  if (!hidden) plane.poly(S.filter((p) => p[0] >= 2025), { color: COLORS.red, width: 2.5 });
  const p = S.find((q) => q[0] === state.y); if (!hidden || state.y <= 2025) plane.point(p[0], p[1], { r: 5, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = series(), p = S.find((q) => q[0] === state.y)[1], p2100 = S[S.length - 1][1];
  for (const [id, k, f] of [['fR', 'f', (x) => `${fmt(x, 2)} 倍`], ['dR', 'd', (x) => `${fmt(x, 2)} 倍`], ['yR', 'y', (x) => `${x}`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); }
  $('calc').innerHTML = `${state.y} 年：CO₂ <b></b><br>2100 年：<span></span><br>気温の上昇（めやす）：<i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(p, 0)} ppm（産業革命前 280 ppm）`, hidden && state.y > 2025);
  hideable($('calc').querySelector('span'), `${fmt(p2100, 0)} ppm`, hidden); hideable($('calc').querySelector('i'), `2100 年に約 ${fmt(3 * Math.log2(p2100 / 280), 1)}℃（産業革命前から）`, hidden);
  redraw();
}
for (const [id, k] of [['fR', 'f'], ['dR', 'd'], ['yR', 'y']]) $(id).addEventListener('input', (e) => { state[k] = k === 'y' ? Math.round(Number(e.target.value)) : Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('carbon-cycle', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['f', 'fossil'], ['d', 'deforest'], ['y', 'year']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = k === 'y' ? Math.max(1850, Math.min(2100, Math.round(x))) : x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

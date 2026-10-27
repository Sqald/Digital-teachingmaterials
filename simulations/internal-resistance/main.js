'use strict';

/*
 * 電池の内部抵抗と起電力（物理 (3) 電気回路）
 * I ＝ E/(R ＋ r)、V ＝ E − rI ＝ RI。R の電力 P ＝ RI² は R ＝ r で最大（E²/4r）。
 * 答えを隠すと、V-I グラフの直線と E・r の値を隠す（記録した点だけ）。電圧計・電流計の値は実験と同じく見える。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const C = window.Circuit;
const $ = (id) => document.getElementById(id);
const state = { R: 5, E: 1.5, r: 0.5, recs: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 3.2, ymin: 0, ymax: 1.7, pad: { l: 44, r: 12, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const I = () => state.E / (state.R + state.r);
let t = 0;
function draw() {
  const hidden = lesson.answer !== 'show', i = I(), V = state.E - state.r * i;
  const c = C.begin($('circ')), { W, H } = c, x0 = W * 0.12, x1 = W * 0.8, y0 = H * 0.2, y1 = H * 0.82;
  // 電池（点線の箱の中に E と r）
  c.ctx.setLineDash([5, 4]); c.ctx.strokeStyle = '#9aa5b1'; c.ctx.lineWidth = 1.5; c.ctx.strokeRect(x0 - 40, y0 + 10, 80, y1 - y0 - 20); c.ctx.setLineDash([]);
  C.label(c, '電池', x0, y0 + 2, { size: 11, color: '#5b6672' });
  C.battery(c, [x0, y0], [x0, (y0 + y1) / 2], `E ${fmt(state.E, 2)} V`, { plus: 'a', side: -1, offset: 64 });
  C.resistor(c, [x0, (y0 + y1) / 2], [x0, y1], `r ${fmt(state.r, 2)} Ω`, { side: -1, offset: 60 });
  C.wire(c, [[x0, y0], [x1, y0]]); C.wire(c, [[x0, y1], [x1, y1]]);
  C.resistor(c, [x1, y0], [x1, y1], `R ${fmt(state.R, 1)} Ω`, { side: 1, offset: 34 });
  C.meter(c, [W * 0.45, y0], 'A', i / 3); C.label(c, `${fmt(i, 3)} A`, W * 0.45, y0 - 26, { size: 12 });
  const vx = W * 0.62; C.wire(c, [[vx - 20, y0], [vx - 20, y0 + 30]]); C.wire(c, [[vx - 20, y1], [vx - 20, y1 - 30]]);
  C.meter(c, [vx - 20, (y0 + y1) / 2], 'V', V / 9); C.wire(c, [[vx - 20, y0 + 30], [vx - 20, (y0 + y1) / 2 - 16]]); C.wire(c, [[vx - 20, (y0 + y1) / 2 + 16], [vx - 20, y1 - 30]]);
  C.label(c, `${fmt(V, 3)} V`, vx + 14, (y0 + y1) / 2, { size: 12, align: 'left' });
  C.flow(c, [[x0, y1], [x0, y0], [x1, y0], [x1, y1], [x0, y1]], i, t);
  // グラフ
  const Imax = state.E / Math.max(state.r, 0.05) * 1.05;
  plane.setView({ xmin: 0, xmax: Math.min(Imax, state.E / Math.max(0.3, state.r) * 1.05, 40), ymin: 0, ymax: state.E * 1.15 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v)} A`, yFormat: (v) => `${fmt(v)} V` });
  sketch.draw();
  if (!hidden) { plane.func((x) => state.E - state.r * x, { color: COLORS.main, width: 2.5, from: 0, to: state.E / Math.max(state.r, 1e-6) }); plane.point(0, state.E, { r: 5, color: COLORS.red, label: `E ＝ ${fmt(state.E, 2)} V` }); }
  state.recs.forEach(([a, b]) => plane.point(a, b, { r: 4, color: COLORS.second }));
  plane.point(i, V, { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', i = I(), V = state.E - state.r * i;
  for (const [id, k, u, d] of [['rR', 'R', ' Ω', 1], ['eR', 'E', ' V', 2], ['irR', 'r', ' Ω', 2]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], d) + u; $(id).disabled = lesson.lock && id !== 'rR'; }
  let fit = '';
  if (state.recs.length >= 2) { const n = state.recs.length, sx = state.recs.reduce((s, p) => s + p[0], 0), sy = state.recs.reduce((s, p) => s + p[1], 0), sxx = state.recs.reduce((s, p) => s + p[0] * p[0], 0), sxy = state.recs.reduce((s, p) => s + p[0] * p[1], 0), m = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - m * sx) / n; fit = `<br>記録した ${n} 点から：切片 ${fmt(b, 3)} V、傾き ${fmt(m, 3)} Ω`; }
  $('calc').innerHTML = `電流 I ＝ E ÷ (R ＋ r) ＝ ${fmt(state.E, 2)} ÷ (${fmt(state.R, 1)} ＋ <i></i>) ＝ ${fmt(i, 4)} A<br>端子電圧 V ＝ E − rI ＝ ${fmt(V, 4)} V（電池の中で ${fmt(state.r * i, 4)} V 下がる）${fit}<br>起電力と内部抵抗：<b></b><br>R で使われる電力 ${fmt(state.R * i * i, 4)} W（最大になるのは <span></span>）`;
  hideable($('calc').querySelector('i'), fmt(state.r, 2), hidden);
  hideable($('calc').querySelector('b'), `E ＝ ${fmt(state.E, 2)} V（グラフの切片）、r ＝ ${fmt(state.r, 2)} Ω（傾きの大きさ）`, hidden);
  hideable($('calc').querySelector('span'), `R ＝ r のとき ${fmt(state.E ** 2 / (4 * Math.max(state.r, 1e-6)), 3)} W`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; draw(); requestAnimationFrame(loop); }
$('recBtn').addEventListener('click', () => { state.recs.push([I(), state.E - state.r * I()]); update(); });
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
for (const [id, k] of [['rR', 'R'], ['eR', 'E'], ['irR', 'r']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k !== 'R') state.recs = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('internal-resistance', (v, { entered }) => {
  if (entered) { for (const k of ['E', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.recs = []; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

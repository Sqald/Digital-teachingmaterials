'use strict';

/*
 * 鉛直投げ上げと自由落下（物理基礎 (1) 運動の表し方）
 * y ＝ y₀ ＋ v₀t − ½gt²（地面 y ＝ 0 で止まる）。答えを隠すと、グラフは今の時刻までだけかき、最高点などの値を隠す。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { v0: 14.7, y0: 0, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const py = new Plane($('gy'), { equal: false, xmin: 0, xmax: 4, ymin: 0, ymax: 12, pad: { l: 40, r: 10, t: 6, b: 20 } });
const pv = new Plane($('gv'), { equal: false, xmin: 0, xmax: 4, ymin: -20, ymax: 20, pad: { l: 40, r: 10, t: 6, b: 20 } });
const sketch = new Sketch(pv, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const tLand = () => { const { v0, y0 } = state; return (v0 + Math.sqrt(v0 * v0 + 2 * g * y0)) / g; };
const Y = (t) => state.y0 + state.v0 * t - 0.5 * g * t * t;
const Vt = (t) => state.v0 - g * t;
function view() { const T = Math.max(0.5, tLand()), top = state.y0 + (state.v0 > 0 ? (state.v0 ** 2) / (2 * g) : 0), vm = Math.max(Math.abs(state.v0), Math.abs(Vt(T))); return { T, top: Math.max(2, top * 1.1), vm: Math.max(2, vm * 1.15) }; }
const cv = $('tower'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', { T, top, vm } = view(), t = Math.min(state.t, T);
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, Yp = (y) => H - 20 - (y / top) * (H - 40);
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#7a9a5a'; ctx.fillRect(0, H - 20, W, 20);
  if (state.y0 > 0) { ctx.fillStyle = '#c9b48a'; ctx.fillRect(W * 0.55, Yp(state.y0), W * 0.4, H - 20 - Yp(state.y0)); }
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'left';
  const step = top > 40 ? 10 : top > 15 ? 5 : top > 6 ? 2 : 1; for (let y = 0; y <= top; y += step) { ctx.fillRect(0, Yp(y), 6, 1); ctx.fillText(`${y} m`, 8, Yp(y) + 3); }
  if (!hidden && state.v0 > 0) { const ym = state.y0 + state.v0 ** 2 / (2 * g); ctx.setLineDash([4, 4]); ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(0, Yp(ym)); ctx.lineTo(W, Yp(ym)); ctx.stroke(); ctx.setLineDash([]); }
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(W * 0.4, Yp(Math.max(0, Y(t))), 8, 0, 7); ctx.fill();
  const v = Vt(t); if (Math.abs(v) > 0.2) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.4 + 14, Yp(Y(t))); ctx.lineTo(W * 0.4 + 14, Yp(Y(t)) - v * 2.5); ctx.stroke(); }
  py.setView({ xmin: 0, xmax: T * 1.05, ymin: 0, ymax: top }); pv.setView({ xmin: 0, xmax: T * 1.05, ymin: -vm, ymax: vm });
  for (const p of [py, pv]) { p.begin(); p.grid(); p.axes({ ox: 0, oy: p === py ? 0 : 0 }); }
  const upto = hidden ? t : T;
  py.func(Y, { color: COLORS.warm, width: 3, from: 0, to: upto }); pv.func(Vt, { color: COLORS.main, width: 3, from: 0, to: upto });
  sketch.draw();
  py.point(t, Math.max(0, Y(t)), { r: 5, color: COLORS.warm }); pv.point(t, Vt(t), { r: 5, color: COLORS.main });
  if (!hidden && state.v0 > 0) { const tm = state.v0 / g; pv.segment(tm, -vm, tm, vm, { color: COLORS.red, width: 1.5, dash: [4, 4] }); py.segment(tm, 0, tm, top, { color: COLORS.red, width: 1.5, dash: [4, 4] }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { v0, y0 } = state, T = tLand(), t = Math.min(state.t, T);
  for (const [id, k, u] of [['vR', 'v0', ' m/s'], ['hR', 'y0', ' m']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 1) + u; $(id).disabled = lesson.lock || state.playing; }
  $('tR').max = T; $('tR').value = t; $('tV').textContent = `${fmt(t, 2)} s`;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 投げる';
  $('calc').innerHTML = `t ＝ ${fmt(t, 2)} s：v ＝ ${fmt(v0, 1)} − 9.8 × ${fmt(t, 2)} ＝ ${fmt(Vt(t), 2)} m/s<br>y ＝ ${fmt(y0, 1)} ＋ ${fmt(v0, 1)} × ${fmt(t, 2)} − 4.9 × ${fmt(t, 2)}² ＝ ${fmt(Math.max(0, Y(t)), 2)} m<br>最高点：<b></b><br>地面に着く時刻：<span></span>`;
  hideable($('calc').querySelector('b'), v0 > 0 ? `t ＝ ${fmt(v0, 1)} ÷ 9.8 ＝ ${fmt(v0 / g, 3)} s、高さ ${fmt(y0 + v0 * v0 / (2 * g), 3)} m` : 'はじめの位置（上がらない）', hidden);
  hideable($('calc').querySelector('span'), `${fmt(T, 3)} s（速さ ${fmt(Math.abs(Vt(T)), 2)} m/s）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt; if (state.t >= tLand()) { state.t = tLand(); state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (!state.playing && state.t >= tLand() - 1e-6) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
for (const [id, k] of [['vR', 'v0'], ['hR', 'y0']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = 0; update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('vertical-throw', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['v0', 'v0'], ['y0', 'y0']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } state.t = 0; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

'use strict';

/*
 * 空気抵抗と終端速度（物理基礎 (1) 運動の法則）
 * kv：v ＝ v_T(1 − e^(−kt/m))、v_T ＝ mg/k。kv²：v ＝ v_T tanh(gt/v_T)、v_T ＝ √(mg/k)。
 * 落ちる距離は数値積分。答えを隠すとグラフは今の時刻まで、終端速度の値を隠す。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { k: 'lin', m: 0.5, c: 0.5, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 5, ymin: 0, ymax: 12, pad: { l: 44, r: 10, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const vT = () => (state.k === 'lin' ? (state.m * g) / state.c : Math.sqrt((state.m * g) / state.c));
const V = (t) => (state.k === 'lin' ? vT() * (1 - Math.exp((-state.c * t) / state.m)) : vT() * Math.tanh((g * t) / vT()));
const D = (t) => (state.k === 'lin' ? vT() * (t - (state.m / state.c) * (1 - Math.exp((-state.c * t) / state.m))) : ((vT() * vT()) / g) * Math.log(Math.cosh((g * t) / vT())));
const Tmax = () => { const tau = state.k === 'lin' ? state.m / state.c : vT() / g; return Math.min(30, Math.max(1, tau * 4)); };
const cv = $('fall'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', T = Tmax(), t = Math.min(state.t, T), vt = vT();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, depth = Math.max(D(T), 0.5 * g * Math.min(T, 3) ** 2, 1);
  ctx.clearRect(0, 0, W, H);
  const yA = 20 + Math.min(1, D(t) / depth) * (H - 40), yB = 20 + Math.min(1, (0.5 * g * t * t) / depth) * (H - 40);
  ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(W * 0.28, yB, 8, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(W * 0.68, yA, 10, 0, 7); ctx.fill();
  const v = V(t), Fr = state.k === 'lin' ? state.c * v : state.c * v * v, sc = 30 / (state.m * g);
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.68, yA + 12); ctx.lineTo(W * 0.68, yA + 12 + state.m * g * sc); ctx.stroke();
  ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.moveTo(W * 0.68 + 6, yA - 12); ctx.lineTo(W * 0.68 + 6, yA - 12 - Fr * sc); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('抵抗なし', W * 0.28, 12); ctx.fillText('抵抗あり', W * 0.68, 12);
  ctx.textAlign = 'left'; ctx.fillStyle = COLORS.red; ctx.fillText('赤：重力', 4, H - 18); ctx.fillStyle = COLORS.main; ctx.fillText('青：抵抗力', 4, H - 6);
  plane.setView({ xmin: 0, xmax: T, ymin: 0, ymax: Math.max(vt * 1.3, 1) });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
  plane.func((s) => g * s, { color: 'rgba(91,102,114,0.4)', width: 2, from: 0, to: T });
  if (!hidden) plane.func(() => vt, { color: COLORS.red, width: 1.5, dash: [6, 4] });
  sketch.draw();
  plane.func(V, { color: COLORS.warm, width: 3, from: 0, to: hidden ? t : T });
  plane.point(t, V(t), { r: 5, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', t = Math.min(state.t, Tmax()), v = V(t), Fr = state.k === 'lin' ? state.c * v : state.c * v * v;
  document.querySelectorAll('#typeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.k); b.disabled = lesson.lock && b.dataset.k !== state.k; });
  for (const [id, k, u] of [['mR', 'm', ' kg'], ['kR', 'c', state.k === 'lin' ? ' kg/s' : ' kg/m']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 2) + u; $(id).disabled = lesson.lock || state.playing; }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 落とす';
  $('calc').innerHTML = `t ＝ ${fmt(t, 2)} s：v ＝ ${fmt(v, 2)} m/s<br>重力 mg ＝ ${fmt(state.m * g, 3)} N、抵抗力 ＝ ${fmt(Fr, 3)} N<br>加速度 a ＝ (mg − 抵抗力) ÷ m ＝ ${fmt((state.m * g - Fr) / state.m, 3)} m/s²<br>終端速度：<b></b>`;
  hideable($('calc').querySelector('b'), state.k === 'lin' ? `mg/k ＝ ${fmt(state.m * g, 3)} ÷ ${fmt(state.c, 2)} ＝ ${fmt(vT(), 3)} m/s` : `√(mg/k) ＝ √(${fmt(state.m * g, 3)} ÷ ${fmt(state.c, 2)}) ＝ ${fmt(vT(), 3)} m/s`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * Math.max(1, Tmax() / 5); if (state.t >= Tmax()) { state.t = Tmax(); state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (!state.playing && state.t >= Tmax() - 1e-6) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
document.querySelectorAll('#typeSeg button').forEach((b) => b.addEventListener('click', () => { state.k = b.dataset.k; state.t = 0; update(); }));
for (const [id, k] of [['mR', 'm'], ['kR', 'c']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('air-resistance', (v, { entered }) => {
  if (entered) { if (v.type === 'lin' || v.type === 'quad') state.k = v.type; for (const [k, key] of [['m', 'm'], ['k', 'c']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } state.t = 0; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

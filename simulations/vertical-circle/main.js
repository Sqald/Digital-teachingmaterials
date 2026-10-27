'use strict';

/*
 * 鉛直面内の円運動（物理 (1) 円運動）
 * 最下点から速さ v₀。円の上を φ（最下点 0、反時計回り）で進む間：v² ＝ v₀² − 2gr(1 − cos φ)、T ＝ m v²/r ＋ m g cos φ。
 * T ＜ 0 になったら糸がたるみ放物運動（円の内側を落ちる）。v² ＝ 0 で T ≧ 0 なら（φ ≦ 90°）ふりこのように引き返す。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { mode: 'string', v0: 6, r: 1, m: 0.5, t: -1, trail: [] };
const lesson = { answer: 'show', lock: false };
const sp = new Plane($('scene'), { xmin: -1.8, xmax: 1.8, ymin: -1.8, ymax: 1.8 });
const gp = new Plane($('plane'), { equal: false, xmin: 0, xmax: 180, ymin: -10, ymax: 40, pad: { l: 44, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(gp, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const vsq = (phi) => state.v0 ** 2 - 2 * g * state.r * (1 - Math.cos(phi));
const T = (phi) => (state.m * vsq(phi)) / state.r + state.m * g * Math.cos(phi);
function leaveAngle() { // 糸がたるむ角（なければ null）、引き返す角
  for (let d = 0; d <= 180; d += 0.05) { const p = (d * Math.PI) / 180; if (vsq(p) < 0) return { back: d }; if (T(p) < 0) return { leave: d }; }
  return { full: true };
}
// 運動を時間で計算（円の上 → たるむと放物運動）。trail を作る
function simulate() {
  const r = state.r, out = []; let phi = 0, w = state.v0 / r, x, y, vx, vy, free = false, dir = 1;
  const dt = 0.002;
  for (let i = 0; i < 6000; i++) {
    if (!free) {
      const alpha = -(g / r) * Math.sin(phi); w += alpha * dt; phi += w * dt;
      if (w < 0 && dir > 0) dir = -1;
      const Tn = state.m * r * w * w + state.m * g * Math.cos(phi);
      x = r * Math.sin(phi); y = -r * Math.cos(phi);
      if (Tn < 0) { free = true; vx = r * w * Math.cos(phi); vy = r * w * Math.sin(phi); }
      if (phi >= 2 * Math.PI) phi -= 2 * Math.PI;
    } else { vy -= g * dt; x += vx * dt; y += vy * dt; if (x * x + y * y > r * r * 1.0001 && i > 10) { const k = r / Math.hypot(x, y); x *= k; y *= k; out.push([x, y]); break; } }
    if (i % 4 === 0) out.push([x, y]);
  }
  return out;
}
let path = simulate();
function draw() {
  const hidden = lesson.answer !== 'show', r = state.r;
  sp.setView({ xmin: -1.8, xmax: 1.8, ymin: -1.8, ymax: 1.8 }); sp.begin();
  if (state.mode === 'track') { sp.circle(0, 0, r + 0.04, { color: '#5b6672', width: 6 }); }
  else { sp.circle(0, 0, r, { color: '#c3cad2', width: 1.5, dash: [4, 4] }); sp.point(0, 0, { r: 5, color: COLORS.ink }); }
  const n = state.t < 0 ? 0 : Math.min(path.length - 1, Math.floor(state.t * 120));
  const shown = hidden && state.t < 0 ? [] : path.slice(0, hidden ? n + 1 : path.length);
  if (shown.length > 1) sp.poly(shown, { color: 'rgba(226,112,58,0.5)', width: 2 });
  const P = path[n] || [0, -r];
  if (state.mode === 'string' && Math.hypot(P[0], P[1]) > r * 0.995) sp.segment(0, 0, P[0], P[1], { color: COLORS.ink, width: 2 });
  sp.point(P[0], P[1], { r: 9, color: COLORS.warm });
  const L = leaveAngle();
  const Tmax = T(0), Tmin = Math.min(T(Math.PI), 0);
  gp.setView({ xmin: 0, xmax: 180, ymin: Math.min(-1, Tmin * 1.2), ymax: Tmax * 1.1 });
  gp.begin(); gp.grid(); gp.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}°`, yFormat: (v) => `${fmt(v)} N` });
  sketch.draw();
  if (!hidden) {
    gp.func((d) => T((d * Math.PI) / 180), { color: 'rgba(31,122,209,0.3)', width: 1.5, dash: [5, 4], from: 0, to: 180 });
    const end = L.full ? 180 : L.leave ?? L.back; gp.func((d) => T((d * Math.PI) / 180), { color: COLORS.main, width: 3, from: 0, to: end });
    if (L.leave) gp.point(L.leave, 0, { r: 5, color: COLORS.red, label: `${fmt(L.leave, 1)}° でたるむ` });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', r = state.r, vmin = Math.sqrt(5 * g * r), L = leaveAngle(), word = state.mode === 'string' ? '張力 T' : '垂直抗力 N';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  for (const [id, k, f] of [['vR', 'v0', (v) => `${fmt(v, 2)} m/s`], ['rR', 'r', (v) => `${fmt(v, 2)} m`], ['mR', 'm', (v) => `${fmt(v, 2)} kg`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'vR'; }
  $('vR').dataset.snap = `${fmt(vmin, 2)},${fmt(Math.sqrt(2 * g * r), 2)}`;
  $('calc').innerHTML = `最下点の${word} ＝ mv₀²/r ＋ mg ＝ ${fmt(T(0), 2)} N<br>最高点（180°）での速さの 2 乗 v² ＝ ${fmt(vsq(Math.PI), 2)}、${word} ＝ ${fmt(T(Math.PI), 2)} N<br>1 周できる条件：<b></b><br>この速さでは：<span></span>`;
  hideable($('calc').querySelector('b'), `最高点で ${word} ≧ 0 → v₀ ≧ √(5gr) ＝ ${fmt(vmin, 3)} m/s`, hidden);
  hideable($('calc').querySelector('span'), L.full ? '1 周する' : L.leave ? `${fmt(L.leave, 1)}° で${state.mode === 'string' ? '糸がたるみ' : 'レールからはなれ'}、放物運動になる` : `${fmt(L.back, 1)}° で止まり、引き返す（ふりこ）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0 && state.t * 120 < path.length + 20) { state.t += dt; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { path = simulate(); state.t = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = -1; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['vR', 'v0'], ['rR', 'r'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; path = simulate(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('vertical-circle', (v, { entered }) => {
  if (entered) { if (v.mode === 'string' || v.mode === 'track') state.mode = v.mode; for (const k of ['v0', 'r', 'm']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; path = simulate(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

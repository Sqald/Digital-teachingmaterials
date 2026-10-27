'use strict';

/*
 * 人工衛星と宇宙速度（物理 (1) 万有引力）
 * 地球の半径 R ＝ 6370 km、GM ＝ 3.986 × 10⁵ km³/s²。高さ h の点 (0, R ＋ h) から x 方向に速さ v で打ち出し、
 * 万有引力だけで運動を計算する（ルンゲ・クッタ法）。地面に当たるか、地球から 8R はなれるか、1.05 周したら止める。
 * 軌道の種類は力学的エネルギー E ＝ v²/2 − GM/r の正負で判定、だ円の周期はケプラーの第 3 法則 T ＝ 2π√(a³/GM)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const R = 6370, GM = 3.986e5;
const state = { v: 7.91, h: 0, t: -1, kept: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -4, xmax: 4, ymin: -4.5, ymax: 3.5 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function simulate() {
  let x = 0, y = R + state.h, vx = state.v, vy = 0, ang = 0, prev = Math.atan2(y, x);
  const acc = (px, py) => { const r3 = Math.hypot(px, py) ** 3; return [-GM * px / r3, -GM * py / r3]; };
  const out = [[x / R, y / R]], dt = 8;
  for (let i = 0; i < 60000; i++) {
    const [ax1, ay1] = acc(x, y), [ax2, ay2] = acc(x + vx * dt / 2, y + vy * dt / 2), k2v = [vx + ax1 * dt / 2, vy + ay1 * dt / 2];
    const [ax3, ay3] = acc(x + k2v[0] * dt / 2, y + k2v[1] * dt / 2), k3v = [vx + ax2 * dt / 2, vy + ay2 * dt / 2];
    const k4v = [vx + ax3 * dt, vy + ay3 * dt], [ax4, ay4] = acc(x + k3v[0] * dt, y + k3v[1] * dt);
    x += (dt / 6) * (vx + 2 * k2v[0] + 2 * k3v[0] + k4v[0]); y += (dt / 6) * (vy + 2 * k2v[1] + 2 * k3v[1] + k4v[1]);
    vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4); vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
    const a = Math.atan2(y, x); let d = a - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ang += d; prev = a;
    if (i % 5 === 0) out.push([x / R, y / R]);
    const r = Math.hypot(x, y);
    if (r < R) { out.push([x / R, y / R]); return { pts: out, end: 'hit', time: i * dt }; }
    if (r > 8 * R) return { pts: out, end: 'away', time: i * dt };
    if (Math.abs(ang) > 2 * Math.PI * 1.05) return { pts: out, end: 'orbit', time: i * dt };
  }
  return { pts: out, end: 'orbit', time: 60000 * dt };
}
let sim = simulate();
function kind() {
  const r = R + state.h, E = state.v ** 2 / 2 - GM / r, v1 = Math.sqrt(GM / r), v2 = Math.sqrt(2 * GM / r);
  if (E >= 0) return { name: Math.abs(state.v - v2) < 0.01 ? '放物線（ちょうど第二宇宙速度）' : '双曲線（地球から遠ざかって、もどってこない）', E };
  if (sim.end === 'hit') return { name: '地面に落ちる', E };
  const a = -GM / (2 * E), T = 2 * Math.PI * Math.sqrt(a ** 3 / GM);
  return { name: Math.abs(state.v - v1) < 0.01 ? '円' : 'だ円', E, T, a };
}
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.rect(-4, -4.5, 4, 3.5, { fill: '#0f1d33' });
  plane.circle(0, 0, 1, { fill: '#2e6fb5' }); plane.circle(0, 0, 1, { color: '#8fd0ff', width: 1.5 });
  plane.circle(0, 0, 1 + state.h / R, { color: 'rgba(255,255,255,0.12)', width: 1, dash: [3, 4] });
  plane.poly([[-0.08, 1], [0, 1 + state.h / R + 0.02], [0.08, 1]], { close: true, fill: '#7a9a5a' });
  state.kept.forEach((p) => plane.poly(p, { color: 'rgba(255,255,255,0.3)', width: 1.5 }));
  sketch.draw();
  const n = state.t < 0 ? (hidden ? 0 : sim.pts.length) : Math.min(sim.pts.length, Math.floor(state.t * 220));
  if (n > 1) plane.poly(sim.pts.slice(0, n), { color: '#ffd34d', width: 2.5 });
  const P = n > 0 ? sim.pts[n - 1] : [0, 1 + state.h / R];
  plane.point(P[0], P[1], { r: 5, color: '#ff8c5a' });
  plane.text(`地球（半径 ${R} km）`, 0, 0, { align: 'center', size: 12, bold: true, color: '#fff', bg: false });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', r = R + state.h, v1 = Math.sqrt(GM / r), v2 = Math.sqrt(2 * GM / r), K = kind();
  $('vR').value = state.v; $('vV').textContent = `${fmt(state.v, 2)} km/s`; $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 0)} km`; $('hR').disabled = lesson.lock;
  $('vR').dataset.snap = `${fmt(v1, 2)},${fmt(v2, 2)}`;
  $('calc').innerHTML = `この高さでの第一宇宙速度 √(GM/r) ＝ <b></b><br>第二宇宙速度 √(2GM/r) ＝ <span></span><br>軌道：<i></i>${K.T ? `<br>1 周の時間（周期）：<u></u>` : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(v1, 2)} km/s（円軌道の周期 ${fmt((2 * Math.PI * r) / v1 / 60, 1)} 分）`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(v2, 2)} km/s`, hidden);
  hideable($('calc').querySelector('i'), K.name, hidden && state.t < 0);
  if (K.T) hideable($('calc').querySelector('u'), `${fmt(K.T / 60, 1)} 分（ケプラーの第 3 法則）`, hidden && state.t < 0);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0 && state.t * 220 < sim.pts.length) { state.t += dt; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { sim = simulate(); state.t = 0; update(); });
$('keepBtn').addEventListener('click', () => { state.kept.push(sim.pts); update(); });
$('clearBtn').addEventListener('click', () => { state.kept = []; update(); });
for (const [id, k] of [['vR', 'v'], ['hR', 'h']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; sim = simulate(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('satellite', (v, { entered }) => {
  if (entered) { for (const k of ['v', 'h']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; sim = simulate(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

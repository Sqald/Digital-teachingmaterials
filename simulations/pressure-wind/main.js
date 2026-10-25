'use strict';

/*
 * 気圧と風（中2 理2-(4) 気象とその変化）
 * 気圧 p(x, y) ＝ 1012 ＋ 高気圧 A e^(−r²/2σ²) − 低気圧 B e^(−r²/2σ²)〔hPa〕。等圧線はマーチング・スクエアでかく。
 * 風は、気圧の高い方から低い方へ押す向き（−∇p）を、北半球では右へ、南半球では左へ回した向き。
 * 回す角は 地上 30°（摩擦があるので等圧線をななめに横切る）、上空 90°（等圧線にそう＝地衡風）、自転なし 0°。
 * 風速のめやす：地衡風 V ＝ |∇p| ÷ (ρ f)（ρ ＝ 1.2 kg/m³、f ＝ 1.0×10⁻⁴ /s）、地上はその 0.6 倍。1 目もり ＝ 100 km。
 */

const { Plane, Sketch, predictTools, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const DIRS = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
const state = { H: { x: -4, y: 1 }, L: { x: 4, y: -1 }, hi: 16, lo: 20, sg: 3, hemi: 'N', level: 'ground', P: { x: 0, y: -2 }, arrows: true, flow: true, revealed: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -6, ymax: 6, pad: { l: 0, r: 0, t: 0, b: 0 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function p(x, y) {
  const s2 = 2 * state.sg * state.sg;
  return 1012 + state.hi * Math.exp(-((x - state.H.x) ** 2 + (y - state.H.y) ** 2) / s2) - state.lo * Math.exp(-((x - state.L.x) ** 2 + (y - state.L.y) ** 2) / s2);
}
const ang = () => (state.level === 'ground' ? 30 : state.level === 'upper' ? 90 : 0) * (Math.PI / 180) * (state.hemi === 'N' ? 1 : -1);
function wind(x, y) {
  const h = 0.01, gx = (p(x + h, y) - p(x - h, y)) / (2 * h), gy = (p(x, y + h) - p(x, y - h)) / (2 * h);
  const fx = -gx, fy = -gy, a = -ang(); // 右へ回す（数学の向きでは時計回り＝マイナス）
  return { u: fx * Math.cos(a) - fy * Math.sin(a), v: fx * Math.sin(a) + fy * Math.cos(a), g: Math.hypot(gx, gy) };
}
const speed = (g) => { const V = (g * 100) / 1e5 / (1.2 * 1e-4); return state.level === 'ground' ? V * 0.6 : state.level === 'upper' ? V : V * 0.6; };

draggable(plane, [
  { get: () => state.H, set: (x, y) => { if (lesson.lock) return; state.H = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } },
  { get: () => state.L, set: (x, y) => { if (lesson.lock) return; state.L = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } },
  { get: () => state.P, set: (x, y) => { state.P = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } },
], () => {});

// 動く点
let parts = [];
function seed() { parts = Array.from({ length: 360 }, () => ({ x: -10 + Math.random() * 20, y: -6 + Math.random() * 12, age: Math.random() * 120 })); }
seed();

const GW = 100, GH = 60;
function isobars() {
  const r = plane.r, vals = new Float32Array((GW + 1) * (GH + 1));
  const X = (i) => r.xmin + ((r.xmax - r.xmin) * i) / GW, Y = (j) => r.ymax - ((r.ymax - r.ymin) * j) / GH;
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) vals[j * (GW + 1) + i] = p(X(i), Y(j));
  const { ctx } = plane;
  for (let L = 960; L <= 1060; L += 4) {
    ctx.save(); ctx.strokeStyle = L % 20 === 0 ? '#5b6672' : '#9aa5b1'; ctx.lineWidth = L % 20 === 0 ? 2 : 1.2; ctx.beginPath();
    let label = null;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const a = vals[j * (GW + 1) + i] - L, b = vals[j * (GW + 1) + i + 1] - L, c = vals[(j + 1) * (GW + 1) + i + 1] - L, d = vals[(j + 1) * (GW + 1) + i] - L;
      const pts = [];
      if ((a > 0) !== (b > 0)) pts.push([i + a / (a - b), j]);
      if ((b > 0) !== (c > 0)) pts.push([i + 1, j + b / (b - c)]);
      if ((c > 0) !== (d > 0)) pts.push([i + 1 - c / (c - d), j + 1]);
      if ((d > 0) !== (a > 0)) pts.push([i, j + 1 - d / (d - a)]);
      for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(plane.X(X(pts[k][0])), plane.Y(Y(pts[k][1]))); ctx.lineTo(plane.X(X(pts[k + 1][0])), plane.Y(Y(pts[k + 1][1]))); if (!label && L % 20 === 0 && i > 4 && i < GW - 4 && j > 2 && j < GH - 2) label = [X(pts[k][0]), Y(pts[k][1])]; }
    }
    ctx.stroke(); ctx.restore();
    if (label) plane.text(String(L), label[0], label[1], { size: 11, bold: true, color: '#5b6672' });
  }
}

function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  plane.begin();
  isobars();
  const { ctx } = plane;
  if (!hidden && state.flow) {
    ctx.save(); ctx.fillStyle = 'rgba(31,122,209,0.55)';
    for (const q of parts) { ctx.beginPath(); ctx.arc(plane.X(q.x), plane.Y(q.y), 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  if (!hidden && state.arrows) {
    for (let x = -9.5; x <= 9.5; x += 1.25) for (let y = -5.5; y <= 5.5; y += 1.25) {
      const w = wind(x, y), m = Math.hypot(w.u, w.v);
      if (m < 0.15) continue;
      const L = Math.min(1.1, 0.12 + m * 0.18);
      plane.vector(x - (w.u / m) * L / 2, y - (w.v / m) * L / 2, x + (w.u / m) * L / 2, y + (w.v / m) * L / 2, { color: COLORS.red, width: 1.8, head: 7 });
    }
  }
  for (const [c, t, col] of [[state.H, '高', COLORS.main], [state.L, '低', COLORS.red]]) {
    plane.circle(c.x, c.y, 18, { px: true, fill: '#fff', color: col, width: 2.5 });
    plane.text(t, c.x, c.y, { align: 'center', size: 18, bold: true, color: col, bg: false });
  }
  plane.text('🚩', state.P.x, state.P.y, { align: 'center', size: 20, bg: false });
  plane.text('北↑', 9.6, 5.5, { align: 'right', size: 13, bold: true, color: COLORS.soft });
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#hemiSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.h === state.hemi); b.disabled = lesson.lock && b.dataset.h !== state.hemi; });
  document.querySelectorAll('#levelSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.l === state.level); b.disabled = lesson.lock && b.dataset.l !== state.level; });
  $('hiR').value = state.hi; $('loR').value = state.lo; $('sgR').value = state.sg;
  $('hiV').textContent = `+${fmt(state.hi, 0)} hPa`; $('loV').textContent = `−${fmt(state.lo, 0)} hPa`; $('sgV').textContent = `${fmt(state.sg * 100, 0)} km`;
  for (const id of ['hiR', 'loR', 'sgR']) $(id).disabled = lesson.lock;
  $('arrowChk').checked = state.arrows; $('flowChk').checked = state.flow;
  $('revealBtn').hidden = !hidden;
  const w = wind(state.P.x, state.P.y), m = Math.hypot(w.u, w.v);
  // 風向は、風がふいてくる方位
  const from = (Math.atan2(-w.u, -w.v) * 180) / Math.PI;
  const dir = DIRS[Math.round((((from % 360) + 360) % 360) / 22.5) % 16];
  $('calc').innerHTML = `🚩 の気圧：${fmt(p(state.P.x, state.P.y), 1)} hPa<br>気圧の差：100 km あたり ${fmt(w.g, 2)} hPa<br>風向：<b></b>（風がふいてくる方位）<br>風速のめやす：<span></span>`;
  hideable($('calc').querySelector('b'), m < 0.02 ? 'ほぼ無風' : `${dir}の風`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(speed(w.g), 1)} m/s`, hidden);
  redraw();
}
function loop() {
  for (const q of parts) {
    const w = wind(q.x, q.y);
    q.x += w.u * 0.03; q.y += w.v * 0.03; q.age++;
    if (q.age > 160 || q.x < -10.5 || q.x > 10.5 || q.y < -6.5 || q.y > 6.5 || Math.hypot(q.x - state.L.x, q.y - state.L.y) < 0.3) { q.x = -10 + Math.random() * 20; q.y = -6 + Math.random() * 12; q.age = 0; }
  }
  if (state.flow && (lesson.answer === 'show' || state.revealed)) draw();
  requestAnimationFrame(loop);
}
document.querySelectorAll('#hemiSeg button').forEach((b) => b.addEventListener('click', () => { state.hemi = b.dataset.h; update(); }));
document.querySelectorAll('#levelSeg button').forEach((b) => b.addEventListener('click', () => { state.level = b.dataset.l; update(); }));
for (const [id, k] of [['hiR', 'hi'], ['loR', 'lo'], ['sgR', 'sg']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('arrowChk').addEventListener('change', (e) => { state.arrows = e.target.checked; update(); });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('pressure-wind', (v, { entered }) => {
  if (entered) {
    if (v.hemi === 'N' || v.hemi === 'S') state.hemi = v.hemi;
    if (['ground', 'upper', 'none'].includes(v.level)) state.level = v.level;
    state.revealed = false; seed();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

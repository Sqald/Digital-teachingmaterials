'use strict';

/*
 * 複素数の積と回転（数C (2) 複素数平面）
 * zw ＝ (x ＋ yi)(u ＋ vi) ＝ (xu − yv) ＋ (xv ＋ yu)i。w ＝ r(cos θ ＋ i sin θ)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { z: { x: 2, y: 1 }, r: 1, th: 60, shape: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -5, ymax: 5 });
draggable(plane, [{ get: () => state.z, set: (x, y) => { state.z = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }], () => {});
const w = () => ({ x: state.r * Math.cos((state.th * Math.PI) / 180), y: state.r * Math.sin((state.th * Math.PI) / 180) });
const mul = (p, q) => ({ x: p.x * q.x - p.y * q.y, y: p.x * q.y + p.y * q.x });
const HOUSE = [[0, 0], [1.2, 0], [1.2, 0.9], [0.6, 1.5], [0, 0.9]].map(([x, y]) => ({ x: x + 1.2, y: y + 0.5 }));
function draw() {
  const W = w(), z = state.z, zw = mul(z, W), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ yFormat: (v) => `${fmt(v)}i` });
  plane.circle(0, 0, 1, { color: '#c3cad2', width: 1, dash: [4, 4] });
  if (state.shape) { plane.poly(HOUSE.map((p) => [p.x, p.y]), { close: true, fill: 'rgba(31,122,209,0.15)', color: COLORS.main, width: 2 }); if (!hidden) plane.poly(HOUSE.map((p) => mul(p, W)).map((p) => [p.x, p.y]), { close: true, fill: 'rgba(208,64,43,0.15)', color: COLORS.red, width: 2 }); }
  plane.vector(0, 0, W.x, W.y, { color: COLORS.second, width: 2.5 }); plane.text('w', W.x, W.y, { dx: 6, dy: -6, size: 14, bold: true, color: COLORS.second });
  plane.vector(0, 0, z.x, z.y, { color: COLORS.main, width: 3 });
  if (!hidden) { plane.vector(0, 0, zw.x, zw.y, { color: COLORS.red, width: 3 }); const a0 = Math.atan2(z.y, z.x), a1 = a0 + (state.th * Math.PI) / 180, pts = []; for (let k = 0; k <= 30; k++) { const t = a0 + ((a1 - a0) * k) / 30; pts.push([0.8 * Math.cos(t), 0.8 * Math.sin(t)]); } plane.poly(pts, { color: COLORS.warm, width: 2 }); plane.point(zw.x, zw.y, { r: 6, color: COLORS.red, label: 'zw' }); }
  plane.point(z.x, z.y, { r: 7, color: COLORS.main, label: 'z' });
}
const redraw = redrawer(draw);
function update() {
  const W = w(), z = state.z, zw = mul(z, W), hidden = lesson.answer !== 'show', c = (p) => `${fmt(p.x, 3)} ${p.y < 0 ? '−' : '＋'} ${fmt(Math.abs(p.y), 3)}i`;
  $('rR').value = state.r; $('rV').textContent = fmt(state.r, 2); $('tR').value = state.th; $('tV').textContent = `${state.th}°`;
  $('rR').disabled = $('tR').disabled = lesson.lock; $('shapeChk').checked = state.shape;
  const lz = Math.hypot(z.x, z.y), az = (Math.atan2(z.y, z.x) * 180) / Math.PI;
  $('calc').innerHTML = `z ＝ ${c(z)}（|z| ＝ ${fmt(lz, 3)}、arg z ＝ ${fmt(az, 1)}°）<br>w ＝ ${c(W)}<br>zw ＝ <b></b><br>|zw| ＝ ${fmt(lz, 3)} × ${fmt(state.r, 2)} ＝ ${fmt(lz * state.r, 3)}、arg ＝ ${fmt(az, 1)}° ＋ ${state.th}° ＝ ${fmt(az + state.th, 1)}°`;
  hideable($('calc').querySelector('b'), c(zw), hidden);
  redraw();
}
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('tR').addEventListener('input', (e) => { state.th = Number(e.target.value); update(); });
$('shapeChk').addEventListener('change', (e) => { state.shape = e.target.checked; update(); });
$('eqBtn').addEventListener('click', () => { state.r = 1; state.th = 60; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('complex-rotation', (v, { entered }) => {
  if (entered) { const r = Number(v.r), t = Number(v.theta); if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = r; if (v.theta !== null && v.theta !== '' && Number.isFinite(t)) state.th = t; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

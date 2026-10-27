'use strict';

/*
 * 電流がつくる磁場（物理 (3) 電流と磁場）
 * 図は導線の断面（2 次元）。⊙（手前向き ＋1）・⊗（奥向き −1）の直線電流の磁場を重ね合わせて、方位磁針と磁力線をかく。
 *   直線 1 本：(0, 0)。円形電流の断面：(±r, 0) に逆向き 2 本。ソレノイド：上の列 ⊙・下の列 ⊗（y ＝ ±1.5）を 9 本ずつ。
 * 強さの値は 3 次元の式：直線 B ＝ μ₀I/2πd、円形の中心 B ＝ μ₀I/2r、ソレノイド内部 B ＝ μ₀nI（μ₀ ＝ 4π × 10⁻⁷）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MU = 4 * Math.PI * 1e-7;
const state = { s: 'line', I: 5, r: 3, n: 1000, dir: 1, lines: true, P: { x: 3, y: 2 } };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -6, ymax: 6 });
draggable(plane, [{ get: () => state.P, set: (x, y) => { state.P = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }], () => {});
function wires() {
  const d = state.dir;
  if (state.s === 'line') return [[0, 0, d]];
  if (state.s === 'loop') { const a = state.r * 0.6; return [[-a, 0, d], [a, 0, -d]]; }
  const out = []; for (let k = -4; k <= 4; k++) { out.push([k * 0.8, 1.5, d], [k * 0.8, -1.5, -d]); } return out;
}
function B(x, y) { let bx = 0, by = 0; for (const [cx, cy, s] of wires()) { const dx = x - cx, dy = y - cy, r2 = Math.max(dx * dx + dy * dy, 0.05); bx += (-s * dy) / r2; by += (s * dx) / r2; } return [bx, by]; }
function fieldLine(x, y) { const pts = [[x, y]]; let x0 = x, y0 = y; for (let k = 0; k < 900; k++) { const [bx, by] = B(x, y), m = Math.hypot(bx, by); if (m < 1e-9) break; x += (0.04 * bx) / m; y += (0.04 * by) / m; pts.push([x, y]); if (Math.abs(x) > 9 || Math.abs(y) > 7) break; if (k > 30 && Math.hypot(x - x0, y - y0) < 0.05) break; } return pts; }
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  if (state.s === 'sol') plane.rect(-3.6, -1.5, 3.6, 1.5, { fill: 'rgba(226,112,58,0.06)' });
  if (state.lines && !hidden) {
    const col = 'rgba(31,122,209,0.45)';
    if (state.s === 'line') for (const R of [1, 2, 3.2, 4.6, 6.2]) plane.circle(0, 0, R, { color: col, width: 1.5 });
    else { const seeds = state.s === 'loop' ? [-0.3, -0.9, -1.6, -2.4, -3.3, 0.3, 0.9, 1.6, 2.4, 3.3].map((y) => [0, y]) : [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((y) => [0, y]); for (const [sx, sy] of seeds) plane.poly(fieldLine(sx, sy), { color: col, width: 1.5 }); }
  }
  // 方位磁針
  for (let x = -7; x <= 7; x += 1.75) for (let y = -5.25; y <= 5.25; y += 1.75) {
    if (wires().some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.7)) continue;
    const [bx, by] = B(x, y), m = Math.hypot(bx, by) || 1, ux = bx / m, uy = by / m, L = 0.45;
    if (hidden) { plane.segment(x - L, y, x + L, y, { color: '#c3cad2', width: 3 }); continue; }
    plane.segment(x, y, x + ux * L, y + uy * L, { color: '#d0402b', width: 3.5 }); plane.segment(x, y, x - ux * L, y - uy * L, { color: '#9aa5b1', width: 3.5 });
  }
  for (const [cx, cy, s] of wires()) { plane.circle(cx, cy, 0.32, { fill: '#fff', color: COLORS.ink, width: 2 }); if (s > 0) plane.circle(cx, cy, 0.08, { fill: COLORS.ink }); else { plane.segment(cx - 0.2, cy - 0.2, cx + 0.2, cy + 0.2, { color: COLORS.ink, width: 2 }); plane.segment(cx - 0.2, cy + 0.2, cx + 0.2, cy - 0.2, { color: COLORS.ink, width: 2 }); } }
  if (!hidden) { const [bx, by] = B(state.P.x, state.P.y), m = Math.hypot(bx, by) || 1; plane.vector(state.P.x, state.P.y, state.P.x + (bx / m) * 1.2, state.P.y + (by / m) * 1.2, { color: COLORS.second, width: 3 }); }
  plane.point(state.P.x, state.P.y, { r: 6, color: COLORS.second, label: 'P' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', I = state.I;
  document.querySelectorAll('#shapeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('rRow').hidden = state.s !== 'loop'; $('nRow').hidden = state.s !== 'sol';
  for (const [id, k, f] of [['iR', 'I', (v) => `${fmt(v, 1)} A`], ['rR', 'r', (v) => `${fmt(v, 1)} cm`], ['nR', 'n', (v) => `${v} 回`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'iR'; }
  $('lineChk').checked = state.lines; $('flipBtn').disabled = lesson.lock;
  let html;
  if (state.s === 'line') { const d = Math.hypot(state.P.x, state.P.y) / 100; html = `P は導線から ${fmt(d * 100, 2)} cm（1 目もり ＝ 1 cm）<br>P の磁場 B ＝ μ₀I/(2πd) ＝ <b></b><br>向き：<span></span>`; }
  else if (state.s === 'loop') html = `円の中心の磁場 B ＝ μ₀I/(2r) ＝ <b></b><br>向き（中心）：<span></span>`;
  else html = `ソレノイドの内部 B ＝ μ₀nI ＝ <b></b><br>向き（内部）：<span></span>`;
  $('calc').innerHTML = html;
  const val = state.s === 'line' ? (MU * I) / (2 * Math.PI * Math.max(1e-4, Math.hypot(state.P.x, state.P.y) / 100)) : state.s === 'loop' ? (MU * I) / (2 * state.r / 100) : MU * state.n * I;
  hideable($('calc').querySelector('b'), `${fmt(val * 1e3, 4)} mT（${val.toExponential(2)} T）`, hidden);
  hideable($('calc').querySelector('span'), state.s === 'line' ? (state.dir > 0 ? '反時計回り（右ねじ：電流が手前向き）' : '時計回り（電流が奥向き）') : state.s === 'loop' ? (state.dir > 0 ? '上向き ↑（図で）' : '下向き ↓（図で）') : state.dir > 0 ? '右向き →（図で。右ねじの法則）' : '左向き ←（図で）', hidden);
  redraw();
}
document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; update(); }));
$('flipBtn').addEventListener('click', () => { state.dir = -state.dir; update(); });
for (const [id, k] of [['iR', 'I'], ['rR', 'r'], ['nR', 'n']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('lineChk').addEventListener('change', (e) => { state.lines = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('magnetic-field', (v, { entered }) => {
  if (entered) { if (['line', 'loop', 'sol'].includes(v.shape)) state.s = v.shape; if (v.dir === 'out') state.dir = 1; if (v.dir === 'in') state.dir = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

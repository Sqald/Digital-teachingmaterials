'use strict';

/*
 * ベクトル方程式（数C (1) ベクトル）
 * 直線 p ＝ a ＋ t d、2 点の直線 p ＝ (1 − t)a ＋ t b、円 |p − c| ＝ r（p ＝ c ＋ r(cos θ, sin θ)）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'dir', A: { x: -3, y: -1 }, B: { x: 2, y: 2 }, t: 0.6, r: 3, th: 0, trail: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -5.5, ymax: 5.5 });
draggable(plane, ['A', 'B'].map((k) => ({ get: () => state[k], set: (x, y) => { if (lesson.lock) return; state[k] = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 }; state.trail = []; update(); }, enabled: () => !(k === 'B' && state.mode === 'circ') })), () => {});
function P() {
  const { A, B, t } = state;
  if (state.mode === 'dir') { const d = { x: B.x - A.x, y: B.y - A.y }; return { x: A.x + t * d.x, y: A.y + t * d.y }; }
  if (state.mode === 'two') return { x: (1 - t) * A.x + t * B.x, y: (1 - t) * A.y + t * B.y };
  return { x: A.x + state.r * Math.cos(state.th), y: A.y + state.r * Math.sin(state.th) };
}
function draw() {
  const { A, B } = state, Q = P(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (state.trail.length > 1) plane.poly(state.trail, { color: COLORS.red, width: 3 });
  if (!hidden) { if (state.mode === 'circ') plane.circle(A.x, A.y, state.r, { color: 'rgba(208,64,43,0.3)', width: 2 }); else plane.line(A.x, A.y, B.x, B.y, { color: 'rgba(208,64,43,0.3)', width: 2 }); }
  plane.vector(0, 0, A.x, A.y, { color: COLORS.main, width: 2.5 });
  if (state.mode === 'dir') { plane.vector(A.x, A.y, B.x, B.y, { color: COLORS.second, width: 2.5 }); plane.text('d', (A.x + B.x) / 2, (A.y + B.y) / 2, { dx: 6, dy: -8, size: 14, bold: true, color: COLORS.second }); plane.vector(A.x, A.y, Q.x, Q.y, { color: COLORS.warm, width: 2, dash: [5, 4] }); }
  if (state.mode === 'two') { plane.vector(0, 0, B.x, B.y, { color: COLORS.second, width: 2.5 }); plane.point(B.x, B.y, { r: 6, color: COLORS.second, label: 'B' }); }
  if (state.mode === 'circ') plane.segment(A.x, A.y, Q.x, Q.y, { color: COLORS.warm, width: 2 });
  plane.vector(0, 0, Q.x, Q.y, { color: COLORS.red, width: 3 });
  plane.point(A.x, A.y, { r: 6, color: COLORS.main, label: state.mode === 'circ' ? 'C' : 'A' });
  if (state.mode === 'dir') plane.point(B.x, B.y, { r: 5, color: COLORS.second });
  plane.point(Q.x, Q.y, { r: 7, color: COLORS.red, label: 'P' });
}
const redraw = redrawer(draw);
function update() {
  const { A, B, t } = state, Q = P(), hidden = lesson.answer !== 'show', circ = state.mode === 'circ';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('tRow').hidden = circ; $('rRow').hidden = !circ;
  $('tR').value = t; $('tV').textContent = fmt(t, 2); $('rR').value = state.r; $('rV').textContent = fmt(state.r, 2); $('rR').disabled = lesson.lock;
  const d = { x: B.x - A.x, y: B.y - A.y };
  let html;
  if (state.mode === 'dir') html = `a ＝ (${A.x}, ${A.y})、d ＝ (${d.x}, ${d.y})<br>p ＝ a ＋ ${fmt(t, 2)}d ＝ (<b></b>)<br>媒介変数表示：x ＝ ${A.x} ＋ ${d.x}t、y ＝ ${A.y} ＋ ${d.y}t`;
  else if (state.mode === 'two') html = `p ＝ (1 − ${fmt(t, 2)})a ＋ ${fmt(t, 2)}b ＝ (<b></b>)<br>${Math.abs(t - 0.5) < 1e-9 ? 'P は AB の中点' : t >= 0 && t <= 1 ? `P は AB を ${fmt(t, 2)} : ${fmt(1 - t, 2)} に内分` : 'P は線分 AB の外（延長上）'}`;
  else html = `|p − c| ＝ ${fmt(state.r, 2)}<br>(x − ${A.x})² ＋ (y − ${A.y})² ＝ ${fmt(state.r ** 2, 3)}<br>P ＝ (<b></b>)`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), `${fmt(Q.x, 3)}, ${fmt(Q.y, 3)}`, hidden);
  redraw();
}
let raf = 0;
function tick() {
  if (state.mode === 'circ') { state.th += 0.05; if (state.th > 2 * Math.PI + 0.05) { state.th = 0; return update(); } }
  else { state.t += 0.05; if (state.t > 3) { state.t = 3; return update(); } }
  const Q = P(); state.trail.push([Q.x, Q.y]); update(); raf = requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.trail = []; if (state.mode === 'circ') state.th = 0; else state.t = -3; raf = requestAnimationFrame(tick); });
$('clearBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.trail = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.trail = []; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); state.trail = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('vector-equation', (v, { entered }) => {
  if (entered) { if (['dir', 'two', 'circ'].includes(v.mode)) state.mode = v.mode; state.trail = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 三角形の面積と三角比（数Ⅰ (2) 図形と計量）
 * 2 辺とその間の角：S ＝ ½ bc sin A、a² ＝ b² ＋ c² − 2bc cos A。3 辺：cos A ＝ (b² ＋ c² − a²) ÷ 2bc、ヘロンの公式。
 * 内接円の半径 r ＝ 2S ÷ (a ＋ b ＋ c)、中心は角の二等分線の交点。外接円の半径 R ＝ a ÷ (2 sin A)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { mode: 'sas', a: 6, b: 5, c: 7, A: 60, h: true, inc: false, out: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 11, ymin: -1, ymax: 8 });
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
function tri() {
  let { a, b, c, A } = state;
  if (state.mode === 'sas') a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(rad(A)));
  else { const cA = (b * b + c * c - a * a) / (2 * b * c); if (cA <= -1 || cA >= 1) return null; A = deg(Math.acos(cA)); }
  // A を原点、AB を x 軸に
  const PA = { x: 0, y: 0 }, PB = { x: c, y: 0 }, PC = { x: b * Math.cos(rad(A)), y: b * Math.sin(rad(A)) };
  const S = 0.5 * b * c * Math.sin(rad(A)), s = (a + b + c) / 2, r = S / s, R = a / (2 * Math.sin(rad(A)));
  return { a, b, c, A, PA, PB, PC, S, s, r, R };
}
function draw() {
  const t = tri(), hidden = lesson.answer !== 'show';
  if (!t) { plane.begin(); plane.text('三角形ができない（2 辺の和が残りの辺より長くない）', 5, 4, { align: 'center', size: 15, bold: true, color: COLORS.red }); return; }
  const xs = [t.PA.x, t.PB.x, t.PC.x], ys = [0, t.PC.y];
  let v = { xmin: Math.min(...xs) - 1, xmax: Math.max(...xs) + 1, ymin: -1, ymax: Math.max(...ys) + 1 };
  if (state.out) { const O = G.circumcenter(t.PA, t.PB, t.PC); v = { xmin: Math.min(v.xmin, O.x - t.R - 0.5), xmax: Math.max(v.xmax, O.x + t.R + 0.5), ymin: Math.min(v.ymin, O.y - t.R - 0.5), ymax: Math.max(v.ymax, O.y + t.R + 0.5) }; }
  plane.setView(v);
  plane.begin(); plane.grid();
  const { PA, PB, PC } = t;
  plane.poly([[PA.x, PA.y], [PB.x, PB.y], [PC.x, PC.y]], { close: true, fill: 'rgba(31,122,209,0.12)', color: COLORS.ink, width: 2.5 });
  if (state.h) { plane.segment(PC.x, PC.y, PC.x, 0, { color: COLORS.red, width: 2, dash: [6, 4] }); if (PC.x < 0 || PC.x > t.c) plane.segment(PC.x, 0, PC.x < 0 ? 0 : t.c, 0, { color: COLORS.soft, width: 1.5, dash: [3, 3] }); G.angleMark(plane, { x: PC.x + 1, y: 0 }, { x: PC.x, y: 0 }, PC, { r: 10, color: COLORS.red, right: true }); plane.text(`高さ b sin A ＝ ${fmt(t.b * Math.sin(rad(t.A)), 2)}`, PC.x, PC.y / 2, { dx: 8, size: 12, color: COLORS.red }); }
  if (state.inc) { const I = G.incenter(PA, PB, PC); plane.circle(I.x, I.y, t.r, { color: COLORS.second, width: 2 }); plane.point(I.x, I.y, { r: 4, color: COLORS.second }); if (!hidden) plane.text(`r ＝ ${fmt(t.r, 2)}`, I.x, I.y, { dx: 6, dy: -8, size: 12, color: COLORS.second }); }
  if (state.out) { const O = G.circumcenter(PA, PB, PC); plane.circle(O.x, O.y, t.R, { color: COLORS.third, width: 2 }); plane.point(O.x, O.y, { r: 4, color: COLORS.third }); if (!hidden) plane.text(`R ＝ ${fmt(t.R, 2)}`, O.x, O.y, { dx: 6, dy: -8, size: 12, color: COLORS.third }); }
  G.angleMark(plane, PB, PA, PC, { r: 24, color: COLORS.warm, label: `${fmt(t.A, 1)}°`, labelGap: 18 });
  const cen = G.centroid(PA, PB, PC);
  for (const [n, p] of [['A', PA], ['B', PB], ['C', PC]]) { plane.point(p.x, p.y, { r: 5, color: COLORS.ink }); G.vertexLabel(plane, n, p, cen); }
  G.edgeLabel(plane, `c ＝ ${fmt(t.c, 2)}`, PA, PB, cen, { size: 13 });
  G.edgeLabel(plane, `b ＝ ${fmt(t.b, 2)}`, PA, PC, cen, { size: 13 });
  G.edgeLabel(plane, `a ＝ ${fmt(t.a, 2)}`, PB, PC, cen, { size: 13 });
}
const redraw = redrawer(draw);

function update() {
  const t = tri(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('ARow').hidden = state.mode !== 'sas'; $('aRow').hidden = state.mode !== 'sss';
  for (const k of ['a', 'b', 'c', 'A']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = k === 'A' ? `${fmt(state[k], 1)}°` : fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  $('hChk').checked = state.h; $('inChk').checked = state.inc; $('outChk').checked = state.out;
  if (!t) { $('calc').textContent = '三角形ができません'; redraw(); return; }
  const sA = Math.sin(rad(t.A));
  let html = state.mode === 'sas'
    ? `S ＝ ½ × ${fmt(t.b, 2)} × ${fmt(t.c, 2)} × sin ${fmt(t.A, 1)}° ＝ ½ × ${fmt(t.b, 2)} × ${fmt(t.c, 2)} × ${fmt(sA, 4)} ＝ <b></b><br>a² ＝ b² ＋ c² − 2bc cos A より a ＝ ${fmt(t.a, 3)}<br>`
    : `cos A ＝ (b² ＋ c² − a²) ÷ 2bc ＝ ${fmt(Math.cos(rad(t.A)), 4)}、A ＝ ${fmt(t.A, 2)}°<br>ヘロンの公式：s ＝ ${fmt(t.s, 3)}<br>S ＝ √(${fmt(t.s, 2)} × ${fmt(t.s - t.a, 2)} × ${fmt(t.s - t.b, 2)} × ${fmt(t.s - t.c, 2)}) ＝ <b></b><br>`;
  html += `内接円の半径 r ＝ 2S ÷ (a ＋ b ＋ c) ＝ <span></span><br>外接円の半径 R ＝ a ÷ (2 sin A) ＝ <i></i>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), fmt(t.S, 3), hidden);
  hideable($('calc').querySelector('span'), fmt(t.r, 3), hidden);
  hideable($('calc').querySelector('i'), fmt(t.R, 3), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; if (state.mode === 'sss') { const t = tri(); if (t) state.a = Math.round(t.a * 10) / 10; } update(); }));
for (const k of ['a', 'b', 'c', 'A']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('hChk').addEventListener('change', (e) => { state.h = e.target.checked; update(); });
$('inChk').addEventListener('change', (e) => { state.inc = e.target.checked; update(); });
$('outChk').addEventListener('change', (e) => { state.out = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('triangle-area-trig', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'sas' || v.mode === 'sss') state.mode = v.mode;
    for (const k of ['a', 'b', 'c', 'A']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
    state.inc = !!v.incircle; state.out = !!v.circum;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

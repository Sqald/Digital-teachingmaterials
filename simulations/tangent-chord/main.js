'use strict';

/*
 * 接弦定理（数A (3) 図形の性質）
 * 中心 O・半径 3 の円。A・B・C は円周上の角度で持つ。A での接線の向きのうち、直線 AB について C と反対側の向き T を使い、∠BAT ＝ ∠ACB を確かめる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const R = 3;
const state = { a: -90, b: 20, c: 150, slide: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5.5, xmax: 5.5, ymin: -4.5, ymax: 4.5 });
const pt = (d) => ({ x: R * Math.cos(G.rad(d)), y: R * Math.sin(G.rad(d)) });
const angOf = (x, y) => Math.round(G.deg(Math.atan2(y, x)));
draggable(plane, ['a', 'b', 'c'].map((k) => ({ get: () => pt(state[k]), set: (x, y) => { if (lesson.lock && k !== 'c') return; state[k] = angOf(x, y); update(); } })), () => {});
function geo() {
  const A = pt(state.a), B = pt(state.b), C = pt(state.c), t = { x: -Math.sin(G.rad(state.a)), y: Math.cos(G.rad(state.a)) };
  const side = (P) => Math.sign(G.cross(G.sub(B, A), G.sub(P, A)));
  let T = G.add(A, G.mul(t, 4)), T2 = G.add(A, G.mul(t, -4));
  if (side(T) === side(C)) [T, T2] = [T2, T];
  return { A, B, C, T, T2, tan: G.angleAt(T, A, B), ins: G.angleAt(A, C, B) };
}
function draw() {
  const g = geo(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  plane.circle(0, 0, R, { color: COLORS.ink, width: 2.5 });
  plane.point(0, 0, { r: 3, color: COLORS.soft });
  plane.segment(g.T2.x, g.T2.y, g.T.x, g.T.y, { color: COLORS.second, width: 2.5 });
  plane.text('T', g.T.x, g.T.y, { dx: 8, size: 14, bold: true, color: COLORS.second }); plane.text('T′', g.T2.x, g.T2.y, { dx: 8, size: 14, bold: true, color: COLORS.second });
  plane.segment(g.A.x, g.A.y, g.B.x, g.B.y, { color: COLORS.ink, width: 2.5 });
  plane.segment(g.C.x, g.C.y, g.A.x, g.A.y, { color: COLORS.main, width: 2 }); plane.segment(g.C.x, g.C.y, g.B.x, g.B.y, { color: COLORS.main, width: 2 });
  G.angleMark(plane, g.T, g.A, g.B, { r: 28, color: COLORS.red, fill: 'rgba(208,64,43,0.18)', label: hidden ? '？' : `${fmt(g.tan, 1)}°`, labelGap: 22 });
  G.angleMark(plane, g.A, g.C, g.B, { r: 26, color: COLORS.main, fill: 'rgba(31,122,209,0.18)', label: `${fmt(g.ins, 1)}°`, labelGap: 20 });
  for (const [n, P] of [['A', g.A], ['B', g.B], ['C', g.C]]) { plane.point(P.x, P.y, { r: 6, color: COLORS.ink }); G.vertexLabel(plane, n, P, { x: 0, y: 0 }); }
}
const redraw = redrawer(draw);
function update() {
  const g = geo(), hidden = lesson.answer !== 'show';
  $('slideChk').checked = state.slide;
  $('calc').innerHTML = `円周角 ∠ACB ＝ ${fmt(g.ins, 1)}°<br>接線と弦の角 ∠BAT ＝ <b></b><br><small>弧 AB（C をふくまない方）の中心角 ＝ ${fmt(2 * g.ins, 1)}°</small>`;
  hideable($('calc').querySelector('b'), `${fmt(g.tan, 1)}°`, hidden);
  redraw();
}
let raf = 0;
function slide() {
  if (!state.slide) return;
  // C を A に向かって円周上を動かす（B をふくまない方の弧で）
  let d = ((state.a - state.c + 540) % 360) - 180;
  if (Math.abs(d) < 2) { state.slide = false; update(); return; }
  state.c += Math.sign(d) * Math.min(1.2, Math.abs(d) * 0.04 + 0.2);
  update(); raf = requestAnimationFrame(slide);
}
$('slideChk').addEventListener('change', (e) => { state.slide = e.target.checked; cancelAnimationFrame(raf); if (state.slide) slide(); else update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('tangent-chord', (v, { entered }) => {
  if (entered) { state.slide = false; if (v.reset) { state.a = -90; state.b = 20; state.c = 150; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

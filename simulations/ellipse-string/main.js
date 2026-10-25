'use strict';

/*
 * 楕円・双曲線・放物線の定義（数C (3) 平面上の曲線）
 * 楕円 (a cos θ, b sin θ)、双曲線 (a/cos θ, b tan θ)（2 本の枝）、放物線 (p t², 2p t)。焦点 (±c, 0)、放物線は焦点 (p, 0)・準線 x ＝ −p（c を p として使う）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'ell', a: 5, c: 3, t: 60, trail: [], drawing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -6, ymax: 6 });
const rad = (d) => (d * Math.PI) / 180;
function P(t = state.t) {
  const { a, c } = state, th = rad(t);
  if (state.mode === 'ell') { const b = Math.sqrt(Math.max(0, a * a - c * c)); return { x: a * Math.cos(th), y: b * Math.sin(th) }; }
  // 双曲線：0〜180° で右の枝、180〜360° で左の枝を下から上へ
  if (state.mode === 'hyp') { const b = Math.sqrt(Math.max(0, c * c - a * a)), s = t < 180 ? 1 : -1, u = ((t % 180) / 180) * 4 - 2; return { x: s * a * Math.cosh(u), y: b * Math.sinh(u) }; }
  const p = Math.max(0.25, c), u = (t - 180) / 60; return { x: p * u * u, y: 2 * p * u };
}
const d = (A, B) => Math.hypot(A.x - B.x, A.y - B.y);
function valid() { const { a, c } = state; if (state.mode === 'ell') return c < a; if (state.mode === 'hyp') return c > a; return true; }
function draw() {
  const hidden = lesson.answer !== 'show', { a, c } = state, Q = P();
  plane.begin(); plane.grid(); plane.axes();
  if (!valid()) { plane.text(state.mode === 'ell' ? 'c ＜ a にしよう（焦点はひもより内側）' : 'c ＞ a にしよう', 0, 4.5, { align: 'center', size: 14, bold: true, color: COLORS.red }); }
  if (!hidden && valid()) {
    const pts = []; const pts2 = [];
    if (state.mode === 'hyp') { for (let u = -2.5; u <= 2.5; u += 0.02) { const b = Math.sqrt(c * c - a * a); pts.push([a * Math.cosh(u), b * Math.sinh(u)]); pts2.push([-a * Math.cosh(u), b * Math.sinh(u)]); } const b = Math.sqrt(c * c - a * a); plane.func((x) => (b / a) * x, { color: COLORS.soft, width: 1, dash: [5, 4] }); plane.func((x) => (-b / a) * x, { color: COLORS.soft, width: 1, dash: [5, 4] }); }
    else for (let t = 0; t <= 360; t += 1) pts.push([P(t).x, P(t).y]);
    plane.poly(pts, { color: 'rgba(31,122,209,0.35)', width: 2 }); if (pts2.length) plane.poly(pts2, { color: 'rgba(31,122,209,0.35)', width: 2 });
  }
  // 跡（双曲線の枝が変わる所は null で区切る）
  let seg = [];
  for (const q of [...state.trail, null]) { if (q) seg.push(q); else { if (seg.length > 1) plane.poly(seg, { color: COLORS.main, width: 3 }); seg = []; } }
  if (!valid()) return;
  if (state.mode === 'par') {
    const p = Math.max(0.25, c), F = { x: p, y: 0 };
    plane.segment(-p, -6, -p, 6, { color: COLORS.third, width: 2 }); plane.text('準線', -p, 5.5, { dx: 6, size: 12, color: COLORS.third });
    plane.segment(Q.x, Q.y, F.x, F.y, { color: COLORS.red, width: 2.5 }); plane.segment(Q.x, Q.y, -p, Q.y, { color: COLORS.warm, width: 2.5 });
    plane.point(F.x, F.y, { r: 6, color: COLORS.ink, label: 'F' });
  } else {
    const F = { x: c, y: 0 }, G = { x: -c, y: 0 };
    plane.segment(Q.x, Q.y, F.x, F.y, { color: COLORS.red, width: 2.5 }); plane.segment(Q.x, Q.y, G.x, G.y, { color: COLORS.warm, width: 2.5 });
    plane.point(F.x, F.y, { r: 6, color: COLORS.ink, label: 'F' }); plane.point(G.x, G.y, { r: 6, color: COLORS.ink, label: 'F′' });
  }
  plane.point(Q.x, Q.y, { r: 7, color: COLORS.main, label: 'P' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, c } = state, Q = P(), par = state.mode === 'par';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('aRow').hidden = par; $('cName').textContent = par ? 'p' : 'c';
  for (const k of ['a', 'c', 't']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = k === 't' ? `${state[k]}°` : fmt(state[k], 2); }
  $('aR').disabled = $('cR').disabled = lesson.lock;
  let html;
  if (!valid()) { $('calc').textContent = '焦点の位置を変えよう'; redraw(); return; }
  if (state.mode === 'ell') { const b = Math.sqrt(a * a - c * c); html = `PF ＝ ${fmt(d(Q, { x: c, y: 0 }), 3)}、PF′ ＝ ${fmt(d(Q, { x: -c, y: 0 }), 3)}<br>和 ＝ ${fmt(d(Q, { x: c, y: 0 }) + d(Q, { x: -c, y: 0 }), 3)}（＝ 2a ＝ ${fmt(2 * a, 2)}）<br>方程式：<b></b>`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), `x²/${fmt(a * a, 2)} ＋ y²/${fmt(b * b, 2)} ＝ 1（b ＝ √(a² − c²) ＝ ${fmt(b, 3)}）`, hidden); redraw(); return; }
  else if (state.mode === 'hyp') { const b = Math.sqrt(c * c - a * a); html = `PF ＝ ${fmt(d(Q, { x: c, y: 0 }), 3)}、PF′ ＝ ${fmt(d(Q, { x: -c, y: 0 }), 3)}<br>差 ＝ ${fmt(Math.abs(d(Q, { x: c, y: 0 }) - d(Q, { x: -c, y: 0 })), 3)}（＝ 2a ＝ ${fmt(2 * a, 2)}）<br>方程式：<b></b>`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), `x²/${fmt(a * a, 2)} − y²/${fmt(b * b, 2)} ＝ 1、漸近線 y ＝ ±${fmt(b / a, 3)}x`, hidden); redraw(); return; }
  else { const p = Math.max(0.25, c); html = `PF ＝ ${fmt(d(Q, { x: p, y: 0 }), 3)}、準線までの距離 ＝ ${fmt(Q.x + p, 3)}<br>方程式：<b></b>`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), `y² ＝ ${fmt(4 * p, 2)}x`, hidden); redraw(); return; }
}
let raf = 0;
function tick() { const before = state.t; state.t = (state.t + 2) % 361; if (state.mode === 'hyp' && before < 180 && state.t >= 180) state.trail.push(null); const Q = P(); state.trail.push([Q.x, Q.y]); update(); if (state.trail.length < 180) raf = requestAnimationFrame(tick); }
$('drawBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.trail = []; state.t = 0; raf = requestAnimationFrame(tick); });
$('clearBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.trail = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.trail = []; if (state.mode === 'hyp') { state.a = 2; state.c = 3; } else if (state.mode === 'ell') { state.a = 5; state.c = 3; } else state.c = 1.5; update(); }));
for (const k of ['a', 'c', 't']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k !== 't') state.trail = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ellipse-string', (v, { entered }) => {
  if (entered && ['ell', 'hyp', 'par'].includes(v.mode)) { state.mode = v.mode; state.trail = []; if (v.mode === 'hyp') { state.a = 2; state.c = 3; } else if (v.mode === 'ell') { state.a = 5; state.c = 3; } else state.c = 1.5; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

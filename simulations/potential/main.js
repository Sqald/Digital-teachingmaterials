'use strict';

/*
 * 電位と等電位線（物理 (3) 電場と電位）
 * 点電荷 Qᵢ（k ＝ 1 とした単位）の電位 V ＝ Σ Qᵢ / rᵢ。等電位線は Plane.contour、電気力線は正の電荷のまわりから E ＝ −∇V にそってたどる（負しかないときは負から逆向き）。
 * 平行板は、x ＝ ±3 の極板の間で V ＝ −2x（一様な電場）。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PRE = { one: [[0, 0, 2]], dipole: [[-2, 0, 2], [2, 0, -2]], same: [[-2, 0, 2], [2, 0, 2]], plate: [] };
const state = { p: 'dipole', Q: PRE.dipole.map((c) => c.slice()), A: { x: -1, y: 2.5 }, B: { x: 1, y: -2 }, q: 1, eq: true, fl: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -4.5, ymax: 4.5 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function V(x, y) { if (state.p === 'plate') return -2 * Math.max(-3, Math.min(3, x)); let s = 0; for (const [cx, cy, q] of state.Q) { const r = Math.hypot(x - cx, y - cy); s += q / Math.max(r, 0.08); } return s; }
function E(x, y) { if (state.p === 'plate') return Math.abs(x) <= 3 ? [2, 0] : [0, 0]; let ex = 0, ey = 0; for (const [cx, cy, q] of state.Q) { const dx = x - cx, dy = y - cy, r3 = Math.max(Math.hypot(dx, dy), 0.08) ** 3; ex += (q * dx) / r3; ey += (q * dy) / r3; } return [ex, ey]; }
const handles = [0, 1].map((i) => ({ get: () => (state.Q[i] ? { x: state.Q[i][0], y: state.Q[i][1] } : { x: 99, y: 99 }), set: (x, y) => { if (lesson.lock || !state.Q[i]) return; state.Q[i][0] = Math.round(x * 2) / 2; state.Q[i][1] = Math.round(y * 2) / 2; update(); }, enabled: () => !!state.Q[i] }));
draggable(plane, [...handles, { get: () => state.A, set: (x, y) => { state.A = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }, { get: () => state.B, set: (x, y) => { state.B = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }], () => {});
function fieldLine(x, y, dir) { const pts = [[x, y]]; for (let k = 0; k < 600; k++) { const [ex, ey] = E(x, y), m = Math.hypot(ex, ey); if (m < 1e-6) break; x += (dir * 0.04 * ex) / m; y += (dir * 0.04 * ey) / m; pts.push([x, y]); if (Math.abs(x) > 6.5 || Math.abs(y) > 5 || state.Q.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.15)) break; } return pts; }
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  if (state.p === 'plate') { plane.rect(-3.2, -3.5, -3, 3.5, { fill: '#d0402b' }); plane.rect(3, -3.5, 3.2, 3.5, { fill: '#1f7ad1' }); plane.text('＋', -3.1, 3.8, { align: 'center', size: 14, bold: true, color: '#d0402b', bg: false }); plane.text('−', 3.1, 3.8, { align: 'center', size: 14, bold: true, color: '#1f7ad1', bg: false }); }
  if (!hidden) {
    if (state.eq) { const levels = state.p === 'plate' ? [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] : [-4, -2, -1, -0.5, -0.25, 0.25, 0.5, 1, 2, 4]; plane.contour(V, levels, { color: (L) => (L > 0 ? 'rgba(208,64,43,0.55)' : L < 0 ? 'rgba(31,122,209,0.6)' : 'rgba(91,102,114,0.6)'), width: 1.5, nx: 160, labels: (L) => fmt(L, 2) }); if (state.p !== 'plate') plane.contour(V, [0], { color: 'rgba(91,102,114,0.6)', width: 1.5, nx: 160, dash: [5, 4] }); }
    if (state.fl) {
      const col = 'rgba(226,112,58,0.85)';
      if (state.p === 'plate') { for (let y = -3; y <= 3; y += 0.75) plane.vector(-3, y, 3, y, { color: col, width: 1.5 }); }
      else { const pos = state.Q.filter((c) => c[2] > 0), src = pos.length ? pos : state.Q, dir = pos.length ? 1 : -1; for (const [cx, cy, q] of src) { const n = Math.round(6 * Math.abs(q)); for (let k = 0; k < n; k++) { const a = (2 * Math.PI * (k + 0.5)) / n; plane.poly(fieldLine(cx + 0.2 * Math.cos(a), cy + 0.2 * Math.sin(a), dir), { color: col, width: 1.5 }); } } }
    }
  }
  sketch.draw();
  for (const [cx, cy, q] of state.Q) { plane.circle(cx, cy, 0.28, { fill: q > 0 ? '#d0402b' : '#1f7ad1' }); plane.text(q > 0 ? '＋' : '−', cx, cy, { align: 'center', size: 14, bold: true, color: '#fff', bg: false, dy: 5 }); }
  plane.point(state.A.x, state.A.y, { r: 6, color: COLORS.second, label: 'A' }); plane.point(state.B.x, state.B.y, { r: 6, color: '#7a4fc0', label: 'B' });
  plane.segment(state.A.x, state.A.y, state.B.x, state.B.y, { color: 'rgba(91,102,114,0.5)', width: 1.5, dash: [4, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', VA = V(state.A.x, state.A.y), VB = V(state.B.x, state.B.y), W = state.q * (VA - VB);
  document.querySelectorAll('#presetSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.p); b.disabled = lesson.lock && b.dataset.p !== state.p; });
  $('qR').value = state.q; $('qV').textContent = fmt(state.q, 1); $('eqChk').checked = state.eq; $('flChk').checked = state.fl;
  $('calc').innerHTML = `電位（k ＝ 1 とした値）：V_A ＝ <b></b>、V_B ＝ <span></span><br>q を A から B へ運ぶとき電場がする仕事 W ＝ q(V_A − V_B) ＝ <i></i><br><small>（外から加える仕事は −W）</small>`;
  hideable($('calc').querySelector('b'), fmt(VA, 3), hidden);
  hideable($('calc').querySelector('span'), fmt(VB, 3), hidden);
  hideable($('calc').querySelector('i'), fmt(W, 3), hidden);
  redraw();
}
document.querySelectorAll('#presetSeg button').forEach((b) => b.addEventListener('click', () => { state.p = b.dataset.p; state.Q = PRE[state.p].map((c) => c.slice()); sketch.clear(); update(); }));
$('qR').addEventListener('input', (e) => { state.q = Number(e.target.value); update(); });
$('eqChk').addEventListener('change', (e) => { state.eq = e.target.checked; update(); });
$('flChk').addEventListener('change', (e) => { state.fl = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('potential', (v, { entered }) => {
  if (entered) { if (PRE[v.preset]) { state.p = v.preset; state.Q = PRE[state.p].map((c) => c.slice()); } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

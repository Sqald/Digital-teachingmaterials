'use strict';

/*
 * 平面内の衝突（物理 (1) 運動量）
 * 白球（m₁、半径 r）が速さ 1 で x 方向に進み、止まっている赤球（m₂）に、中心のずれ b（直径 2r に対する割合）で当たる。
 * 接触したとき中心を結ぶ向き n の成分だけが変わる（摩擦なし）：u₁ₙ′ ＝ (m₁ − e m₂)u₁ₙ/(m₁ ＋ m₂)、u₂ₙ′ ＝ (1 ＋ e)m₁u₁ₙ/(m₁ ＋ m₂)。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const r = 0.45, V = 1;
const state = { b: 0.5, m1: 1, m2: 1, e: 1, t: -1, vec: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -3.6, ymax: 3.6 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function solve() {
  const d = 2 * r, by = state.b * d, cx = -Math.sqrt(d * d - by * by), A0 = [cx, by], n = [-cx / d, -by / d];
  const u1n = V * n[0], { m1, m2, e } = state, a = ((m1 - e * m2) * u1n) / (m1 + m2), bb = ((1 + e) * m1 * u1n) / (m1 + m2);
  const v1 = [V - (u1n - a) * n[0], -(u1n - a) * n[1]], v2 = [bb * n[0], bb * n[1]];
  return { A0, n, v1, v2, tc: (cx + 5) / V };
}
function pos(t) { const S = solve(), start = [-5, S.A0[1]]; if (t < S.tc) return [[start[0] + V * t, start[1]], [0, 0], false]; const s = t - S.tc; return [[S.A0[0] + S.v1[0] * s, S.A0[1] + S.v1[1] * s], [S.v2[0] * s, S.v2[1] * s], true]; }
const ang = (v) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
function draw() {
  const hidden = lesson.answer !== 'show', S = solve(), t = Math.max(0, state.t), [A, B, hit] = pos(t);
  plane.begin(); plane.rect(-6, -3.6, 6, 3.6, { fill: '#2f7d55' });
  plane.segment(-6, 0, 6, 0, { color: 'rgba(255,255,255,0.15)', width: 1 });
  plane.segment(-5, S.A0[1], S.A0[0], S.A0[1], { color: 'rgba(255,255,255,0.4)', width: 1.5, dash: [5, 4] });
  if (!hidden || (state.t >= 0 && hit)) {
    const s = hidden ? Math.max(0, t - S.tc) : 8;
    plane.segment(S.A0[0], S.A0[1], S.A0[0] + S.v1[0] * s, S.A0[1] + S.v1[1] * s, { color: 'rgba(255,255,255,0.7)', width: 2, dash: [5, 4] });
    plane.segment(0, 0, S.v2[0] * s, S.v2[1] * s, { color: 'rgba(255,140,120,0.9)', width: 2, dash: [5, 4] });
  }
  if (!hidden) { plane.circle(S.A0[0], S.A0[1], r, { color: 'rgba(255,255,255,0.35)', width: 1.5 }); plane.segment(S.A0[0], S.A0[1], 0, 0, { color: '#ffd34d', width: 1.5, dash: [3, 3] }); }
  sketch.draw();
  plane.circle(B[0], B[1], r, { fill: '#d0402b' }); plane.circle(A[0], A[1], r, { fill: '#f4f1e8' });
  if (state.vec && (!hidden || (state.t >= 0 && hit))) {
    const o = [3.3, -2.9], k = 1.6, p = [state.m1 * V * k, 0], p1 = [state.m1 * S.v1[0] * k, state.m1 * S.v1[1] * k], p2 = [state.m2 * S.v2[0] * k, state.m2 * S.v2[1] * k];
    plane.rect(o[0] - 0.4, o[1] - 0.6, 6, o[1] + 2.4, { fill: 'rgba(255,255,255,0.85)' });
    plane.vector(o[0], o[1], o[0] + p[0], o[1] + p[1], { color: COLORS.ink, width: 2.5 });
    plane.vector(o[0], o[1], o[0] + p1[0], o[1] + p1[1], { color: '#5b6672', width: 2.5 });
    plane.vector(o[0] + p1[0], o[1] + p1[1], o[0] + p1[0] + p2[0], o[1] + p1[1] + p2[1], { color: COLORS.red, width: 2.5 });
    plane.text('運動量：黒 ＝ 灰 ＋ 赤', o[0] - 0.3, o[1] + 2.2, { size: 11, bold: true, bg: false });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = solve(), a1 = ang(S.v1), a2 = ang(S.v2), K0 = 0.5 * state.m1 * V * V, K1 = 0.5 * state.m1 * Math.hypot(...S.v1) ** 2 + 0.5 * state.m2 * Math.hypot(...S.v2) ** 2;
  for (const [id, k, f] of [['bR', 'b', (v) => fmt(v, 2)], ['m1R', 'm1', (v) => `${fmt(v, 1)} kg`], ['m2R', 'm2', (v) => `${fmt(v, 1)} kg`], ['eR', 'e', (v) => fmt(v, 2)]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'bR'; }
  $('vecChk').checked = state.vec;
  $('calc').innerHTML = `白球の速さ 1 m/s（はじめ）<br>白球：<b></b><br>赤球：<span></span><br>2 球の分かれる角度：<i></i><br>運動エネルギー ${fmt(K0, 3)} J → ${hidden ? '？' : `${fmt(K1, 3)} J`}`;
  hideable($('calc').querySelector('b'), `${fmt(Math.hypot(...S.v1), 3)} m/s、向き ${fmt(a1, 1)}°`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(Math.hypot(...S.v2), 3)} m/s、向き ${fmt(a2, 1)}°`, hidden);
  hideable($('calc').querySelector('i'), Math.hypot(...S.v1) < 1e-6 ? '白球は止まる' : `${fmt(Math.abs(a1 - a2), 1)}°`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0 && state.t < 14) { state.t += dt * 1.6; draw(); if (lesson.answer !== 'show') update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.t = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = -1; update(); });
for (const [id, k] of [['bR', 'b'], ['m1R', 'm1'], ['m2R', 'm2'], ['eR', 'e']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; update(); });
$('vecChk').addEventListener('change', (e) => { state.vec = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('collision-2d', (v, { entered }) => {
  if (entered) { for (const k of ['b', 'm1', 'm2', 'e']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

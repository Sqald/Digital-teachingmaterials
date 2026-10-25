'use strict';

/*
 * 極座標と極方程式（数C (3) 平面上の曲線）
 * r ＝ f(θ) を θ ＝ 0 から今の θ までかく（r ＜ 0 は反対向きの点）。レムニスケート r² ＝ a² cos 2θ は cos 2θ ≧ 0 の所だけ（±r）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C = {
  circle: { f: (t, a) => 2 * a * Math.cos(t), s: 'r ＝ 2a cos θ' },
  cardioid: { f: (t, a) => a * (1 + Math.cos(t)), s: 'r ＝ a(1 ＋ cos θ)' },
  rose: { f: (t, a, k) => a * Math.cos(k * t), s: 'r ＝ a cos kθ' },
  spiral: { f: (t, a) => (a * t) / 3, s: 'r ＝ aθ/3' },
  lemn: { f: (t, a) => { const c = Math.cos(2 * t); return c >= 0 ? a * Math.sqrt(c) : NaN; }, s: 'r² ＝ a² cos 2θ' },
};
const state = { c: 'cardioid', a: 2, k: 3, deg: 360 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -5, ymax: 5 });
function draw() {
  const { a, k } = state, f = C[state.c].f, T = (state.deg * Math.PI) / 180, hidden = lesson.answer !== 'show';
  plane.begin();
  for (let r = 1; r <= 5; r++) plane.circle(0, 0, r, { color: '#e6e9ed', width: 1 });
  for (let d = 0; d < 360; d += 30) { const t = (d * Math.PI) / 180; plane.segment(0, 0, 6 * Math.cos(t), 6 * Math.sin(t), { color: '#eef1f4', width: 1 }); plane.text(`${d}°`, 4.6 * Math.cos(t), 4.6 * Math.sin(t), { align: 'center', size: 10, color: COLORS.soft, bg: false }); }
  plane.axes({ xFormat: () => '', yFormat: () => '' });
  if (!hidden) { const pts = []; for (let t = 0; t <= 4 * Math.PI; t += 0.01) { const r = f(t, a, k); if (Number.isFinite(r)) pts.push([r * Math.cos(t), r * Math.sin(t)]); else if (pts.length) { plane.poly(pts.splice(0), { color: 'rgba(31,122,209,0.2)', width: 1.5 }); } } if (pts.length) plane.poly(pts, { color: 'rgba(31,122,209,0.2)', width: 1.5 }); }
  const seg = []; for (let t = 0; t <= T + 1e-9; t += 0.01) { const r = f(t, a, k); if (Number.isFinite(r)) seg.push([r * Math.cos(t), r * Math.sin(t)]); else if (seg.length) plane.poly(seg.splice(0), { color: COLORS.main, width: 3 }); }
  if (seg.length > 1) plane.poly(seg, { color: COLORS.main, width: 3 });
  if (state.c === 'lemn') { const pts2 = []; for (let t = 0; t <= T; t += 0.01) { const r = f(t, a, k); if (Number.isFinite(r)) pts2.push([-r * Math.cos(t), -r * Math.sin(t)]); else if (pts2.length) plane.poly(pts2.splice(0), { color: COLORS.main, width: 3 }); } if (pts2.length > 1) plane.poly(pts2, { color: COLORS.main, width: 3 }); }
  const r = f(T, a, k);
  plane.segment(0, 0, 6 * Math.cos(T), 6 * Math.sin(T), { color: 'rgba(226,112,58,0.5)', width: 1.5, dash: [5, 4] });
  if (Number.isFinite(r)) { plane.segment(0, 0, r * Math.cos(T), r * Math.sin(T), { color: COLORS.warm, width: 2.5 }); plane.point(r * Math.cos(T), r * Math.sin(T), { r: 6, color: COLORS.red }); }
}
const redraw = redrawer(draw);
function update() {
  const { a, k } = state, f = C[state.c].f, T = (state.deg * Math.PI) / 180, r = f(T, a, k), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#curveSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.c); b.disabled = lesson.lock && b.dataset.c !== state.c; });
  $('kRow').hidden = state.c !== 'rose';
  for (const key of ['a', 'k']) { $(`${key}R`).value = state[key]; $(`${key}V`).textContent = fmt(state[key], 1); $(`${key}R`).disabled = lesson.lock; }
  $('tR').value = state.deg; $('tV').textContent = `${state.deg}°`;
  $('calc').innerHTML = `${C[state.c].s}<br>θ ＝ ${state.deg}° のとき r ＝ ${Number.isFinite(r) ? fmt(r, 3) : 'なし'}${Number.isFinite(r) && r < 0 ? '（負なので反対向き）' : ''}<br>直交座標：(x, y) ＝ <b></b>${state.c === 'rose' ? `<br>葉の数：<span></span>` : ''}`;
  hideable($('calc').querySelector('b'), Number.isFinite(r) ? `(${fmt(r * Math.cos(T), 3)}, ${fmt(r * Math.sin(T), 3)})` : '－', hidden);
  if (state.c === 'rose') hideable($('calc').querySelector('span'), `${k % 2 ? k : 2 * k} 枚`, hidden);
  redraw();
}
let raf = 0;
function tick() { state.deg += 3; if (state.deg >= 720) { state.deg = 720; update(); return; } update(); raf = requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.deg = 0; raf = requestAnimationFrame(tick); });
document.querySelectorAll('#curveSeg button').forEach((b) => b.addEventListener('click', () => { state.c = b.dataset.c; update(); }));
for (const key of ['a', 'k']) $(`${key}R`).addEventListener('input', (e) => { state[key] = Number(e.target.value); update(); });
$('tR').addEventListener('input', (e) => { state.deg = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('polar-coordinates', (v, { entered }) => {
  if (entered) { if (C[v.curve]) state.c = v.curve; const k = Number(v.k); if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = Math.round(k); state.deg = 360; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

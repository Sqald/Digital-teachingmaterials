'use strict';

/*
 * 1 の n 乗根と正多角形（数C (2) 複素数平面）
 * ωᵏ ＝ cos(2πk/n) ＋ i sin(2πk/n)。きりのよい値は √ を使って表す（n ＝ 3, 4, 6, 8, 12 など）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 6, k: 1, poly: true, anim: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1.6, xmax: 1.6, ymin: -1.6, ymax: 1.6 });
const NICE = { 0: '0', 0.5: '1/2', '-0.5': '−1/2', 1: '1', '-1': '−1', 0.866: '√3/2', '-0.866': '−√3/2', 0.707: '1/√2', '-0.707': '−1/√2' };
const nice = (v) => NICE[String(Math.round(v * 1000) / 1000)] ?? fmt(v, 4);
function draw() {
  const { n } = state, hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  plane.circle(0, 0, 1, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
  const pts = Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)]);
  if (state.poly && !hidden) plane.poly(pts, { close: true, color: COLORS.main, width: 2, fill: 'rgba(31,122,209,0.08)' });
  if (!hidden) pts.forEach(([x, y], k) => { plane.point(x, y, { r: 5, color: COLORS.main, label: k === 0 ? '1' : k === 1 ? 'ω' : `ω${['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '¹⁰', '¹¹'][k]}` }); });
  const a = (2 * Math.PI * (state.k + state.anim)) / n;
  plane.segment(0, 0, Math.cos(a), Math.sin(a), { color: COLORS.red, width: 3 });
  plane.point(Math.cos(a), Math.sin(a), { r: 7, color: COLORS.red });
  const arc = []; for (let t = 0; t <= a + 1e-9; t += 0.02) arc.push([0.25 * Math.cos(t), 0.25 * Math.sin(t)]); plane.poly(arc, { color: COLORS.warm, width: 2 });
}
const redraw = redrawer(draw);
function update() {
  const { n, k } = state, hidden = lesson.answer !== 'show', c = Math.cos((2 * Math.PI * k) / n), s = Math.sin((2 * Math.PI * k) / n);
  $('nR').value = n; $('nV').textContent = n; $('kR').max = n - 1; if (state.k > n - 1) state.k = n - 1; $('kR').value = state.k; $('kV').textContent = state.k;
  $('nR').disabled = lesson.lock; $('polyChk').checked = state.poly;
  $('calc').innerHTML = `z<sup>${n}</sup> ＝ 1 の解は ${n} 個<br>ω ＝ cos(360°/${n}) ＋ i sin(360°/${n})（${fmt(360 / n, 2)}° ずつ回る）<br>ω<sup>${k}</sup> ＝ <b></b><br>(ω<sup>${k}</sup>)<sup>${n}</sup> ＝ cos(${fmt((360 * k), 0)}°) ＋ i sin(${fmt(360 * k, 0)}°) ＝ 1<br>解の和 ＝ 0`;
  hideable($('calc').querySelector('b'), `${nice(c)} ${s < -1e-9 ? '−' : '＋'} ${nice(Math.abs(s))}i`, hidden);
  redraw();
}
let raf = 0, last = 0;
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.anim += dt * 1.5; if (state.anim >= 1) { state.anim = 0; state.k = (state.k + 1) % state.n; update(); if (state.k === 0) return; } draw(); raf = requestAnimationFrame(tick); }
$('powBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.k = 0; state.anim = 0; last = performance.now(); raf = requestAnimationFrame(tick); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('polyChk').addEventListener('change', (e) => { state.poly = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('roots-of-unity', (v, { entered }) => {
  if (entered) { const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(2, Math.min(12, Math.round(n))); state.k = 1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

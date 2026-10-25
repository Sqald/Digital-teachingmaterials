'use strict';

/*
 * 三角方程式・不等式（数Ⅱ (4) 三角関数）
 * 0 ≦ θ ＜ 360° × (周の数) で、f(θ) ＝ k の解（細かく区切って二分法）と、f(θ) ⋛ k をみたす区間を求める（tan は 90° ＋ 180°n をのぞく）。
 * 角度はきりのよい値なら π を使った値でも表す。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { fn: 'sin', rel: 'eq', k: 0.5, n: 1 };
const lesson = { answer: 'show', lock: false };
const cp = new Plane($('circ'), { xmin: -1.5, xmax: 1.5, ymin: -1.5, ymax: 1.5 });
const gp = new Plane($('graph'), { equal: false, xmin: 0, xmax: 2 * Math.PI, ymin: -2.2, ymax: 2.2, pad: { l: 30, r: 10, t: 8, b: 22 } });
const f = (t) => (state.fn === 'sin' ? Math.sin(t) : state.fn === 'cos' ? Math.cos(t) : Math.tan(t));
const bad = (t) => state.fn === 'tan' && Math.abs(Math.cos(t)) < 1e-6;
function nice(t) { const d = (t * 180) / Math.PI, r = Math.round(d); if (Math.abs(d - r) < 0.01) { for (const den of [1, 2, 3, 4, 6]) { const num = (r * den) / 180; if (Math.abs(num - Math.round(num)) < 1e-9) { const nn = Math.round(num); return `${r}°（${nn === 0 ? '0' : `${nn === 1 ? '' : nn}π${den === 1 ? '' : `/${den}`}`}）`; } } return `${r}°`; } return `${fmt(d, 2)}°`; }
function analyze() {
  const T = 2 * Math.PI * state.n, N = 4000 * state.n, g = (t) => f(t) - state.k, roots = [];
  let prev = 0, pv = g(0);
  if (Math.abs(pv) < 1e-12) roots.push(0);
  for (let i = 1; i <= N; i++) {
    const t = (T * i) / N, v = g(t);
    if (i < N && !bad(t) && !bad(prev) && pv * v < 0 && Math.abs(v - pv) < 1) { let lo = prev, hi = t; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; } roots.push((lo + hi) / 2); }
    else if (i < N && Math.abs(v) < 1e-12) roots.push(t);
    prev = t; pv = v;
  }
  // 区間
  const sat = (t) => !bad(t) && (state.rel === 'gt' ? g(t) > 0 : g(t) < 0), iv = [];
  if (state.rel !== 'eq') { let st = null; for (let i = 0; i <= N; i++) { const t = (T * i) / N, s = i < N && sat(t); if (s && st === null) st = t; if (!s && st !== null) { iv.push([st, t]); st = null; } } }
  const rs = roots.filter((r, i) => i === 0 || Math.abs(r - roots[i - 1]) > 1e-6);
  // 区間のはしを、求めた解（細かく求めた値）にそろえる
  const snapR = (t) => { for (const r of rs) if (Math.abs(r - t) < (3 * T) / N) return r; return t; };
  return { roots: rs, iv: iv.map(([a, b]) => [a < 1e-9 ? 0 : snapR(a), b >= T - 1e-9 ? T : snapR(b)]), T };
}
function draw() {
  const A = analyze(), hidden = lesson.answer !== 'show', k = state.k;
  cp.begin(); cp.grid(); cp.axes();
  cp.circle(0, 0, 1, { color: COLORS.ink, width: 2 });
  if (state.fn === 'sin') cp.segment(-1.5, k, 1.5, k, { color: COLORS.red, width: 2 });
  else if (state.fn === 'cos') cp.segment(k, -1.5, k, 1.5, { color: COLORS.red, width: 2 });
  else { cp.segment(1, -1.5, 1, 1.5, { color: 'rgba(138,79,209,0.4)', width: 1.5 }); cp.line(0, 0, 1, k, { color: COLORS.red, width: 2 }); cp.point(1, k, { r: 4, color: COLORS.red }); }
  if (!hidden) {
    for (const [a, b] of A.iv) { const pts = []; for (let t = a; t <= Math.min(b, a + 2 * Math.PI); t += 0.01) pts.push([1.06 * Math.cos(t), 1.06 * Math.sin(t)]); cp.poly(pts, { color: COLORS.warm, width: 6 }); }
    for (const r of A.roots) { cp.segment(0, 0, Math.cos(r), Math.sin(r), { color: COLORS.main, width: 2 }); cp.point(Math.cos(r), Math.sin(r), { r: 6, color: COLORS.main }); }
  }
  gp.setView({ xmin: 0, xmax: A.T, ymin: -2.2, ymax: 2.2, xStep: Math.PI / 2, yStep: 1 });
  gp.begin(); gp.grid(); gp.axes({ xFormat: (v) => `${fmt((v * 180) / Math.PI, 0)}°` });
  gp.func(f, { color: COLORS.main, width: 2.5 });
  gp.func(() => k, { color: COLORS.red, width: 2 });
  if (!hidden) { for (const [a, b] of A.iv) gp.segment(a, 0, b, 0, { color: COLORS.warm, width: 6 }); for (const r of A.roots) gp.point(r, k, { r: 5, color: COLORS.main }); }
}
const redraw = redrawer(draw);
function update() {
  const A = analyze(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.fn); b.disabled = lesson.lock && b.dataset.f !== state.fn; });
  document.querySelectorAll('#relSeg button').forEach((b) => b.classList.toggle('active', b.dataset.r === state.rel));
  $('kR').value = state.k; $('kV').textContent = fmt(state.k, 3); $('nR').value = state.n; $('nV').textContent = `0〜${360 * state.n}°`;
  $('kR').disabled = $('nR').disabled = lesson.lock;
  const rel = { eq: '＝', gt: '＞', lt: '＜' }[state.rel];
  $('calc').innerHTML = `${state.fn} θ ${rel} ${fmt(state.k, 3)}（0° ≦ θ ＜ ${360 * state.n}°）<br>${state.rel === 'eq' ? `解の個数：<span></span><br>解：<b></b>` : `解：<b></b>`}`;
  if (state.rel === 'eq') { hideable($('calc').querySelector('span'), `${A.roots.length} 個`, hidden); hideable($('calc').querySelector('b'), A.roots.map(nice).join('、') || 'なし', hidden); }
  else hideable($('calc').querySelector('b'), A.iv.map(([a, b]) => `${nice(a)} ${a < 1e-9 ? '≦' : '＜'} θ ＜ ${nice(b)}`).join('、') || 'なし', hidden);
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.fn = b.dataset.f; update(); }));
document.querySelectorAll('#relSeg button').forEach((b) => b.addEventListener('click', () => { state.rel = b.dataset.r; update(); }));
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('trig-equations', (v, { entered }) => {
  if (entered) { if (['sin', 'cos', 'tan'].includes(v.fn)) state.fn = v.fn; if (['eq', 'gt', 'lt'].includes(v.rel)) state.rel = v.rel; const k = Number(v.k); if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = k; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

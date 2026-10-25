'use strict';

/*
 * 1次の近似式（数Ⅲ (3) 微分法の応用）
 * f(a ＋ h) ≒ f(a) ＋ f′(a)h。本当の値・近似値・誤差・誤差 ÷ h² を出す。拡大すると曲線が直線に見えてくる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  sqrt: { s: '√x', f: (x) => (x >= 0 ? Math.sqrt(x) : NaN), d: (x) => 0.5 / Math.sqrt(x), dom: [0.01, 9], a: 4 },
  sin: { s: 'sin x', f: Math.sin, d: Math.cos, dom: [-4, 4], a: 0 },
  exp: { s: 'eˣ', f: Math.exp, d: Math.exp, dom: [-3, 2.5], a: 0 },
  pow: { s: '(1 ＋ x)¹⁰', f: (x) => (1 + x) ** 10, d: (x) => 10 * (1 + x) ** 9, dom: [-2, 0.5], a: 0 },
  inv: { s: '1/x', f: (x) => 1 / x, d: (x) => -1 / (x * x), dom: [0.2, 5], a: 1 },
};
const state = { f: 'sqrt', a: 4, h: 0.1, zoom: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -1, xmax: 9, ymin: -1, ymax: 4 });
function draw() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', { a, h } = state, fa = F.f(a), m = F.d(a);
  if (state.zoom) { const w = Math.max(0.05, Math.abs(h) * 1.6); plane.setView({ xmin: a - w, xmax: a + w, ymin: fa - w * Math.max(1, Math.abs(m)) * 0.8, ymax: fa + w * Math.max(1, Math.abs(m)) * 0.8 }); }
  else { const [d0, d1] = F.dom, ys = []; for (let x = d0; x <= d1; x += (d1 - d0) / 100) { const y = F.f(x); if (Number.isFinite(y)) ys.push(y); } const y0 = Math.max(-6, Math.min(...ys)), y1 = Math.min(8, Math.max(...ys)); plane.setView({ xmin: d0 - 0.3, xmax: d1, ymin: y0 - 0.5, ymax: y1 + 0.5 }); }
  plane.begin(); plane.grid(); plane.axes();
  plane.func(F.f, { color: COLORS.main, width: 3 });
  plane.func((x) => fa + m * (x - a), { color: COLORS.warm, width: 2 });
  const x = a + h, yt = F.f(x), ya = fa + m * h;
  plane.segment(x, Math.min(yt, ya), x, Math.max(yt, ya), { color: COLORS.red, width: 3 });
  plane.segment(a, fa, x, fa, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
  plane.point(a, fa, { r: 6, color: COLORS.ink, label: 'a' });
  plane.point(x, yt, { r: 5, color: COLORS.main }); plane.point(x, ya, { r: 5, color: COLORS.warm });
  if (!hidden) plane.text('誤差', x, (yt + ya) / 2, { dx: 8, size: 12, bold: true, color: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', { a, h } = state, fa = F.f(a), m = F.d(a), yt = F.f(a + h), ya = fa + m * h, err = yt - ya;
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  const r = $('aR'); r.min = F.dom[0]; r.max = F.dom[1] - 0.5; r.value = a; r.disabled = lesson.lock; $('aV').textContent = fmt(a, 2);
  $('hR').value = h; $('hV').textContent = fmt(h, 3); $('zoomChk').checked = state.zoom;
  $('calc').innerHTML = `f(x) ＝ ${F.s}、f(${fmt(a, 2)}) ＝ ${fmt(fa, 5)}、f′(${fmt(a, 2)}) ＝ ${fmt(m, 5)}<br>近似値：${fmt(fa, 5)} ＋ ${fmt(m, 5)} × ${fmt(h, 3)} ＝ ${fmt(ya, 6)}<br>本当の値 f(${fmt(a + h, 3)}) ＝ <b></b><br>誤差 ＝ <span></span><br>誤差 ÷ h² ＝ <i></i>`;
  hideable($('calc').querySelector('b'), fmt(yt, 6), hidden);
  hideable($('calc').querySelector('span'), fmt(err, 6), hidden);
  hideable($('calc').querySelector('i'), Math.abs(h) > 1e-9 ? `${fmt(err / (h * h), 4)}（h → 0 で f″(a)/2 ＝ ${fmt(((F.d(a + 1e-4) - F.d(a - 1e-4)) / 2e-4) / 2, 4)} に近づく）` : '－', hidden);
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.f = b.dataset.f; state.a = FN[state.f].a; update(); }));
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
$('zoomChk').addEventListener('change', (e) => { state.zoom = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('linear-approx', (v, { entered }) => {
  if (entered) { if (FN[v.fn]) { state.f = v.fn; state.a = FN[state.f].a; } const h = Number(v.h); if (v.h !== null && v.h !== '' && v.h !== undefined && Number.isFinite(h)) state.h = h; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

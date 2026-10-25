'use strict';

/*
 * 三角関数・指数関数の導関数（数Ⅲ (3) 微分法）
 * 接点 x を動かし、接線の傾き f′(x) を下のグラフに点でうつす。答えを隠すと導関数の曲線と式を隠す（点をうつして予想する）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  sin: { s: 'sin x', f: Math.sin, d: Math.cos, ds: 'cos x', y: [-1.6, 1.6], x: [-6.3, 6.3] },
  cos: { s: 'cos x', f: Math.cos, d: (x) => -Math.sin(x), ds: '−sin x', y: [-1.6, 1.6], x: [-6.3, 6.3] },
  exp: { s: 'eˣ', f: Math.exp, d: Math.exp, ds: 'eˣ（同じ）', y: [-0.5, 6], x: [-3, 1.8] },
  pow2: { s: '2ˣ', f: (x) => 2 ** x, d: (x) => 2 ** x * Math.LN2, ds: '2ˣ log 2 ≒ 0.693 × 2ˣ', y: [-0.5, 6], x: [-3, 2.5] },
  log: { s: 'log x', f: (x) => (x > 0 ? Math.log(x) : NaN), d: (x) => (x > 0 ? 1 / x : NaN), ds: '1/x', y: [-3, 4], x: [0.05, 6] },
};
const state = { f: 'sin', x: 1, pts: [] };
const lesson = { answer: 'show', lock: false };
const p1 = new Plane($('g1'), { equal: false, xmin: -6.3, xmax: 6.3, ymin: -1.6, ymax: 1.6, pad: { l: 30, r: 8, t: 6, b: 18 } });
const p2 = new Plane($('g2'), { equal: false, xmin: -6.3, xmax: 6.3, ymin: -1.6, ymax: 1.6, pad: { l: 30, r: 8, t: 6, b: 18 } });
const piFmt = (v) => { const k = Math.round(v / (Math.PI / 2)); return Math.abs(v - (k * Math.PI) / 2) < 0.05 ? ({ '-4': '−2π', '-3': '', '-2': '−π', '-1': '', 0: '0', 1: '', 2: 'π', 3: '', 4: '2π' })[k] ?? '' : ''; };
function draw() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', x = state.x, trig = state.f === 'sin' || state.f === 'cos';
  const xr = { xmin: F.x[0], xmax: F.x[1] };
  p1.setView({ ...xr, ymin: F.y[0], ymax: F.y[1] }); p2.setView({ ...xr, ymin: F.y[0], ymax: F.y[1] });
  for (const p of [p1, p2]) { p.begin(); p.grid(); p.axes(trig ? { xFormat: piFmt } : {}); }
  p1.func(F.f, { color: COLORS.main, width: 3 });
  const y = F.f(x), m = F.d(x);
  if (Number.isFinite(y)) { p1.func((t) => y + m * (t - x), { color: COLORS.warm, width: 2 }); p1.point(x, y, { r: 6, color: COLORS.warm, label: `傾き ${fmt(m, 3)}` }); }
  if (!hidden) p2.func(F.d, { color: 'rgba(208,64,43,0.45)', width: 2.5 });
  state.pts.forEach(([a, b]) => p2.point(a, b, { r: 3, color: COLORS.red }));
  if (Number.isFinite(m)) { p2.segment(x, 0, x, m, { color: COLORS.warm, width: 2 }); p2.point(x, m, { r: 6, color: COLORS.warm }); }
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', x = state.x;
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  const r = $('xR'); r.min = F.x[0]; r.max = F.x[1]; r.value = x; $('xV').textContent = fmt(x, 2);
  $('calc').innerHTML = `f(x) ＝ ${F.s}<br>x ＝ ${fmt(x, 3)} での接線の傾き ≒ ${fmt(F.d(x), 4)}<br>（${fmt(x, 3)} と ${fmt(x + 0.001, 4)} の平均変化率 ${fmt((F.f(x + 0.001) - F.f(x)) / 0.001, 4)}）<br>f′(x) ＝ <b></b>`;
  hideable($('calc').querySelector('b'), F.ds, hidden);
  redraw();
}
function setX(x) { const F = FN[state.f]; state.x = Math.max(F.x[0], Math.min(F.x[1], x)); const m = F.d(state.x); if (Number.isFinite(m)) state.pts.push([state.x, m]); update(); }
let raf = 0;
function tick() { const F = FN[state.f]; if (state.x >= F.x[1]) return; setX(state.x + (F.x[1] - F.x[0]) / 160); raf = requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.pts = []; state.x = FN[state.f].x[0]; raf = requestAnimationFrame(tick); });
$('clearBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.pts = []; update(); });
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { cancelAnimationFrame(raf); state.f = b.dataset.f; state.pts = []; const F = FN[state.f]; state.x = Math.max(F.x[0], Math.min(F.x[1], 1)); update(); }));
$('xR').addEventListener('input', (e) => setX(Number(e.target.value)));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('trig-derivative', (v, { entered }) => {
  if (entered && FN[v.fn]) { cancelAnimationFrame(raf); state.f = v.fn; state.pts = []; const F = FN[state.f]; state.x = Math.max(F.x[0], Math.min(F.x[1], 1)); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

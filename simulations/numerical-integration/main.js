'use strict';

/*
 * 数値積分（数Ⅲ 発展）
 * 左端・中点・台形・シンプソンで ∫f を近似し、正確な値との誤差をくらべる（シンプソンは n を偶数に切り上げる）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  pi: { s: '∫₀¹ 4/(1 ＋ x²) dx', f: (x) => 4 / (1 + x * x), a: 0, b: 1, I: Math.PI, Is: 'π ＝ 3.14159265…', y: [-0.3, 4.5] },
  sin: { s: '∫₀^π sin x dx', f: Math.sin, a: 0, b: Math.PI, I: 2, Is: '2', y: [-0.2, 1.3] },
  exp: { s: '∫₀¹ eˣ dx', f: Math.exp, a: 0, b: 1, I: Math.E - 1, Is: 'e − 1 ＝ 1.71828183…', y: [-0.2, 3] },
  sq: { s: '∫₀² x² dx', f: (x) => x * x, a: 0, b: 2, I: 8 / 3, Is: '8/3 ＝ 2.66666667…', y: [-0.3, 4.5] },
  gauss: { s: '∫₀² e^(−x²) dx', f: (x) => Math.exp(-x * x), a: 0, b: 2, I: 0.882081390762422, Is: '0.88208139…（式では求められない）', y: [-0.1, 1.2] },
};
const MN = { left: '長方形（左端）', mid: '長方形（中点）', trap: '台形', simp: 'シンプソン' };
const state = { f: 'pi', m: 'trap', n: 4 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -0.1, xmax: 1.1, ymin: -0.3, ymax: 4.5 });
function approx(m, n) {
  const F = FN[state.f], { a, b } = F, f = F.f;
  if (m === 'simp' && n % 2) n += 1;
  const h = (b - a) / n; let s = 0;
  if (m === 'left') for (let i = 0; i < n; i++) s += f(a + i * h) * h;
  else if (m === 'mid') for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h) * h;
  else if (m === 'trap') { s = (f(a) + f(b)) / 2; for (let i = 1; i < n; i++) s += f(a + i * h); s *= h; }
  else { s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); s *= h / 3; }
  return { v: s, n };
}
function draw() {
  const F = FN[state.f], { a, b, f } = F, m = state.m, n = m === 'simp' && state.n % 2 ? state.n + 1 : state.n, h = (b - a) / n;
  plane.setView({ xmin: a - (b - a) * 0.08, xmax: b + (b - a) * 0.08, ymin: F.y[0], ymax: F.y[1] });
  plane.begin(); plane.grid(); plane.axes();
  const fill = 'rgba(226,112,58,0.3)', st = COLORS.warm;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h, x1 = x0 + h;
    if (m === 'left') plane.poly([[x0, 0], [x0, f(x0)], [x1, f(x0)], [x1, 0]], { close: true, fill, color: st, width: 1.5 });
    else if (m === 'mid') { const y = f((x0 + x1) / 2); plane.poly([[x0, 0], [x0, y], [x1, y], [x1, 0]], { close: true, fill, color: st, width: 1.5 }); }
    else if (m === 'trap') plane.poly([[x0, 0], [x0, f(x0)], [x1, f(x1)], [x1, 0]], { close: true, fill, color: st, width: 1.5 });
  }
  if (m === 'simp') for (let i = 0; i < n; i += 2) {
    const x0 = a + i * h, x1 = x0 + h, x2 = x0 + 2 * h, y0 = f(x0), y1 = f(x1), y2 = f(x2), pts = [[x0, 0]];
    for (let k = 0; k <= 20; k++) { const x = x0 + (2 * h * k) / 20, L0 = ((x - x1) * (x - x2)) / (2 * h * h), L1 = -((x - x0) * (x - x2)) / (h * h), L2 = ((x - x0) * (x - x1)) / (2 * h * h); pts.push([x, y0 * L0 + y1 * L1 + y2 * L2]); }
    pts.push([x2, 0]); plane.poly(pts, { close: true, fill, color: st, width: 1.5 });
  }
  plane.func(f, { color: COLORS.main, width: 3, from: a - (b - a) * 0.08, to: b + (b - a) * 0.08 });
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], hidden = lesson.answer !== 'show', r = approx(state.m, state.n);
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  document.querySelectorAll('#mSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.m));
  $('nR').value = state.n; $('nV').textContent = state.n;
  $('calc').innerHTML = `${F.s}<br>${MN[state.m]}（n ＝ ${r.n}${r.n !== state.n ? '、偶数に直した' : ''}）≒ ${r.v.toFixed(8)}<br>正確な値：<b></b><br>誤差：<span></span>`;
  hideable($('calc').querySelector('b'), F.Is, hidden);
  hideable($('calc').querySelector('span'), (F.I - r.v).toExponential(3), hidden);
  $('tbl').innerHTML = `<table class="tbl"><tr><th>方法</th><th>近似値</th><th>誤差</th></tr>${Object.keys(MN).map((m) => { const q = approx(m, state.n); return `<tr class="${m === state.m ? 'on' : ''}"><td style="text-align:left">${MN[m]}</td><td>${q.v.toFixed(7)}</td><td>${hidden ? '？' : (F.I - q.v).toExponential(2)}</td></tr>`; }).join('')}</table>`;
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.f = b.dataset.f; update(); }));
document.querySelectorAll('#mSeg button').forEach((b) => b.addEventListener('click', () => { state.m = b.dataset.m; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('numerical-integration', (v, { entered }) => {
  if (entered) { if (FN[v.fn]) state.f = v.fn; if (MN[v.method]) state.m = v.method; const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n)) state.n = Math.max(1, Math.min(40, Math.round(n))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

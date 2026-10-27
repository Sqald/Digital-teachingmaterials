'use strict';

/*
 * 交流回路（物理 (3) 交流）
 * 電源の電圧の実効値 10 V。周波数は 10〜1000 Hz（10 の何乗かで動かす）。
 * R：Z ＝ R、位相差 0。L：Z ＝ ωL、電流は π/2 おくれ。C：Z ＝ 1/ωC、π/2 進み。RLC：Z ＝ √(R² ＋ (ωL − 1/ωC)²)、位相差 tan φ ＝ (X_L − X_C)/R。
 * 右のグラフ：R・L・C だけのときは「電流と周波数」、RLC は共振曲線（横軸は 10 倍ずつの目もり）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const VE = 10;
const state = { mode: 'RLC', lf: 2, R: 20, L: 100, C: 10, ph: 0 };
const lesson = { answer: 'show', lock: false };
const pw = new Plane($('wave'), { equal: false, xmin: 0, xmax: 2, ymin: -1.3, ymax: 1.3, pad: { l: 36, r: 8, t: 8, b: 22 } });
const pc = new Plane($('curve'), { equal: false, xmin: 1, xmax: 3, ymin: 0, ymax: 1, pad: { l: 44, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(pc, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function imp(f) {
  const w = 2 * Math.PI * f, R = state.R, XL = w * state.L * 1e-3, XC = 1 / (w * state.C * 1e-6);
  if (state.mode === 'R') return { Z: R, phi: 0, XL, XC };
  if (state.mode === 'L') return { Z: XL, phi: Math.PI / 2, XL, XC };
  if (state.mode === 'C') return { Z: XC, phi: -Math.PI / 2, XL, XC };
  const X = XL - XC; return { Z: Math.hypot(R, X), phi: Math.atan2(X, R), XL, XC };
}
const f0 = () => 1 / (2 * Math.PI * Math.sqrt(state.L * 1e-3 * state.C * 1e-6));
function draw() {
  const hidden = lesson.answer !== 'show', f = 10 ** state.lf, { Z, phi } = imp(f), I = VE / Z;
  pw.begin(); pw.grid(); pw.axes({ ox: 0, oy: 0, xFormat: () => '', yFormat: () => '' });
  pw.func((x) => Math.sin(2 * Math.PI * x), { color: COLORS.main, width: 2.5 });
  if (!hidden) { const amp = Math.min(1.2, I / Math.max(I, VE / imp(f0()).Z || 1) ); pw.func((x) => Math.max(0.15, amp) * Math.sin(2 * Math.PI * x - phi), { color: COLORS.red, width: 2.5 }); }
  pw.text('v', 0.02, 1.15, { size: 12, bold: true, color: COLORS.main, bg: false }); if (!hidden) pw.text('i', 0.12, 1.15, { size: 12, bold: true, color: COLORS.red, bg: false });
  const Is = []; for (let k = 0; k <= 300; k++) { const x = 1 + (2 * k) / 300; Is.push([x, VE / imp(10 ** x).Z]); }
  const ymax = Math.max(...Is.map((p) => p[1])) * 1.1;
  pc.setView({ xmin: 1, xmax: 3, ymin: 0, ymax }); pc.begin(); pc.grid(); pc.axes({ ox: 1, oy: 0, xFormat: (v) => `${fmt(10 ** v, 0)} Hz`, yFormat: (v) => `${fmt(v, 2)} A` });
  sketch.draw();
  if (!hidden) { pc.poly(Is, { color: COLORS.red, width: 2.5 }); if (state.mode === 'RLC') { const lf0 = Math.log10(f0()); if (lf0 > 1 && lf0 < 3) pc.segment(lf0, 0, lf0, ymax, { color: COLORS.warm, width: 1.5, dash: [5, 4] }); } }
  pc.point(state.lf, hidden ? ymax * 0.02 : I, { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', f = 10 ** state.lf, { Z, phi, XL, XC } = imp(f), I = VE / Z;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('rRow').hidden = !['R', 'RLC'].includes(state.mode); $('lRow').hidden = !['L', 'RLC'].includes(state.mode); $('cRow').hidden = !['C', 'RLC'].includes(state.mode);
  $('rightLabel').textContent = state.mode === 'RLC' ? '共振曲線（電流の実効値と周波数）' : '電流の実効値と周波数';
  $('fR').value = state.lf; $('fV').textContent = `${fmt(f, f < 100 ? 1 : 0)} Hz`;
  if (state.mode === 'RLC') $('fR').dataset.snap = String(Math.round(Math.log10(f0()) * 1000) / 1000);
  for (const [id, k, u] of [['rR', 'R', ' Ω'], ['lR', 'L', ' mH'], ['cR', 'C', ' μF']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = state[k] + u; $(id).disabled = lesson.lock; }
  const parts = state.mode === 'RLC' ? `X_L ＝ ωL ＝ ${fmt(XL, 2)} Ω、X_C ＝ 1/ωC ＝ ${fmt(XC, 2)} Ω<br>Z ＝ √(R² ＋ (X_L − X_C)²) ＝ ` : state.mode === 'L' ? `Z ＝ X_L ＝ ωL ＝ ` : state.mode === 'C' ? `Z ＝ X_C ＝ 1/(ωC) ＝ ` : 'Z ＝ R ＝ ';
  $('calc').innerHTML = `電源 ${VE} V（実効値）、ω ＝ 2πf ＝ ${fmt(2 * Math.PI * f, 1)} rad/s<br>${parts}${fmt(Z, 2)} Ω<br>電流の実効値 I ＝ V/Z ＝ <b></b><br>電流の位相：<span></span>${state.mode === 'RLC' ? `<br>共振周波数 f₀ ＝ 1/(2π√(LC)) ＝ <i></i>` : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(I, 4)} A`, hidden);
  hideable($('calc').querySelector('span'), Math.abs(phi) < 0.01 ? '電圧と同じ' : phi > 0 ? `電圧より ${fmt((phi * 180) / Math.PI, 1)}° おくれる` : `電圧より ${fmt((-phi * 180) / Math.PI, 1)}° 進む`, hidden);
  if (state.mode === 'RLC') hideable($('calc').querySelector('i'), `${fmt(f0(), 1)} Hz（電流が最大 ${fmt(VE / state.R, 3)} A）`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; sketch.clear(); update(); }));
for (const [id, k] of [['fR', 'lf'], ['rR', 'R'], ['lR', 'L'], ['cR', 'C']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rlc-circuit', (v, { entered }) => {
  if (entered) { if (['R', 'L', 'C', 'RLC'].includes(v.mode)) state.mode = v.mode; for (const k of ['R', 'L', 'C']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

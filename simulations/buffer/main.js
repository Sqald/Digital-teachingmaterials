'use strict';

/*
 * 緩衝液（化学 (2) 電離平衡）
 * 100 mL の液に、塩酸（負）・水酸化ナトリウム（正）を x mmol 加える（体積の変化は考えない）。
 * 電荷のつりあい [H⁺] ＋ [Na⁺] ＝ [OH⁻] ＋ [CH₃COO⁻] ＋ [Cl⁻] を二分法で解く。Ka ＝ 2.7 × 10⁻⁵、Kw ＝ 1.0 × 10⁻¹⁴。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const KA = 2.7e-5, KW = 1e-14, VL = 0.1;
const state = { a: 0.1, b: 0.1, x: 0 };
const lesson = { answer: 'show', lock: false };
function pH(ca, cb, xm) {
  const add = xm / 1000 / VL, CT = ca + cb, Na = cb + Math.max(0, add), Cl = Math.max(0, -add);
  const g = (p) => { const h = 10 ** -p; return h + Na - KW / h - (CT * KA) / (KA + h) - Cl; };
  let lo = 0, hi = 14; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2;
}
const plane = new Plane($('plane'), { equal: false, xmin: -15, xmax: 15, ymin: 0, ymax: 14, pad: { l: 36, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  plane.text('mmol', 14.5, 0.6, { size: 11, color: '#5b6672', align: 'right' }); plane.text('pH', -14.6, 13.3, { size: 12, bold: true });
  sketch.draw();
  if (!hidden) { plane.func((x) => pH(0, 0, x), { color: '#9aa5b1', width: 2.5 }); plane.func((x) => pH(state.a, state.b, x), { color: COLORS.main, width: 2.5 }); }
  plane.segment(state.x, 0, state.x, 14, { color: 'rgba(226,112,58,0.5)', width: 1.5 });
  if (!hidden) { plane.point(state.x, pH(state.a, state.b, state.x), { r: 6, color: COLORS.main }); plane.point(state.x, pH(0, 0, state.x), { r: 5, color: '#7a8a9a' }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', p0 = pH(state.a, state.b, 0), p1 = pH(state.a, state.b, state.x), w1 = pH(0, 0, state.x);
  $('aR').value = state.a; $('aV').textContent = `${fmt(state.a, 3)} mol/L`; $('bR').value = state.b; $('bV').textContent = `${fmt(state.b, 3)} mol/L`; $('aR').disabled = lesson.lock; $('bR').disabled = lesson.lock;
  $('xR').value = state.x; $('xV').textContent = state.x < 0 ? `HCl ${fmt(-state.x, 2)}` : state.x > 0 ? `NaOH ${fmt(state.x, 2)}` : '0';
  const ha = state.a * 100 - Math.max(0, state.x) + Math.max(0, -state.x), am = state.b * 100 + Math.max(0, state.x) - Math.max(0, -state.x);
  $('calc').innerHTML = `液 100 mL：酢酸 ${fmt(state.a * 100, 1)} mmol、酢酸イオン ${fmt(state.b * 100, 1)} mmol<br>加える前の pH：<b></b><br>加えたあと：<span></span><br>純水に同じ量を加えると：<i></i>${ha > 0 && am > 0 ? `<br>（めやす）[H⁺] ≒ Ka × ${fmt(ha, 2)} ÷ ${fmt(am, 2)}` : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(p0, 2)}`, hidden);
  hideable($('calc').querySelector('span'), `pH ${fmt(p1, 2)}（変化 ${fmt(p1 - p0, 2)}）`, hidden);
  hideable($('calc').querySelector('i'), `pH ${fmt(w1, 2)}（変化 ${fmt(w1 - 7, 2)}）`, hidden);
  redraw();
}
for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['xR', 'x']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('buffer', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 'x']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

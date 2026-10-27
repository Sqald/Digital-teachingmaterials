'use strict';

/*
 * 理想気体と実在気体（化学 (1) 気体の性質）
 * ファンデルワールスの状態方程式 (p ＋ a/V²)(V − b) ＝ RT（1 mol）。a〔bar·L²/mol²〕・b〔L/mol〕は一般的な値。
 * Vm の 3 次方程式の、いちばん大きい実数解（気体）を使う。臨界温度より低いと途中で液体になるが、ここでは気体の解をたどる（めやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const R = 0.08314;
const GAS = {
  h2: ['H₂', 0.2476, 0.02661, '#7a8a9a'], he: ['He', 0.0346, 0.0238, '#c8a640'], n2: ['N₂', 1.370, 0.0387, '#1f7ad1'],
  ch4: ['CH₄', 2.303, 0.0431, '#2f9a4a'], co2: ['CO₂', 3.640, 0.04267, '#d0402b'], nh3: ['NH₃', 4.225, 0.0371, '#9a4ab0'],
};
const state = { on: ['h2', 'n2', 'co2'], T: 300, p: 100, part: false };
const lesson = { answer: 'show', lock: false };
$('gasChecks').innerHTML = Object.entries(GAS).map(([k, g]) => `<label class="check"><input type="checkbox" data-g="${k}"> <span style="color:${g[3]};font-weight:700">${g[0]}</span></label>`).join('');
function Z(p, T, a, b) {
  // f(V) ＝ pV³ − (pb ＋ RT)V² ＋ aV − ab の、いちばん大きい根
  const f = (V) => p * V ** 3 - (p * b + R * T) * V * V + a * V - a * b;
  let hi = (R * T) / p + b + 1, lo = b * 1.0000001;
  const N = 400; let root = null, prevV = hi, prevF = f(hi);
  for (let i = 1; i <= N; i++) { const V = hi - ((hi - lo) * i) / N, fv = f(V); if (Math.sign(fv) !== Math.sign(prevF)) { let x0 = V, x1 = prevV; for (let k = 0; k < 60; k++) { const m = (x0 + x1) / 2; if (Math.sign(f(m)) === Math.sign(f(x0))) x0 = m; else x1 = m; } root = (x0 + x1) / 2; break; } prevV = V; prevF = fv; }
  const z = root ? (p * root) / (R * T) : NaN;
  return z > 0.03 ? z : NaN;
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 800, ymin: 0, ymax: 2.2, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => fmt(v, 1) });
  plane.text('×10⁵ Pa', 760, 0.08, { size: 11, color: '#5b6672', align: 'right' });
  plane.segment(0, 1, 800, 1, { color: '#1f2933', width: 1.5, dash: [6, 4] }); plane.text('理想気体', 10, 1.06, { size: 11, color: '#1f2933' });
  sketch.draw();
  if (!hidden) {
    for (const k of state.on) { const [n, a, b, col] = GAS[k]; plane.func((p) => Z(Math.max(p, 0.5), state.T, a, b), { color: col, width: 2.5, from: 0.5, to: 800 }); const z = Z(700, state.T, a, b); if (Number.isFinite(z)) plane.text(n, 705, z, { size: 12, bold: true, color: col }); }
    if (state.part && state.on.length) { const [, a, b, col] = GAS[state.on[0]]; plane.func((p) => Z(Math.max(p, 0.5), state.T, a, 0), { color: col, width: 1.5, dash: [3, 4], from: 0.5, to: 800 }); plane.func((p) => Z(Math.max(p, 0.5), state.T, 0, b), { color: col, width: 1.5, dash: [8, 4], from: 0.5, to: 800 }); }
  }
  plane.segment(state.p, 0, state.p, 2.2, { color: 'rgba(226,112,58,0.5)', width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#gasChecks input').forEach((c) => { c.checked = state.on.includes(c.dataset.g); c.disabled = lesson.lock; });
  $('tR').value = state.T; $('tV').textContent = `${state.T} K`; $('pR').value = state.p; $('pV').textContent = `${state.p}×10⁵`; $('partChk').checked = state.part;
  $('calc').innerHTML = `${state.T} K、${state.p} × 10⁵ Pa での Z：<br>${state.on.map((k) => `${GAS[k][0]}：<span data-k="${k}"></span>`).join('<br>') || '気体をえらんでください'}`;
  $('calc').querySelectorAll('span[data-k]').forEach((s) => { const [, a, b] = GAS[s.dataset.k], z = Z(state.p, state.T, a, b); hideable(s, Number.isFinite(z) ? `${fmt(z, 3)}（${z < 1 ? '分子間力の影響が大きい' : '分子の大きさの影響が大きい'}）` : '－', hidden); });
  redraw();
}
document.querySelectorAll('#gasChecks input').forEach((c) => c.addEventListener('change', () => { const k = c.dataset.g; state.on = c.checked ? [...state.on.filter((x) => x !== k), k] : state.on.filter((x) => x !== k); update(); }));
for (const [id, k] of [['tR', 'T'], ['pR', 'p']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('partChk').addEventListener('change', (e) => { state.part = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('real-gas', (v, { entered }) => {
  if (entered) { if (v.gases) state.on = String(v.gases).split(',').map((s) => s.trim()).filter((s) => GAS[s]); const x = Number(v.T); if (v.T !== null && v.T !== '' && v.T !== undefined && Number.isFinite(x)) state.T = x; if (v.parts !== undefined) state.part = !!v.parts; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

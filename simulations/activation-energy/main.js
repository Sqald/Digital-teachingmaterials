'use strict';

/*
 * 活性化エネルギーと触媒（化学 (2) 反応の速さ）
 * 反応できる割合 ∝ exp(−Ea/RT)（アレニウス）。数値は本当の値で計算する。
 * 分布の図：f(E) ∝ √E·exp(−E/θ)。本当の RT（300 K で 2.5 kJ/mol）では Ea の所が見えないので、θ ＝ 8RT として横に引きのばしてかく。
 * 触媒：Ea を 0.6 倍にする（めやす）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const R = 8.314e-3;
const state = { T: 300, Ea: 75, dH: -40, cat: false, cmp: true };
const lesson = { answer: 'show', lock: false };
const EaNow = () => (state.cat ? state.Ea * 0.6 : state.Ea);
const prof = new Plane($('prof'), { equal: false, xmin: 0, xmax: 1, ymin: -110, ymax: 160, pad: { l: 40, r: 10, t: 10, b: 20 } });
const dist = new Plane($('dist'), { equal: false, xmin: 0, xmax: 200, ymin: 0, ymax: 1, pad: { l: 30, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(dist, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const S = (s) => s * s * (3 - 2 * s);
function curve(Ea) { const A = Ea - state.dH * S(0.5); return (s) => state.dH * S(s) + A * Math.exp(-(((s - 0.5) / 0.13) ** 2)); }
const f = (E, T) => { const th = 8 * R * T; return E <= 0 ? 0 : Math.sqrt(E / th) * Math.exp(-E / th); };
function frac(Ea, T) { return Math.exp(-Ea / (R * T)); }
function draw() {
  const hidden = lesson.answer !== 'show';
  prof.begin(); prof.grid(); prof.axes({ ox: 0, oy: -110, xFormat: () => '', yFormat: (v) => `${v}` });
  prof.text('kJ/mol', 0.02, 150, { size: 11, color: '#5b6672' });
  prof.func(curve(state.Ea), { color: '#1f2933', width: 2.5 });
  if (state.cat) prof.func(curve(state.Ea * 0.6), { color: COLORS.second, width: 2.5, dash: [6, 4] });
  const top = Math.max(...Array.from({ length: 101 }, (_, i) => curve(EaNow())(i / 100)));
  prof.segment(0.08, 0, 0.5, 0, { color: '#9aa5b1', dash: [4, 4], width: 1 }); prof.segment(0.5, 0, 0.5, top, { color: COLORS.red, width: 2.5 }); prof.text(`Ea ${fmt(EaNow(), 1)}`, 0.52, top / 2, { size: 12, bold: true, color: COLORS.red });
  prof.segment(0.92, 0, 0.92, state.dH, { color: COLORS.main, width: 2.5 }); prof.text(`ΔH ${fmt(state.dH, 1)}`, 0.78, state.dH / 2, { size: 12, bold: true, color: COLORS.main });
  prof.text('反応物', 0.02, 8, { size: 11 }); prof.text('生成物', 0.86, state.dH + 8, { size: 11 });
  const ymax = Math.max(f(8 * R * state.T * 0.5, state.T), 0.01) * 1.25; dist.setView({ xmin: 0, xmax: 200, ymin: 0, ymax });
  dist.begin(); dist.grid(); dist.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: () => '' }); dist.text('エネルギー（目もりは引きのばし）→', 195, ymax * 0.05, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  if (!hidden) {
    const Ea = EaNow(), pts = [[Ea, 0]]; for (let E = Ea; E <= 200; E += 1) pts.push([E, f(E, state.T)]); pts.push([200, 0]);
    dist.poly(pts, { fill: 'rgba(208,64,43,0.3)', close: true });
    dist.func((E) => f(E, state.T), { color: COLORS.main, width: 2.5, from: 0, to: 200 });
    if (state.cmp) dist.func((E) => f(E, state.T + 10), { color: COLORS.warm, width: 2, dash: [5, 4], from: 0, to: 200 });
  }
  dist.segment(EaNow(), 0, EaNow(), ymax, { color: COLORS.red, width: 2 }); dist.text('Ea', EaNow() + 2, ymax * 0.9, { size: 12, bold: true, color: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', Ea = EaNow(), p = frac(Ea, state.T), p10 = frac(Ea, state.T + 10);
  $('tR').value = state.T; $('tV').textContent = `${state.T} K`; $('eR').value = state.Ea; $('eV').textContent = `${fmt(state.Ea, 1)}`; $('hR').value = state.dH; $('hV').textContent = `${fmt(state.dH, 1)}`;
  $('eR').disabled = lesson.lock; $('hR').disabled = lesson.lock; $('catChk').checked = state.cat; $('cmpChk').checked = state.cmp;
  $('calc').innerHTML = `いまの Ea ＝ ${fmt(Ea, 1)} kJ/mol${state.cat ? '（触媒）' : ''}<br>反応できる分子の割合 e^(−Ea/RT)：<b></b><br>10 K 上げると：<span></span>${state.cat ? `<br>触媒で速さは：<i></i>` : ''}`;
  hideable($('calc').querySelector('b'), `${p.toExponential(2)}`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(p10 / p, 2)} 倍`, hidden);
  if (state.cat) hideable($('calc').querySelector('i'), `${(frac(Ea, state.T) / frac(state.Ea, state.T)).toExponential(2)} 倍（ΔH は同じ）`, hidden);
  redraw();
}
for (const [id, k] of [['tR', 'T'], ['eR', 'Ea'], ['hR', 'dH']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('catChk').addEventListener('change', (e) => { state.cat = e.target.checked; update(); });
$('cmpChk').addEventListener('change', (e) => { state.cmp = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('activation-energy', (v, { entered }) => {
  if (entered) { for (const k of ['T', 'Ea', 'dH']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.catalyst !== undefined) state.cat = !!v.catalyst; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

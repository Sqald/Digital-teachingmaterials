'use strict';

/*
 * 光合成速度と光の強さ（生物 (3) 光合成）
 * 光合成速度 P ＝ min(光で決まる速さ, CO₂・温度で決まる最大の速さ) をなめらかにつないだ形（めやす）：
 *   光：Pmax·(1 − e^{−I/k})、最大：Pmax ＝ 植物の値 × C/(C ＋ 0.03) × f(T)。呼吸 R ＝ 植物の値 × 2^{(T − 25)/10}。
 * 陽生：Pmax 30、k 18、R 3。陰生：Pmax 10、k 4、R 0.6。f(T)：25℃ 付近で最大、40℃ をこえると下がる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PL = { sun: { Pm: 30, k: 18, R: 3, col: COLORS.red, n: '陽生植物' }, shade: { Pm: 10, k: 4, R: 0.6, col: '#2f9a4a', n: '陰生植物' } };
const state = { pl: 'sun', I: 30, C: 0.04, T: 25, cmp: false };
const lesson = { answer: 'show', lock: false };
const fT = (T) => Math.max(0, Math.exp(-(((T - 27) / 11) ** 2)));
function rate(pl, I, C = state.C, T = state.T) { const P = PL[pl], pm = P.Pm * (C / (C + 0.03)) / (0.04 / 0.07) * fT(T), g = pm * (1 - Math.exp(-I / P.k)), R = P.R * 2 ** ((T - 25) / 10); return { net: g - R, gross: g, R, pm }; }
function comp(pl) { let lo = 0, hi = 100; if (rate(pl, 100).net < 0) return null; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (rate(pl, m).net < 0) lo = m; else hi = m; } return (lo + hi) / 2; }
const sat = (pl) => PL[pl].k * 3;
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: -6, ymax: 40, pad: { l: 36, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  plane.text('光の強さ（キロルクス）→', 99, -4.5, { size: 10, color: '#5b6672', align: 'right' });
  sketch.draw();
  const draw1 = (pl, main) => { plane.func((I) => rate(pl, I).net, { color: PL[pl].col, width: main ? 2.8 : 1.6, dash: main ? null : [6, 4] }); if (main) { const c = comp(pl); if (c !== null) { plane.point(c, 0, { r: 5, color: PL[pl].col, label: '補償点', dy: 18 }); } plane.segment(sat(pl), -6, sat(pl), 40, { color: 'rgba(31,41,51,0.3)', dash: [3, 3], width: 1 }); plane.text('光飽和点（めやす）', sat(pl) + 1, 37, { size: 10, color: '#5b6672' }); plane.segment(0, -rate(pl, 0).R, 100, -rate(pl, 0).R, { color: 'rgba(208,64,43,0.25)', width: 1 }); } };
  if (!hidden) { draw1(state.pl, true); if (state.cmp) draw1(state.pl === 'sun' ? 'shade' : 'sun', false); }
  plane.point(state.I, hidden ? 0 : rate(state.pl, state.I).net, { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', r = rate(state.pl, state.I), c = comp(state.pl);
  document.querySelectorAll('#plSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.pl); b.disabled = lesson.lock && b.dataset.p !== state.pl; });
  for (const [id, k, d, u] of [['iR', 'I', 1, ' klx'], ['cR', 'C', 3, '%'], ['tR', 'T', 1, '℃']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)}${u}`; }
  $('cmpChk').checked = state.cmp;
  const lim = state.I < sat(state.pl) * 0.6 ? '光の強さ' : state.C < 0.06 ? 'CO₂ 濃度（または温度）' : '温度';
  $('calc').innerHTML = `${PL[state.pl].n}、光 ${fmt(state.I, 1)} klx<br>見かけの光合成速度：<b></b><br>呼吸速度：${fmt(r.R, 2)}、光合成速度：<span></span><br>補償点：<i></i><br>今の限定要因：<u></u>`;
  hideable($('calc').querySelector('b'), fmt(r.net, 2), hidden); hideable($('calc').querySelector('span'), `${fmt(r.gross, 2)}（＝ 見かけ ＋ 呼吸）`, hidden);
  hideable($('calc').querySelector('i'), c === null ? 'なし（この条件では光合成が呼吸に追いつかない）' : `${fmt(c, 1)} klx`, hidden); hideable($('calc').querySelector('u'), lim, hidden);
  redraw();
}
document.querySelectorAll('#plSeg button').forEach((b) => b.addEventListener('click', () => { state.pl = b.dataset.p; update(); }));
for (const [id, k] of [['iR', 'I'], ['cR', 'C'], ['tR', 'T']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('cmpChk').addEventListener('change', (e) => { state.cmp = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('photosynthesis-rate', (v, { entered }) => {
  if (entered) { if (PL[v.plant]) state.pl = v.plant; for (const k of ['I', 'C', 'T']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.compare !== undefined) state.cmp = !!v.compare; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

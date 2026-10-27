'use strict';

/*
 * 酵素の反応と温度・pH（生物基礎 (1) 代謝・生物 (3)）
 * 速さ v ＝ 酵素量 × f(T) × g(pH) × S/(Km ＋ S)（Km ＝ 1）。
 * f(T)：2 倍/10℃ で上がり、40℃ をこえると変性で下がる（めやすの式）。g(pH)：最適 pH を中心とするつりがね形（アミラーゼ 7、ペプシン 2、トリプシン 8）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const OPT = { amy: 7, pep: 2, try: 8 };
const state = { g: 'T', enz: 'amy', T: 37, pH: 7, S: 5, E: 1 };
const lesson = { answer: 'show', lock: false };
const fT = (T) => 2 ** ((T - 37) / 10) / (1 + Math.exp((T - 47) / 2.5));
const gP = (p) => Math.exp(-(((p - OPT[state.enz]) / 1.6) ** 2));
const v = (T = state.T, p = state.pH, S = state.S, E = state.E) => (E * fT(T) * gP(p) * S) / (1 + S);
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 80, ymin: 0, ymax: 2, pad: { l: 36, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show';
  const X = { T: [0, 80, (x) => v(x), state.T, (x) => `${x}℃`], pH: [0, 14, (x) => v(state.T, x), state.pH, (x) => `${x}`], S: [0, 10, (x) => v(state.T, state.pH, x), state.S, (x) => `${x}`] }[state.g];
  const ymax = Math.max(0.2, 1.25 * Math.max(...Array.from({ length: 101 }, (_, i) => X[2](X[0] + ((X[1] - X[0]) * i) / 100))), state.E * 1.1 * (state.g === 'S' ? 1 : 0));
  plane.setView({ xmin: X[0], xmax: X[1], ymin: 0, ymax }); plane.begin(); plane.grid(); plane.axes({ ox: X[0], oy: 0, xFormat: X[4], yFormat: (y) => fmt(y, 2) });
  plane.text('反応速度', X[0] + (X[1] - X[0]) * 0.02, ymax * 0.95, { size: 11, color: '#5b6672' });
  sketch.draw();
  if (!hidden) { plane.func(X[2], { color: COLORS.main, width: 2.5 }); if (state.g === 'S') plane.segment(0, state.E * fT(state.T) * gP(state.pH), 10, state.E * fT(state.T) * gP(state.pH), { color: '#9aa5b1', dash: [5, 4], width: 1.5 }); }
  plane.point(X[3], hidden ? 0 : X[2](X[3]), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', r = v(), opt = OPT[state.enz];
  document.querySelectorAll('#gSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.g === state.g); b.disabled = lesson.lock && b.dataset.g !== state.g; });
  $('enzSel').value = state.enz; $('enzSel').disabled = lesson.lock;
  for (const [id, k, f] of [['tR', 'T', (x) => `${fmt(x, 1)}℃`], ['pR', 'pH', (x) => fmt(x, 2)], ['sR', 'S', (x) => fmt(x, 2)], ['eR', 'E', (x) => `${fmt(x, 2)} 倍`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); }
  $('calc').innerHTML = `今の反応速度（37℃・最適 pH・基質の濃度 10・酵素 1 倍のときを 1）：<b></b><br>このとき：<span></span>`;
  hideable($('calc').querySelector('b'), fmt(r / (10 / 11), 3), hidden);
  hideable($('calc').querySelector('span'), state.T > 50 ? '高温で酵素が変性し、ほとんどはたらかない（冷やしてももとにもどらない）' : state.T < 10 ? '低温で反応がおそい（温めるともどる）' : Math.abs(state.pH - opt) > 3 ? `pH が最適 pH（${opt}）から大きくはずれ、ほとんどはたらかない` : state.S > 4 ? 'ほとんどの酵素が基質と結合していて、基質をふやしても速さはあまり変わらない' : '基質をふやすと速くなる', hidden);
  redraw();
}
document.querySelectorAll('#gSeg button').forEach((b) => b.addEventListener('click', () => { state.g = b.dataset.g; sketch.clear(); update(); }));
$('enzSel').addEventListener('change', (e) => { state.enz = e.target.value; state.pH = OPT[state.enz]; update(); });
for (const [id, k] of [['tR', 'T'], ['pR', 'pH'], ['sR', 'S'], ['eR', 'E']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('enzyme', (v2, { entered }) => {
  if (entered) { if (['T', 'pH', 'S'].includes(v2.graph)) state.g = v2.graph; if (OPT[v2.enzyme] !== undefined) { state.enz = v2.enzyme; state.pH = OPT[state.enz]; } if (v2.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v2.lock;
  lesson.answer = v2.answer;
  predict.apply(v2.predict, entered);
  update();
});

'use strict';

/*
 * 捕食者と被食者の数の変動（生物 (5) 生態と環境）
 * ロトカ・ヴォルテラ方程式 dx/dt ＝ ax − bxy、dy/dt ＝ cbxy − dy を 4 次のルンゲ・クッタ法で 30 年分解く。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 1, b: 0.02, c: 0.3, d: 0.6, x0: 100, y0: 20 };
const lesson = { answer: 'show', lock: false };
const TMAX = 30;
function solve() {
  const { a, b, c, d } = state, f = ([x, y]) => [a * x - b * x * y, c * b * x * y - d * y], h = 0.01, out = [[0, state.x0, state.y0]]; let s = [state.x0, state.y0];
  for (let t = h; t <= TMAX + 1e-9; t += h) { const k1 = f(s), k2 = f(s.map((v, i) => v + (h / 2) * k1[i])), k3 = f(s.map((v, i) => v + (h / 2) * k2[i])), k4 = f(s.map((v, i) => v + h * k3[i])); s = s.map((v, i) => Math.max(0, v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))); out.push([t, s[0], s[1]]); }
  return out;
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: TMAX, ymin: 0, ymax: 300, pad: { l: 36, r: 10, t: 10, b: 24 } });
const phase = new Plane($('phase'), { equal: false, xmin: 0, xmax: 300, ymin: 0, ymax: 150, pad: { l: 36, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show', S = solve(), mx = Math.max(...S.map((p) => Math.max(p[1], p[2]))), my = Math.max(...S.map((p) => p[2]));
  plane.setView({ xmin: 0, xmax: TMAX, ymin: 0, ymax: Math.max(50, mx * 1.1) }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}年`, yFormat: (v) => `${v}` });
  sketch.draw();
  if (!hidden) { plane.poly(S.map((p) => [p[0], p[1]]), { color: '#2f9a4a', width: 2.5 }); plane.poly(S.map((p) => [p[0], p[2]]), { color: COLORS.red, width: 2.5 }); }
  phase.setView({ xmin: 0, xmax: Math.max(50, Math.max(...S.map((p) => p[1])) * 1.1), ymin: 0, ymax: Math.max(20, my * 1.1) }); phase.begin(); phase.grid(); phase.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  if (!hidden) { phase.poly(S.map((p) => [p[1], p[2]]), { color: '#9a4ab0', width: 2 }); phase.point(state.d / (state.c * state.b), state.a / state.b, { r: 4, color: '#1f2933', label: 'つりあい', dx: 6 }); }
  phase.point(state.x0, state.y0, { r: 5, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = solve();
  for (const [id, k, d] of [['aR', 'a', 2], ['bR', 'b', 3], ['cR', 'c', 2], ['dR', 'd', 2], ['x0R', 'x0', 0], ['y0R', 'y0', 0]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = fmt(state[k], d); if (['aR', 'bR', 'cR', 'dR'].includes(id)) $(id).disabled = lesson.lock; }
  // 被食者・捕食者の最初の山の時刻
  const peak = (i) => { for (let k = 1; k < S.length - 1; k++) if (S[k][i] > S[k - 1][i] && S[k][i] >= S[k + 1][i]) return S[k][0]; return null; };
  const px = peak(1), py = peak(2);
  $('calc').innerHTML = `つりあいの点：被食者 ${fmt(state.d / (state.c * state.b), 0)}、捕食者 ${fmt(state.a / state.b, 0)}<br>山の時刻：<b></b>`;
  hideable($('calc').querySelector('b'), px !== null && py !== null ? `被食者 ${fmt(px, 1)} 年、捕食者 ${fmt(py, 1)} 年（捕食者の山が ${fmt(py - px > 0 ? py - px : py, 1)} 年おくれる）` : '山がない（つりあいの点から始めると変動しない）', hidden);
  redraw();
}
for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['cR', 'c'], ['dR', 'd'], ['x0R', 'x0'], ['y0R', 'y0']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('predator-prey', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 'c', 'd', 'x0', 'y0']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

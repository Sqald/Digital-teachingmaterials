'use strict';

/*
 * 確率変数の期待値と分散（数B (2) 確率分布）
 * 値 xₖ と重み wₖ（確率 pₖ ＝ wₖ/Σw）。E・V・σ と、Y ＝ aX ＋ b の E・V・σ。棒の上端をドラッグして重みを変える。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PRE = { dice: { xs: [1, 2, 3, 4, 5, 6], w: [1, 1, 1, 1, 1, 1] }, coin: { xs: [0, 1, 2, 3], w: [1, 3, 3, 1] }, free: { xs: [0, 1, 2, 3, 4], w: [1, 2, 4, 2, 1] } };
const state = { pre: 'dice', xs: [], w: [], a: 1, b: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 7, ymin: 0, ymax: 0.6, pad: { l: 44, r: 12, t: 10, b: 26 } });
function load(k) { state.pre = k; state.xs = PRE[k].xs.slice(); state.w = PRE[k].w.slice(); }
const probs = () => { const s = state.w.reduce((a, b) => a + b, 0); return state.w.map((w) => w / s); };
function stats(xs, ps) { const E = xs.reduce((s, x, i) => s + x * ps[i], 0), E2 = xs.reduce((s, x, i) => s + x * x * ps[i], 0); return { E, E2, V: E2 - E * E }; }
let handles = [];
draggable(plane, { [Symbol.iterator]: function* () { yield* handles; } }, () => {});
function draw() {
  const ps = probs(), hidden = lesson.answer !== 'show', st = stats(state.xs, ps), ymax = Math.max(0.3, ...ps) * 1.25;
  plane.setView({ xmin: Math.min(...state.xs) - 1, xmax: Math.max(...state.xs) + 1, ymin: 0, ymax, xStep: 1 });
  plane.begin(); plane.grid(); plane.axes({ oy: 0, ox: Math.min(...state.xs) - 1 });
  state.xs.forEach((x, i) => { plane.rect(x - 0.3, 0, x + 0.3, ps[i], { fill: 'rgba(31,122,209,0.55)', stroke: COLORS.main }); plane.text(fmt(ps[i], 3), x, ps[i], { dy: -10, align: 'center', size: 11 }); plane.point(x, ps[i], { r: 5, color: COLORS.main }); });
  if (!hidden) { plane.segment(st.E, 0, st.E, ymax, { color: COLORS.red, width: 2, dash: [5, 4] }); plane.text(`E(X) ＝ ${fmt(st.E, 3)}`, st.E, ymax * 0.95, { dx: 6, size: 12, bold: true, color: COLORS.red }); const s = Math.sqrt(st.V); plane.segment(st.E - s, ymax * 0.85, st.E + s, ymax * 0.85, { color: COLORS.warm, width: 4 }); plane.text('± σ', st.E + s, ymax * 0.85, { dx: 6, size: 12, color: COLORS.warm }); }
}
const redraw = redrawer(draw);
function update() {
  const ps = probs(), hidden = lesson.answer !== 'show', st = stats(state.xs, ps), { a, b } = state;
  handles = state.xs.map((x, i) => ({ get: () => ({ x, y: probs()[i] }), set: (px, py) => { if (lesson.lock) return; const others = state.w.reduce((s, w, j) => (j === i ? s : s + w), 0), p = Math.max(0, Math.min(0.95, py)); state.w[i] = others > 0 ? (p * others) / (1 - p) : 1; state.w[i] = Math.round(state.w[i] * 1000) / 1000; update(); } }));
  document.querySelectorAll('#preSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.p === state.pre));
  $('aR').value = a; $('bR').value = b; $('aV').textContent = fmt(a, 1); $('bV').textContent = fmt(b, 0);
  $('calc').innerHTML = `E(X) ＝ ${state.xs.map((x, i) => `${x}×${fmt(ps[i], 3)}`).join(' ＋ ')} ＝ <b></b><br>E(X²) ＝ ${fmt(st.E2, 4)}<br>V(X) ＝ E(X²) − {E(X)}² ＝ <span></span>、σ ＝ <i></i><hr>Y ＝ ${fmt(a, 1)}X ${b >= 0 ? '＋' : '−'} ${Math.abs(b)}<br>E(Y) ＝ ${fmt(a, 1)} × E(X) ＋ (${b}) ＝ <u></u><br>V(Y) ＝ ${fmt(a * a, 2)} × V(X) ＝ <s style="text-decoration:none"></s>`;
  const q = (sel) => $('calc').querySelector(sel);
  hideable(q('b'), fmt(st.E, 4), hidden); hideable(q('span'), fmt(st.V, 4), hidden); hideable(q('i'), fmt(Math.sqrt(st.V), 4), hidden);
  hideable(q('u'), fmt(a * st.E + b, 4), hidden); hideable(q('s'), fmt(a * a * st.V, 4), hidden);
  redraw();
}
document.querySelectorAll('#preSeg button').forEach((bt) => bt.addEventListener('click', () => { load(bt.dataset.p); update(); }));
for (const k of ['a', 'b']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
load('dice'); update();

window.Steps.init('random-variable', (v, { entered }) => {
  if (entered && PRE[v.preset]) load(v.preset);
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

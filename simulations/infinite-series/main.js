'use strict';

/*
 * 無限級数（数Ⅲ (2) 極限）
 * 正方形の図：k 番目の長方形（面積 1/2ᵏ）を、たて・横を交互に半分にしてぬる。グラフは a、r の等比級数の部分和と極限 a/(1 − r)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 6, a: 0.5, r: 0.5 };
const lesson = { answer: 'show', lock: false };
const gp = new Plane($('gr'), { equal: false, xmin: 0, xmax: 31, ymin: -1, ymax: 2, pad: { l: 36, r: 10, t: 8, b: 22 } });
const S = (k) => (Math.abs(state.r - 1) < 1e-12 ? state.a * k : (state.a * (1 - state.r ** k)) / (1 - state.r));
function drawSq() {
  const c = $('sq'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, s = W - 20; x.clearRect(0, 0, W, W);
  x.strokeStyle = '#1f2933'; x.lineWidth = 2; x.strokeRect(10, 10, s, s);
  let rx = 10, ry = 10, rw = s, rh = s;
  for (let k = 1; k <= Math.min(state.n, 20); k++) {
    x.fillStyle = `hsla(${(k * 37) % 360},65%,60%,0.85)`;
    if (k % 2) { x.fillRect(rx, ry, rw / 2, rh); if (k <= 6) { x.fillStyle = '#1f2933'; x.font = `${Math.max(9, 16 - k)}px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText(`1/${2 ** k}`, rx + rw / 4, ry + rh / 2); } rx += rw / 2; rw /= 2; }
    else { x.fillRect(rx, ry, rw, rh / 2); if (k <= 6) { x.fillStyle = '#1f2933'; x.font = `${Math.max(9, 16 - k)}px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText(`1/${2 ** k}`, rx + rw / 2, ry + rh / 4); } ry += rh / 2; rh /= 2; }
  }
}
function draw() {
  drawSq();
  const hidden = lesson.answer !== 'show', conv = Math.abs(state.r) < 1, L = conv ? state.a / (1 - state.r) : null;
  const vals = Array.from({ length: 30 }, (_, i) => S(i + 1)), lim = Math.max(2, ...vals.slice(0, state.n).map((v) => Math.min(20, Math.abs(v))), L ? Math.abs(L) + 0.5 : 0);
  gp.setView({ xmin: 0, xmax: 31, ymin: Math.min(-0.5, ...vals.slice(0, state.n).map((v) => Math.max(-20, v))) - 0.2, ymax: lim * 1.1 });
  gp.begin(); gp.grid(); gp.axes({ ox: 0 });
  if (conv && !hidden) { gp.func(() => L, { color: COLORS.red, width: 2, dash: [6, 4] }); gp.text(`a/(1 − r) ＝ ${fmt(L, 4)}`, 30, L, { dy: -10, align: 'right', size: 12, bold: true, color: COLORS.red }); }
  vals.slice(0, state.n).forEach((v, i) => { if (Math.abs(v) < 1e6) gp.point(i + 1, v, { r: 4, color: COLORS.main }); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { n, a, r } = state, conv = Math.abs(r) < 1;
  for (const k of ['n', 'a', 'r']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock && k !== 'n'; }
  $('calc').innerHTML = `S<sub>${n}</sub> ＝ ${fmt(a, 2)}(1 − ${fmt(r, 2)}<sup>${n}</sup>) ÷ (1 − ${fmt(r, 2)}) ＝ ${fmt(S(n), 6)}<br>無限級数の和：<b></b><br><small>正方形の図（a ＝ r ＝ 1/2）：ぬった面積 ${fmt(1 - 0.5 ** n, 6)}、残り 1/${2 ** Math.min(n, 30)}</small>`;
  hideable($('calc').querySelector('b'), conv ? `|r| ＜ 1 なので収束、${fmt(a, 2)} ÷ (1 − ${fmt(r, 2)}) ＝ ${fmt(a / (1 - r), 6)}` : '|r| ≧ 1 なので発散（または振動）', hidden);
  redraw();
}
for (const k of ['n', 'a', 'r']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('infinite-series', (v, { entered }) => {
  if (entered) for (const k of ['n', 'a', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

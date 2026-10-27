'use strict';

/*
 * 免疫のしくみ（生物基礎 (2) 免疫）
 * 抗体の量 ＝ 大きさ × ((t − 開始 − 遅れ)/τ)² e^{−(t − 開始 − 遅れ)/τ} の形（めやす）。
 * 一次応答：遅れ 4 日、τ 3 日、大きさ 1。二次応答：遅れ 1 日、τ 3 日、大きさ 40（記憶細胞があるとき）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { sec: 'A', d: 40, log: true };
const lesson = { answer: 'show', lock: false };
const pulse = (t, s, delay, tau, amp) => { const x = t - s - delay; return x <= 0 ? 0 : amp * (x / tau) ** 2 * Math.exp(-x / tau) / (4 * Math.exp(-2)); };
const abA = (t) => pulse(t, 0, 4, 3, 1) + (state.sec === 'A' ? pulse(t, state.d, 1, 3, 40) : 0);
const abB = (t) => (state.sec === 'B' ? pulse(t, state.d, 4, 3, 1) : 0);
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: -2, ymax: 2, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const Y = (v) => (state.log ? Math.log10(Math.max(v, 0.01)) : v);
function draw() {
  const hidden = lesson.answer !== 'show';
  if (state.log) plane.setView({ xmin: 0, xmax: 100, ymin: -2, ymax: 2 }); else plane.setView({ xmin: 0, xmax: 100, ymin: 0, ymax: 45 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: plane.r.ymin, xFormat: (v) => `${v}日`, yFormat: (v) => (state.log ? (Number.isInteger(v) ? `10^${v}` : "") : `${v}`) });
  [[0, 'A'], ...(state.sec !== 'none' ? [[state.d, state.sec]] : [])].forEach(([d, a]) => { plane.segment(d, plane.r.ymin, d, plane.r.ymax, { color: a === 'A' ? 'rgba(208,64,43,0.4)' : 'rgba(31,122,209,0.4)', dash: [5, 4], width: 1.5 }); plane.text(`抗原 ${a}`, d + 1, plane.r.ymax - (plane.r.ymax - plane.r.ymin) * 0.05, { size: 11, bold: true, color: a === 'A' ? COLORS.red : COLORS.main }); });
  sketch.draw();
  if (!hidden) { plane.func((t) => Y(abA(t)), { color: COLORS.red, width: 2.5 }); if (state.sec === 'B') plane.func((t) => Y(abB(t)), { color: COLORS.main, width: 2.5 }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#secSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.sec); b.disabled = lesson.lock && b.dataset.s !== state.sec; });
  $('dR').value = state.d; $('dV').textContent = `${state.d}日`; $('logChk').checked = state.log;
  const p1 = Math.max(...Array.from({ length: 300 }, (_, i) => abA(i * 0.1))), p2 = state.sec === 'A' ? Math.max(...Array.from({ length: 300 }, (_, i) => abA(state.d + i * 0.1))) : state.sec === 'B' ? Math.max(...Array.from({ length: 300 }, (_, i) => abB(state.d + i * 0.1))) : 0;
  $('calc').innerHTML = `1 回目（抗原 A）の最大の量を 1 とすると<br>2 回目のあとの最大の量：<b></b><br>ふえはじめるまで：<span></span>`;
  hideable($('calc').querySelector('b'), state.sec === 'none' ? '－' : `${fmt(p2 / p1, 1)}（${state.sec === 'A' ? '二次応答' : 'ちがう抗原なので一次応答'}）`, hidden);
  hideable($('calc').querySelector('span'), state.sec === 'A' ? '1 回目：約 4 日、2 回目：約 1 日（記憶細胞があるので速い）' : state.sec === 'B' ? 'どちらも約 4 日（抗原 B の記憶細胞はない）' : '1 回目：約 4 日', hidden);
  redraw();
}
document.querySelectorAll('#secSeg button').forEach((b) => b.addEventListener('click', () => { state.sec = b.dataset.s; update(); }));
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('logChk').addEventListener('change', (e) => { state.log = e.target.checked; sketch.clear(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('immunity', (v, { entered }) => {
  if (entered) { if (['A', 'B', 'none'].includes(v.second)) state.sec = v.second; const d = Number(v.day); if (v.day !== null && v.day !== '' && v.day !== undefined && Number.isFinite(d)) state.d = d; if (v.log !== undefined) state.log = !!v.log; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

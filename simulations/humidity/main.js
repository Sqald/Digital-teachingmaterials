'use strict';

/*
 * 湿度と露点（中2 理2-(4) 気象観測・天気の変化）
 * 空気 1 m³ がふくむことのできる水蒸気の最大の量（飽和水蒸気量）は気温が高いほど大きい。
 * 湿度（％）＝ 空気 1 m³ 中の水蒸気量 ÷ その気温での飽和水蒸気量 × 100。
 * 空気を冷やすと、水蒸気量が飽和水蒸気量と等しくなる温度（露点）で水てきができ始め、それより下がると、差の分が水てきになる。
 * 飽和水蒸気量はテテンスの式から計算した（20℃ で約 17.3 g/m³）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const sat = (T) => (217 * 6.1078 * 10 ** ((7.5 * T) / (T + 237.3))) / (T + 273.15);
const state = { T: 25, v: 13, T0: 25, v0: 13, cooling: false };
const lesson = { answer: 'show', graph: 'show', lock: false };
function dewPoint(v) { let lo = -40, hi = 50; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (sat(m) < v) lo = m; else hi = m; } return (lo + hi) / 2; }
const plane = new Plane($('plane'), { equal: false, xmin: -10, xmax: 40, ymin: 0, ymax: 52, pad: { l: 40, r: 12, t: 10, b: 26 }, xLabel: '気温（℃）', yLabel: '水蒸気量（g/m³）' });
draggable(plane, [{ get: () => ({ x: state.T, y: Math.min(state.v, sat(state.T)) }), set: (x, y) => { if (lesson.lock) return; state.T = Math.max(-10, Math.min(40, Math.round(x))); state.v = Math.max(0, Math.min(sat(state.T), Math.round(y * 2) / 2)); state.T0 = state.T; state.v0 = state.v; update(); } }], () => {});

function draw() {
  const hidden = lesson.answer !== 'show', show = lesson.graph === 'show';
  plane.setView({ xmin: -10, xmax: 40, ymin: 0, ymax: 52, xStep: 5, yStep: 5 });
  plane.begin(); plane.grid(); plane.axes({ ox: -10 });
  if (show) {
    plane.func(sat, { color: COLORS.main, width: 3 });
    plane.text('飽和水蒸気量', 33, sat(33), { dx: -8, dy: -10, align: 'right', color: COLORS.main, bold: true });
  }
  const v = Math.min(state.v0, sat(state.T)), dp = dewPoint(state.v0);
  // 水蒸気量（今）と、ふくめる残り
  plane.segment(state.T, 0, state.T, v, { color: COLORS.second, width: 6 });
  if (show) plane.segment(state.T, v, state.T, sat(state.T), { color: 'rgba(31,122,209,0.35)', width: 6 });
  if (state.v0 > sat(state.T) + 1e-9) plane.segment(state.T, sat(state.T), state.T, state.v0, { color: COLORS.red, width: 6, dash: [4, 3] });
  if (!hidden && show) { plane.segment(dp, state.v0, state.T0, state.v0, { color: COLORS.soft, width: 1.5, dash: [5, 4] }); plane.point(dp, state.v0, { r: 5, color: COLORS.third, label: `露点 ${fmt(dp, 1)}℃`, dx: -10, align: 'right' }); }
  plane.point(state.T, v, { r: 7, color: COLORS.second, halo: 'rgba(35,136,91,0.15)' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', s = sat(state.T), v = Math.min(state.v0, s), dp = dewPoint(state.v0);
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`; $('vR').value = state.v0; $('vV').textContent = `${fmt(state.v0, 1)} g`;
  $('tR').disabled = $('vR').disabled = lesson.lock || state.cooling;
  const drop = Math.max(0, state.v0 - s);
  $('calc').innerHTML = `${state.T}℃ の飽和水蒸気量：<b></b><br>湿度 ＝ ${fmt(v, 1)} ÷ ${fmt(s, 1)} × 100 ＝ <b></b>${drop > 0 ? `<br>水てきになった量：<b></b>` : ''}`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], `${fmt(s, 1)} g/m³`, hidden); hideable(bs[1], `${fmt((v / s) * 100, 0)}%`, hidden);
  if (drop > 0) hideable(bs[2], `${fmt(state.v0, 1)} − ${fmt(s, 1)} ＝ ${fmt(drop, 1)} g（1 m³ あたり）`, hidden);
  $('dew').innerHTML = `水蒸気量 ${fmt(state.v0, 1)} g/m³ の空気の露点：<b></b><br><small>露点は水蒸気量だけで決まる（気温によらない）。冷やして露点より下がると、くもりや雲・きりができる</small>`;
  hideable($('dew').querySelector('b'), `約 ${fmt(dp, 1)}℃`, hidden);
  const Ts = [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40];
  $('tbl').innerHTML = `<tr><th>気温（℃）</th>${Ts.map((t) => `<td>${t}</td>`).join('')}</tr><tr><th>飽和水蒸気量（g/m³）</th>${Ts.map((t) => `<td>${fmt(sat(t), 1)}</td>`).join('')}</tr>`;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}
let last = 0;
function tick(now) { if (!state.cooling) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.T = Math.max(-10, state.T - dt * 4); state.T = Math.round(state.T * 10) / 10; if (state.T <= -10 || state.T <= dewPoint(state.v0) - 8) state.cooling = false; update(); if (state.cooling) requestAnimationFrame(tick); }
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); state.T0 = state.T; state.v0 = Math.min(state.v0, sat(state.T)); update(); });
$('vR').addEventListener('input', (e) => { state.v0 = Math.min(Number(e.target.value), sat(state.T)); update(); });
$('coolBtn').addEventListener('click', () => { if (state.cooling) return; state.cooling = true; last = performance.now(); requestAnimationFrame(tick); update(); });
$('resetBtn').addEventListener('click', () => { state.cooling = false; state.T = state.T0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('humidity', (v, { entered }) => {
  if (entered) {
    const T = Number(v.temp), w = Number(v.vapor);
    if (v.temp !== null && v.temp !== '' && Number.isFinite(T)) { state.T = state.T0 = Math.min(40, Math.max(-10, T)); }
    if (v.vapor !== null && v.vapor !== '' && Number.isFinite(w)) state.v0 = Math.min(w, sat(state.T));
    state.cooling = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  update();
});

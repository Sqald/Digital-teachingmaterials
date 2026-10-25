'use strict';

/*
 * 2倍角・半角の公式（数Ⅱ (4) 三角関数）
 * 左辺（赤）と右辺（青の点線）のグラフを重ね、どの θ でも一致することを見せる。単位円には θ と 2θ（半角では θ/2）の動径。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'sin', deg: 40 };
const lesson = { answer: 'show', lock: false };
const cp = new Plane($('circ'), { xmin: -1.4, xmax: 1.4, ymin: -1.4, ymax: 1.4 });
const gp = new Plane($('graph'), { equal: false, xmin: 0, xmax: 2 * Math.PI, ymin: -1.4, ymax: 1.4, xStep: Math.PI / 2, yStep: 0.5, pad: { l: 30, r: 10, t: 8, b: 22 } });
const F = {
  sin: { L: (t) => Math.sin(2 * t), R: (t) => 2 * Math.sin(t) * Math.cos(t), ln: 'sin 2θ', rn: '2 sin θ cos θ' },
  cos: { L: (t) => Math.cos(2 * t), R: (t) => 1 - 2 * Math.sin(t) ** 2, ln: 'cos 2θ', rn: '1 − 2sin²θ' },
  half: { L: (t) => Math.sin(t / 2) ** 2, R: (t) => (1 - Math.cos(t)) / 2, ln: 'sin²(θ/2)', rn: '(1 − cos θ)/2' },
};
function draw() {
  const t = (state.deg * Math.PI) / 180, f = F[state.mode], hidden = lesson.answer !== 'show';
  cp.begin(); cp.grid(); cp.axes();
  cp.circle(0, 0, 1, { color: COLORS.ink, width: 2 });
  const t2 = state.mode === 'half' ? t / 2 : 2 * t;
  for (const [a, col, n] of [[t, COLORS.main, 'θ'], [t2, COLORS.red, state.mode === 'half' ? 'θ/2' : '2θ']]) { cp.segment(0, 0, Math.cos(a), Math.sin(a), { color: col, width: 2.5 }); cp.point(Math.cos(a), Math.sin(a), { r: 5, color: col, label: n }); }
  if (state.mode === 'sin') cp.segment(Math.cos(t2), 0, Math.cos(t2), Math.sin(t2), { color: COLORS.red, width: 2, dash: [4, 3] });
  if (state.mode !== 'sin') cp.segment(0, 0, Math.cos(t2), 0, { color: COLORS.red, width: 2, dash: [4, 3] });
  gp.begin(); gp.grid(); gp.axes({ xFormat: (v) => `${fmt((v * 180) / Math.PI, 0)}°` });
  gp.func(f.L, { color: COLORS.red, width: 3.5 });
  if (!hidden) gp.func(f.R, { color: COLORS.main, width: 2, dash: [6, 5] });
  gp.segment(t, -1.4, t, 1.4, { color: 'rgba(0,0,0,0.3)', width: 1, dash: [3, 3] });
  gp.point(t, f.L(t), { r: 5, color: COLORS.red });
  gp.text(`赤：${f.ln}`, 0.1, 1.3, { size: 12, bold: true, color: COLORS.red });
  gp.text(`青の点線：${f.rn}`, 0.1, 1.1, { size: 12, bold: true, color: COLORS.main });
}
const redraw = redrawer(draw);
function update() {
  const t = (state.deg * Math.PI) / 180, f = F[state.mode], hidden = lesson.answer !== 'show', s = Math.sin(t), c = Math.cos(t);
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  $('tR').value = state.deg; $('tV').textContent = `${state.deg}°`; $('tR').disabled = lesson.lock;
  let html = `θ ＝ ${state.deg}°：sin θ ＝ ${fmt(s, 4)}、cos θ ＝ ${fmt(c, 4)}<br>${f.ln} ＝ ${fmt(f.L(t), 4)}<br>`;
  if (state.mode === 'sin') html += `2 sin θ cos θ ＝ 2 × ${fmt(s, 4)} × ${fmt(c, 4)} ＝ <b></b>`;
  else if (state.mode === 'cos') html += `cos²θ − sin²θ ＝ <b></b><br>1 − 2sin²θ ＝ <span></span><br>2cos²θ − 1 ＝ <i></i>`;
  else html += `(1 − cos θ)/2 ＝ (1 − ${fmt(c, 4)}) ÷ 2 ＝ <b></b><br>cos²(θ/2) ＝ (1 ＋ cos θ)/2 ＝ <span></span>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), fmt(state.mode === 'cos' ? c * c - s * s : f.R(t), 4), hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), fmt(state.mode === 'cos' ? 1 - 2 * s * s : (1 + c) / 2, 4), hidden);
  if ($('calc').querySelector('i')) hideable($('calc').querySelector('i'), fmt(2 * c * c - 1, 4), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('tR').addEventListener('input', (e) => { state.deg = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('double-angle', (v, { entered }) => {
  if (entered) { if (F[v.mode]) state.mode = v.mode; const d = Number(v.deg); if (v.deg !== null && v.deg !== '' && Number.isFinite(d)) state.deg = d; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

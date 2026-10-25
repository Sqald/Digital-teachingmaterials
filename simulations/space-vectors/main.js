'use strict';

/*
 * 空間ベクトルと座標（数C (1) 空間のベクトル）
 * 座標空間に点 A・B をとり、ベクトル OA・OB・AB、距離、内積となす角を計算する。図は Solid3D.View（ドラッグで回す）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { A: [3, 1, 2], B: [-1, 3, 1], box: true };
const lesson = { answer: 'show', lock: false };
const view = new Solid3D.View($('plane'), { yaw: 35, pitch: 22, onChange: () => redraw() });
function draw() {
  const { A, B } = state, hidden = lesson.answer !== 'show';
  view.begin(5.5);
  for (let i = -4; i <= 4; i++) { view.line([i, -4, 0], [i, 4, 0], { color: '#eef1f4', width: 1 }); view.line([-4, i, 0], [4, i, 0], { color: '#eef1f4', width: 1 }); }
  for (const [p, n, c] of [[[5, 0, 0], 'x', COLORS.ink], [[0, 5, 0], 'y', COLORS.ink], [[0, 0, 5], 'z', COLORS.ink]]) { view.line([0, 0, 0], p, { color: c, width: 1.5 }); view.text(n, p, { bold: true }); }
  const box = (P, col) => { if (!state.box) return; const [x, y, z] = P; for (const [a, b] of [[[x, y, 0], [x, y, z]], [[x, 0, 0], [x, y, 0]], [[0, y, 0], [x, y, 0]]]) view.line(a, b, { color: col, width: 1, dash: [4, 4] }); };
  box(A, 'rgba(31,122,209,0.6)'); box(B, 'rgba(208,64,43,0.6)');
  view.line([0, 0, 0], A, { color: COLORS.main, width: 2.5 }); view.line([0, 0, 0], B, { color: COLORS.red, width: 2.5 });
  if (!hidden) view.line(A, B, { color: COLORS.second, width: 3.5 });
  view.point(A, { r: 6, color: COLORS.main, label: `A(${A.join(', ')})` }); view.point(B, { r: 6, color: COLORS.red, label: `B(${B.join(', ')})` });
  view.point([0, 0, 0], { r: 3, color: COLORS.ink, label: 'O' });
}
const redraw = redrawer(draw);
function update() {
  const { A, B } = state, hidden = lesson.answer !== 'show', d = B.map((v, i) => v - A[i]), dot = A.reduce((s, v, i) => s + v * B[i], 0), la = Math.hypot(...A), lb = Math.hypot(...B);
  ['x', 'y', 'z'].forEach((c, i) => { $(`a${c}R`).value = A[i]; $(`a${c}V`).textContent = A[i]; $(`b${c}R`).value = B[i]; $(`b${c}V`).textContent = B[i]; $(`a${c}R`).disabled = lesson.lock; });
  $('boxChk').checked = state.box;
  $('calc').innerHTML = `AB ＝ (${d.join(', ')})<br>|AB| ＝ √(${d.map((v) => `${v}²`).join(' ＋ ')}) ＝ <b></b><br>OA・OB ＝ ${A.map((v, i) => `${v}×${B[i]}`).join(' ＋ ')} ＝ <span></span><br>∠AOB ＝ <i></i><br>中点：(${A.map((v, i) => fmt((v + B[i]) / 2, 1)).join(', ')})`;
  hideable($('calc').querySelector('b'), `√${d.reduce((s, v) => s + v * v, 0)} ＝ ${fmt(Math.hypot(...d), 4)}`, hidden);
  hideable($('calc').querySelector('span'), String(dot), hidden);
  hideable($('calc').querySelector('i'), la && lb ? `${fmt((Math.acos(Math.max(-1, Math.min(1, dot / (la * lb)))) * 180) / Math.PI, 2)}°` : '－', hidden);
  redraw();
}
['x', 'y', 'z'].forEach((c, i) => { $(`a${c}R`).addEventListener('input', (e) => { state.A[i] = Number(e.target.value); update(); }); $(`b${c}R`).addEventListener('input', (e) => { state.B[i] = Number(e.target.value); update(); }); });
$('boxChk').addEventListener('change', (e) => { state.box = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('space-vectors', (v, { entered }) => {
  if (entered && v.reset) { state.A = [3, 1, 2]; state.B = [-1, 3, 1]; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

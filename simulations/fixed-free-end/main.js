'use strict';

/*
 * 自由端反射と固定端反射（物理基礎 (3) 波）
 * はしを x ＝ 10、波の速さ 1。入射波 f(x − t)、反射波 ± f(20 − x − t)（自由端 ＋、固定端 −）。x ≦ 10 の部分だけが実際の媒質。
 * 答えを隠すと、反射波と合成波を隠して、入射波（はしをこえた部分は点線）だけを見せる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const END = 10;
const SH = {
  tri: (u) => (u > -1.5 && u < 1.5 ? 1 - Math.abs(u) / 1.5 : 0),
  saw: (u) => (u > -2 && u <= 0 ? 1 + u / 2 : u > 0 && u < 0.6 ? 1 - u / 0.6 : 0),
  sine: (u) => (u < 0 ? 0.8 * Math.sin((2 * Math.PI * u) / 4) : 0),
};
const state = { e: 'fixed', s: 'saw', t: 4, parts: true, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 14, ymin: -2, ymax: 2, pad: { l: 20, r: 10, t: 8, b: 20 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const start = () => (state.s === 'sine' ? 0 : 3);
const inc = (x, t) => SH[state.s](x - start() - t);
const ref = (x, t) => (state.e === 'free' ? 1 : -1) * SH[state.s](2 * END - x - start() - t);
function draw() {
  const hidden = lesson.answer !== 'show', t = state.t;
  plane.begin(); plane.grid(); plane.axes({ xFormat: () => '', yFormat: () => '' });
  plane.rect(END, -2, 14, 2, { fill: 'rgba(91,102,114,0.08)' });
  if (state.e === 'fixed') plane.rect(END, -2, END + 0.25, 2, { fill: '#5b6672' });
  else { plane.segment(END + 0.15, -2, END + 0.15, 2, { color: '#5b6672', width: 2 }); plane.point(END, inc(END, t) + ref(END, t), { r: 5, color: '#5b6672', hollow: true }); }
  plane.text(state.e === 'fixed' ? '固定端' : '自由端', END, 1.9, { dy: 4, dx: 6, size: 12, bold: true, color: COLORS.soft, bg: false });
  if (state.parts || hidden) {
    plane.func((x) => inc(x, t), { color: COLORS.main, width: 2, dash: [6, 4], from: 0, to: END });
    plane.func((x) => inc(x, t), { color: 'rgba(31,122,209,0.35)', width: 2, dash: [3, 4], from: END, to: 14 });
    if (!hidden) { plane.func((x) => ref(x, t), { color: COLORS.red, width: 2, dash: [6, 4], from: 0, to: END }); plane.func((x) => (state.e === 'free' ? 1 : -1) * inc(2 * END - x, t), { color: 'rgba(208,64,43,0.25)', width: 1.5, dash: [3, 4], from: END, to: 14 }); }
  }
  sketch.draw();
  if (!hidden) plane.func((x) => inc(x, t) + ref(x, t), { color: COLORS.ink, width: 3.5, from: 0, to: END });
  else plane.func((x) => inc(x, t), { color: COLORS.ink, width: 3.5, from: 0, to: Math.min(END, start() + t - 2.2) });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#endSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.e === state.e); b.disabled = lesson.lock && b.dataset.e !== state.e; });
  document.querySelectorAll('#shapeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('tR').value = state.t; $('tV').textContent = fmt(state.t, 2); $('partsChk').checked = state.parts;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('calc').innerHTML = `青の点線：入射波　赤の点線：反射波　黒：合成波（実際の形）<br>反射波の向き：<b></b><br>はしの点の動き：<span></span>`;
  hideable($('calc').querySelector('b'), state.e === 'free' ? '上下そのまま（山は山で返る）' : '上下が逆（山は谷になって返る）', hidden);
  hideable($('calc').querySelector('span'), state.e === 'free' ? '大きくゆれる（入射波の 2 倍まで）' : 'いつも 0（動かない）', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * 1.5; if (state.t > 16) { state.t = 0; } update(); } requestAnimationFrame(loop); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
document.querySelectorAll('#endSeg button').forEach((b) => b.addEventListener('click', () => { state.e = b.dataset.e; update(); }));
document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('partsChk').addEventListener('change', (e) => { state.parts = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('fixed-free-end', (v, { entered }) => {
  if (entered) { if (v.end === 'free' || v.end === 'fixed') state.e = v.end; if (SH[v.shape]) state.s = v.shape; const t = Number(v.t); if (v.t !== null && v.t !== '' && v.t !== undefined && Number.isFinite(t)) state.t = t; state.playing = false; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

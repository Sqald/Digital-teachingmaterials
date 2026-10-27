'use strict';

/*
 * 筋肉の収縮（生物 (4) 動物の反応と行動）
 * サルコメア：Z 膜の間 3.2 µm（ゆるんだとき）〜 2.2 µm、ミオシン 1.6 µm、アクチン 1.0 µm（めやす）。
 * 張力：刺激 1 回ごとに h(t) ＝ (t/τ)·e^{1 − t/τ}（τ 0.04 s）を足し、T ＝ 4·(1 − e^{−和/4})（重なると大きくなり、上限 4 に近づく）。単収縮の高さ 約 1。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { k: 0, f: 1 };
const lesson = { answer: 'show', lock: false };
const TAU = 0.04, DUR = 1;
const stims = () => { const out = []; for (let t = 0.05; t < 0.7; t += 1 / state.f) out.push(t); return out; };
const tension = (t) => { const s = stims().reduce((a, t0) => { const x = t - t0; return a + (x > 0 ? (x / TAU) * Math.exp(1 - x / TAU) : 0); }, 0); return 4 * (1 - Math.exp(-s / 4)) * 1.13; };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: DUR, ymin: 0, ymax: 5, pad: { l: 30, r: 10, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('sarc'), sctx = sc.getContext('2d');
function drawSarc() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = 3.2 - 1.0 * state.k, px = (W * 0.8) / 3.2, cx = W / 2, zL = cx - (L / 2) * px, zR = cx + (L / 2) * px, myo = 1.6 * px, act = 1.0 * px;
  sctx.clearRect(0, 0, W, H);
  const ys = [H * 0.3, H * 0.5, H * 0.7];
  sctx.fillStyle = '#1f2933'; sctx.fillRect(zL - 2, H * 0.15, 4, H * 0.7); sctx.fillRect(zR - 2, H * 0.15, 4, H * 0.7);
  ys.forEach((y) => { sctx.fillStyle = '#9a4ab0'; sctx.fillRect(cx - myo / 2, y - 5, myo, 10); sctx.strokeStyle = '#9a4ab0'; sctx.lineWidth = 1.5; for (let x = cx - myo / 2 + 6; x < cx + myo / 2 - 6; x += 10) { if (Math.abs(x - cx) < 8) continue; const d = x < cx ? -1 : 1; sctx.beginPath(); sctx.moveTo(x, y - 5); sctx.lineTo(x + d * 4, y - 10); sctx.moveTo(x, y + 5); sctx.lineTo(x + d * 4, y + 10); sctx.stroke(); } });
  [H * 0.2, H * 0.4, H * 0.6, H * 0.8].forEach((y) => { sctx.fillStyle = '#2f9a4a'; sctx.fillRect(zL, y - 2.5, act, 5); sctx.fillRect(zR - act, y - 2.5, act, 5); });
  // 帯の表示
  const bar = (x1, x2, y, t, col) => { sctx.strokeStyle = col; sctx.fillStyle = col; sctx.lineWidth = 1.5; sctx.beginPath(); sctx.moveTo(x1, y); sctx.lineTo(x2, y); sctx.moveTo(x1, y - 4); sctx.lineTo(x1, y + 4); sctx.moveTo(x2, y - 4); sctx.lineTo(x2, y + 4); sctx.stroke(); sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(t, (x1 + x2) / 2, y - 6); };
  const Hz = Math.max(0, L - 2 * 1.0), Iw = Math.max(0, (L - 1.6) / 2);
  bar(cx - myo / 2, cx + myo / 2, H * 0.08 + 4, `暗帯（A 帯）${hidden ? '' : ` ${fmt(1.6, 1)} µm`}`, '#9a4ab0');
  bar(zL, cx - myo / 2, H * 0.95, `明帯 ${hidden ? '' : fmt(Iw, 2)}`, '#2f9a4a'); if (Hz > 0.05) bar(cx - (Hz / 2) * px, cx + (Hz / 2) * px, H * 0.95, `H 帯 ${hidden ? '' : fmt(Hz, 2)}`, '#e2703a');
  sctx.fillStyle = '#1f2933'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(`Z 膜の間 ${fmt(L, 2)} µm`, 4, 14);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawSarc();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v, 2)}s`, yFormat: (v) => fmt(v, 0) });
  stims().forEach((t) => plane.segment(t, 0, t, 0.3, { color: COLORS.warm, width: 2 }));
  sketch.draw();
  if (!hidden) plane.func(tension, { color: COLORS.main, width: 2.5, from: 0, to: DUR });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', mx = Math.max(...Array.from({ length: 200 }, (_, i) => tension(i / 200)));
  $('kR').value = state.k; $('kV').textContent = `${Math.round(state.k * 100)}%`; $('fR').value = state.f; $('fV').textContent = `${fmt(state.f, 1)} 回/s`;
  $('calc').innerHTML = `刺激 ${stims().length} 回（${fmt(state.f, 1)} 回/s）<br>収縮のようす：<b></b><br>いちばん大きい張力（単収縮を 1）：<span></span>`;
  hideable($('calc').querySelector('b'), state.f < 4 ? '単収縮（1 回ずつもとにもどる）' : state.f < 20 ? '不完全強縮（収縮が重なってぎざぎざ）' : '完全強縮（なめらかで大きい）', hidden);
  hideable($('calc').querySelector('span'), fmt(mx, 2), hidden);
  redraw();
}
for (const [id, k] of [['kR', 'k'], ['fR', 'f']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('muscle', (v, { entered }) => {
  if (entered) { for (const k of ['k', 'f']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

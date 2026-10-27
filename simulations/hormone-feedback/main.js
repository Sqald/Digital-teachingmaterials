'use strict';

/*
 * ホルモンとフィードバック調節（生物基礎 (2) 体内環境の維持）
 * めやすのモデル（ふだんの値をすべて 1 にした）：
 *   dR/dt ＝ (c/T − R)·0.5、dS/dt ＝ (R/T − S)·0.5、dT/dt ＝ (g·S − T)·0.25 ＋ 注射
 * c：寒いと 1.8。g：甲状腺の能力（とりのぞくと 0、ヨウ素不足で 0.3）。注射は 2 日目に 1 回、すぐに T を ＋2。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { ev: 'none', t: 0, R: 1, S: 1, T: 1, hist: [[0, 1, 1, 1]], playing: false, injected: false };
const lesson = { answer: 'show', lock: false };
const TMAX = 20;
function step(dt) {
  const ev = state.ev, on = state.t >= 2, c = ev === 'cold' && on ? 1.8 : 1, g = ev === 'remove' && on ? 0 : ev === 'iodine' && on ? 0.3 : 1;
  if (ev === 'inject' && on && !state.injected) { state.T += 2; state.injected = true; }
  const T = Math.max(state.T, 0.05);
  state.R += (Math.min(4, c / T) - state.R) * 0.5 * dt; state.S += (Math.min(6, state.R / T) - state.S) * 0.5 * dt; state.T += (g * state.S - state.T) * 0.25 * dt; state.t += dt;
  state.hist.push([state.t, state.R, state.S, state.T]);
}
function reset() { Object.assign(state, { t: 0, R: 1, S: 1, T: 1, hist: [[0, 1, 1, 1]], playing: false, injected: false }); }
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: TMAX, ymin: 0, ymax: 6, pad: { l: 30, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function arrow(x1, y1, x2, y2, w, col, dash) { sctx.strokeStyle = col; sctx.fillStyle = col; sctx.lineWidth = w; if (dash) sctx.setLineDash([5, 4]); sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke(); sctx.setLineDash([]); const a = Math.atan2(y2 - y1, x2 - x1); sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x2 - 10 * Math.cos(a - 0.4), y2 - 10 * Math.sin(a - 0.4)); sctx.lineTo(x2 - 10 * Math.cos(a + 0.4), y2 - 10 * Math.sin(a + 0.4)); sctx.closePath(); sctx.fill(); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; sctx.clearRect(0, 0, W, H);
  const box = (y, n, col) => { sctx.fillStyle = col; sctx.beginPath(); sctx.roundRect(W * 0.12, y - 20, W * 0.5, 40, 10); sctx.fill(); sctx.fillStyle = '#fff'; sctx.font = `700 13px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(n, W * 0.37, y + 5); };
  const y1 = H * 0.14, y2 = H * 0.44, y3 = H * 0.76;
  box(y1, '視床下部', '#9a4ab0'); box(y2, '脳下垂体前葉', '#1f7ad1');
  const gone = state.ev === 'remove' && state.t >= 2, swell = state.ev === 'iodine' ? Math.min(1.6, 1 + (state.S - 1) * 0.25) : 1;
  if (!gone) { sctx.fillStyle = '#c86a3a'; sctx.beginPath(); sctx.ellipse(W * 0.37, y3, W * 0.22 * swell, 24 * swell, 0, 0, 7); sctx.fill(); sctx.fillStyle = '#fff'; sctx.font = `700 13px ${Plot.FONT}`; sctx.fillText('甲状腺', W * 0.37, y3 + 5); } else { sctx.strokeStyle = '#c3cad2'; sctx.setLineDash([4, 4]); sctx.strokeRect(W * 0.15, y3 - 20, W * 0.44, 40); sctx.setLineDash([]); sctx.fillStyle = '#9aa5b1'; sctx.fillText('（とりのぞいた）', W * 0.37, y3 + 5); }
  arrow(W * 0.3, y1 + 22, W * 0.3, y2 - 22, 1 + 3 * Math.min(3, state.R), '#9a4ab0'); sctx.fillStyle = '#9a4ab0'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'right'; sctx.fillText('TRH', W * 0.28, (y1 + y2) / 2);
  arrow(W * 0.3, y2 + 22, W * 0.3, y3 - 26, 1 + 3 * Math.min(3, state.S), '#1f7ad1'); sctx.fillStyle = '#1f7ad1'; sctx.fillText('TSH', W * 0.28, (y2 + y3) / 2);
  if (!hidden) { arrow(W * 0.62, y3 - 10, W * 0.62, y2 + 10, 1 + 2 * Math.min(3, state.T), COLORS.red, true); arrow(W * 0.66, y3 - 10, W * 0.66, y1 + 10, 1 + 2 * Math.min(3, state.T), COLORS.red, true); sctx.fillStyle = COLORS.red; sctx.textAlign = 'left'; sctx.fillText('チロキシンで', W * 0.69, (y1 + y2) / 2); sctx.fillText('おさえる（－）', W * 0.69, (y1 + y2) / 2 + 14); }
  arrow(W * 0.37, y3 + 26, W * 0.37, H * 0.96, 1 + 3 * Math.min(3, state.T), '#c86a3a'); sctx.fillStyle = '#c86a3a'; sctx.textAlign = 'left'; sctx.fillText('チロキシン → 全身', W * 0.4, H * 0.95);
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}日`, yFormat: (v) => fmt(v, 0) });
  plane.segment(2, 0, 2, 6, { color: 'rgba(226,112,58,0.5)', dash: [5, 4], width: 1.5 });
  sketch.draw();
  if (!hidden) { const Hh = state.hist; plane.poly(Hh.map((p) => [p[0], p[1]]), { color: '#9a4ab0', width: 2 }); plane.poly(Hh.map((p) => [p[0], p[2]]), { color: COLORS.main, width: 2 }); }
  plane.poly(state.hist.map((p) => [p[0], Math.min(4, p[3])]), { color: COLORS.red, width: 2.5 });
  plane.text('チロキシン（赤）', 0.3, 5.7, { size: 11, color: COLORS.red }); if (!hidden) plane.text('TRH（紫）・TSH（青）', 0.3, 5.3, { size: 11, color: COLORS.main });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('evSel').value = state.ev; $('evSel').disabled = lesson.lock; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  const msg = { none: 'どのホルモンもほぼ一定（フィードバックで保たれる）', inject: 'チロキシンがふえて TRH・TSH が減り、やがてチロキシンもふだんにもどる', remove: 'チロキシンが減るので、おさえがなくなり TRH・TSH がふえる', iodine: 'チロキシンがつくれず TSH がふえ続け、甲状腺がはれる', cold: 'TRH がふえて TSH・チロキシンがふえ、代謝が高まって体温を保つ' }[state.ev];
  $('calc').innerHTML = `${fmt(state.t, 1)} 日：TRH ${fmt(state.R, 2)}、TSH ${fmt(state.S, 2)}、チロキシン ${fmt(state.T, 2)}<br>（2 日目にできごとが起こる）<br>どうなる：<b></b>`;
  hideable($('calc').querySelector('b'), msg, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { for (let k = 0; k < 10 && state.t < TMAX; k++) step(dt * 0.4); if (state.t >= TMAX) state.playing = false; update(); } requestAnimationFrame(loop); }
$('evSel').addEventListener('change', (e) => { state.ev = e.target.value; reset(); update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= TMAX) reset(); state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('hormone-feedback', (v, { entered }) => {
  if (entered) { if (['none', 'inject', 'remove', 'iodine', 'cold'].includes(v.event)) state.ev = v.event; reset(); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

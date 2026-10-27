'use strict';

/*
 * 植生の遷移（生物基礎 (3) 植生と遷移）
 * 段階の年数（一次遷移、めやす）：裸地 0、地衣類・コケ 10、草原 50、低木林 100、陽樹林 150、混交林 220、陰樹林 300〜。
 * 二次遷移は草原から始まり、時間は 1/3。光合成曲線：陽樹 P ＝ 20(1 − e^{−I/30}) − 3、陰樹 P ＝ 8(1 − e^{−I/8}) − 0.6（相対値）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const ST = [['裸地', 0], ['地衣類・コケ', 10], ['草原', 50], ['低木林', 100], ['陽樹林', 150], ['混交林', 220], ['陰樹林（極相）', 300]];
const state = { kind: 'primary', y: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const eff = (y) => (state.kind === 'primary' ? y : 50 + y * 3); // 二次遷移は草原（50 年相当）から 3 倍の速さ
const stage = (y) => { const e = eff(y); let k = 0; ST.forEach(([, t], i) => { if (e >= t) k = i; }); return k; };
const light = (y) => { const e = eff(y); return 100 * Math.exp(-Math.max(0, e - 40) / 70) * 0.97 + 3; };
const soil = (y) => { const e = eff(y); return Math.min(60, 60 * (1 - Math.exp(-e / 120))) + (state.kind === 'secondary' ? 0 : 0); };
const sun = (I) => 20 * (1 - Math.exp(-I / 30)) - 3, shade = (I) => 8 * (1 - Math.exp(-I / 8)) - 0.6;
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 400, ymin: 0, ymax: 110, pad: { l: 30, r: 10, t: 10, b: 24 } });
const ps = new Plane($('ps'), { equal: false, xmin: 0, xmax: 100, ymin: -4, ymax: 18, pad: { l: 30, r: 10, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
function tree(x, base, h, col, round) { sctx.fillStyle = '#7a5a3a'; sctx.fillRect(x - 2, base - h * 0.4, 4, h * 0.4); sctx.fillStyle = col; sctx.beginPath(); if (round) sctx.ellipse(x, base - h * 0.65, h * 0.3, h * 0.35, 0, 0, 7); else { sctx.moveTo(x, base - h); sctx.lineTo(x - h * 0.25, base - h * 0.35); sctx.lineTo(x + h * 0.25, base - h * 0.35); } sctx.fill(); }
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, e = eff(state.y), base = H * 0.86; sctx.clearRect(0, 0, W, H);
  sctx.fillStyle = '#e6f0f8'; sctx.fillRect(0, 0, W, base); sctx.fillStyle = '#5b5048'; sctx.fillRect(0, base, W, H - base); sctx.fillStyle = '#8a6b4a'; sctx.fillRect(0, base, W, (soil(state.y) / 60) * (H - base));
  const rnd = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1;
  if (e >= 10) { sctx.fillStyle = '#9ab07a'; for (let k = 0; k < 40; k++) sctx.fillRect(rnd(k) * W, base - 3, 6, 3); }
  if (e >= 40) { sctx.strokeStyle = '#7ab04a'; sctx.lineWidth = 2; const n = Math.min(80, (e - 40) * 2); for (let k = 0; k < n; k++) { const x = rnd(k + 100) * W; sctx.beginPath(); sctx.moveTo(x, base); sctx.lineTo(x + 3, base - 12); sctx.stroke(); } }
  if (e >= 90) { for (let k = 0; k < Math.min(14, (e - 90) / 4); k++) tree(rnd(k + 200) * W, base, 24, '#8ab060', true); }
  const sunN = e >= 130 ? Math.max(0, Math.min(12, (e - 130) / 5) - Math.max(0, (e - 220) / 10)) : 0, shadeN = e >= 180 ? Math.min(14, (e - 180) / 8) : 0;
  for (let k = 0; k < sunN; k++) tree(rnd(k + 300) * W, base, 70 + rnd(k) * 20, '#a8c84a', false);
  for (let k = 0; k < shadeN; k++) tree(rnd(k + 400) * W, base, 60 + Math.min(40, (e - 180) / 4) + rnd(k + 1) * 10, '#2f6a3a', true);
  sctx.fillStyle = 'rgba(0,0,0,0.55)'; sctx.font = `700 14px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(hidden ? `${state.y} 年：？` : `${state.y} 年：${ST[stage(state.y)][0]}`, 10, 20);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}年`, yFormat: (v) => `${v}` });
  plane.func(light, { color: COLORS.main, width: 2.5, from: 0, to: state.y || 0.1 }); plane.func((y) => soil(y) * 1.5, { color: '#8a6b4a', width: 2.5, from: 0, to: state.y || 0.1 });
  if (!hidden) plane.func(light, { color: 'rgba(31,122,209,0.25)', width: 2, from: state.y, to: 400 });
  plane.segment(state.y, 0, state.y, 110, { color: 'rgba(226,112,58,0.6)', width: 1.5 });
  ps.begin(); ps.grid(); ps.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  if (!hidden) { ps.func(sun, { color: COLORS.red, width: 2.5 }); ps.func(shade, { color: '#2f9a4a', width: 2.5 }); }
  const L = light(state.y); ps.segment(L, -4, L, 18, { color: 'rgba(31,122,209,0.6)', width: 2, dash: [5, 4] }); ps.text('地面の光', L + 1, 16.5, { size: 11, color: COLORS.main });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = light(state.y);
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.kind); b.disabled = lesson.lock && b.dataset.k !== state.kind; });
  $('yR').value = state.y; $('yV').textContent = `${state.y} 年`; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 年数を進める';
  $('calc').innerHTML = `地面の光の強さ：${fmt(L, 0)}（はじめを 100）<br>今の段階：<b></b><br>この光の強さで育つのは：<span></span>`;
  hideable($('calc').querySelector('b'), ST[stage(state.y)][0], hidden);
  hideable($('calc').querySelector('span'), sun(L) > shade(L) ? '陽樹の方がよく育つ（光合成速度が大きい）' : sun(L) > 0 ? '陰樹の方がよく育つ（弱い光でも光合成速度が大きい）' : '陰樹だけ（陽樹は呼吸の方が多くなり育たない）', hidden);
  redraw();
}
let last = 0, yf = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { yf = Math.min(400, yf + dt * 30); state.y = Math.floor(yf); if (state.y >= 400) state.playing = false; update(); } requestAnimationFrame(loop); }
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; state.y = 0; update(); }));
$('yR').addEventListener('input', (e) => { state.y = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { if (state.y >= 400) state.y = 0; yf = state.y; state.playing = !state.playing; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('succession', (v, { entered }) => {
  if (entered) { if (v.kind === 'primary' || v.kind === 'secondary') state.kind = v.kind; const y = Number(v.year); if (v.year !== null && v.year !== '' && v.year !== undefined && Number.isFinite(y)) state.y = y; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

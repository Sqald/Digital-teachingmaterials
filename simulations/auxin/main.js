'use strict';

/*
 * 植物ホルモン（生物 (4) 植物の環境応答）
 * 曲がる大きさ（度）＝ 40 × （影の側への移動のしかた）。成長の速さは先端があるときだけ。
 * 濃度と成長の曲線：最適濃度 根 10⁻¹⁰、茎 10⁻⁵ mol/L ぐらい（めやす）。成長 ＝ 促進（ガウス形）− こすぎるとおさえる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { light: 'left', tip: 'intact', t: 0, playing: false, lc: -6 };
const lesson = { answer: 'show', lock: false };
function outcome() {
  const L = state.light, T = state.tip;
  if (T === 'cut') return { grow: 0, bend: 0, why: '先端がないのでオーキシンがつくられず、のびない' };
  if (L === 'none' || L === 'top') return { grow: 1, bend: 0, why: 'オーキシンが左右に同じように下りるので、まっすぐのびる' };
  if (T === 'cover') return { grow: 1, bend: 0, why: '光を感じる先端がおおわれているので、オーキシンがかたよらない（まっすぐのびる）' };
  if (T === 'micaShade') return { grow: 0.8, bend: 0.1, why: '影の側への移動・下降が雲母片でさえぎられ、ほとんど曲がらない' };
  return { grow: 1, bend: 1, why: 'オーキシンが影の側に多く移動し、影の側がよくのびて光の方へ曲がる' };
}
const growth = (lc, opt) => { const x = lc - opt; return Math.exp(-(x * x) / 4.5) * (x > 0 ? 1 : 1) - (x > 2 ? 0.45 * (x - 2) : 0); };
const plane = new Plane($('plane'), { equal: false, xmin: -12, xmax: -2, ymin: -1, ymax: 1.2, pad: { l: 30, r: 10, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, O = outcome(), t = state.t; sctx.clearRect(0, 0, W, H);
  if (state.light === 'left') { for (let k = 0; k < 5; k++) { sctx.strokeStyle = 'rgba(232,184,48,0.8)'; sctx.lineWidth = 3; sctx.beginPath(); sctx.moveTo(6, H * (0.25 + k * 0.08)); sctx.lineTo(W * 0.25, H * (0.25 + k * 0.08)); sctx.stroke(); } }
  if (state.light === 'top') { for (let k = 0; k < 5; k++) { sctx.strokeStyle = 'rgba(232,184,48,0.8)'; sctx.lineWidth = 3; sctx.beginPath(); sctx.moveTo(W * (0.35 + k * 0.07), 6); sctx.lineTo(W * (0.35 + k * 0.07), H * 0.15); sctx.stroke(); } }
  if (state.light === 'none') { sctx.fillStyle = 'rgba(30,35,45,0.15)'; sctx.fillRect(0, 0, W, H); }
  sctx.fillStyle = '#8a6b4a'; sctx.fillRect(W * 0.2, H * 0.88, W * 0.6, H * 0.12);
  const len0 = H * 0.32, len = len0 + H * 0.3 * O.grow * t, bendA = (O.bend * 40 * t * Math.PI) / 180, w = 18, x0 = W * 0.5, y0 = H * 0.88;
  const N = 30; const pts = []; for (let i = 0; i <= N; i++) { const s = i / N, a = bendA * s * s; pts.push([x0 - Math.sin(a) * len * s * 0.9 - 0, y0 - Math.cos(a * 0.6) * len * s]); }
  sctx.strokeStyle = '#6ab04a'; sctx.lineWidth = w; sctx.lineCap = 'round'; sctx.beginPath(); pts.forEach(([x, y], i) => (i ? sctx.lineTo(x, y) : sctx.moveTo(x, y))); sctx.stroke();
  const [tx, ty] = pts[N];
  if (state.tip === 'cover') { sctx.fillStyle = '#3a3f46'; sctx.beginPath(); sctx.arc(tx, ty, 12, Math.PI, 0); sctx.fill(); sctx.fillRect(tx - 12, ty, 24, 10); }
  if (state.tip === 'cut') { sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2; sctx.setLineDash([4, 3]); sctx.beginPath(); sctx.moveTo(tx - 16, ty - 8); sctx.lineTo(tx + 16, ty - 8); sctx.stroke(); sctx.setLineDash([]); }
  if (state.tip === 'micaLight' || state.tip === 'micaShade') { const side = state.tip === 'micaLight' ? -1 : 1, my = ty + len * 0.12; sctx.fillStyle = '#c9ccd1'; sctx.fillRect(tx + side * 2 - (side < 0 ? 12 : 0), my - 2, 12, 4); sctx.fillStyle = '#5b6672'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('雲母片', tx + side * 26, my + 4); }
  if (!hidden && state.tip !== 'cut' && (state.light !== 'none')) { const shadeMore = O.bend > 0.5; sctx.fillStyle = 'rgba(208,64,43,0.85)'; for (let k = 0; k < 8; k++) { const s = 0.15 + (k % 4) * 0.2, i = Math.min(N, Math.round(s * N)), [px, py] = pts[i], right = shadeMore ? k % 4 !== 3 : k % 2 === 0; sctx.beginPath(); sctx.arc(px + (right ? 5 : -5), py, 2.6, 0, 7); sctx.fill(); } sctx.fillStyle = '#5b6672'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText('赤：オーキシン', 8, H - 6); }
  if (hidden && t < 0.01) { sctx.fillStyle = COLORS.red; sctx.font = `700 14px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('どう育つ？', W / 2, H * 0.12); }
}
function draw() {
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: -12, oy: 0, xFormat: (v) => `10^${v}`, yFormat: (v) => (v > 0 ? '促進' : v < 0 ? '抑制' : '0') });
  plane.func((x) => growth(x, -10), { color: '#a0501e', width: 2.5 }); plane.func((x) => growth(x, -5), { color: '#2f9a4a', width: 2.5 });
  plane.text('根', -10, 1.08, { size: 12, bold: true, color: '#a0501e', align: 'center' }); plane.text('茎', -5, 1.08, { size: 12, bold: true, color: '#2f9a4a', align: 'center' });
  plane.segment(state.lc, -1, state.lc, 1.2, { color: 'rgba(226,112,58,0.7)', width: 2 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', O = outcome(), gr = growth(state.lc, -10), gs = growth(state.lc, -5);
  document.querySelectorAll('#lightSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.l === state.light); b.disabled = lesson.lock && b.dataset.l !== state.light; });
  $('tipSel').value = state.tip; $('tipSel').disabled = lesson.lock; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 育てる';
  $('cR').value = state.lc; $('cV').textContent = `10^${fmt(state.lc, 1)}`;
  $('calc').innerHTML = `結果：<b></b><br>わけ：<span></span><br>濃度 10^${fmt(state.lc, 1)} mol/L で：根 ${gr > 0.05 ? '成長を促す' : gr < -0.05 ? '成長をおさえる' : 'ほとんど影響なし'}、茎 ${gs > 0.05 ? '成長を促す' : gs < -0.05 ? '成長をおさえる' : 'ほとんど影響なし'}`;
  hideable($('calc').querySelector('b'), O.grow === 0 ? 'のびない' : O.bend > 0.5 ? '光の方へ曲がる' : O.bend > 0 ? 'ほとんど曲がらない' : 'まっすぐのびる', hidden && state.t < 0.99);
  hideable($('calc').querySelector('span'), O.why, hidden && state.t < 0.99);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.25); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
document.querySelectorAll('#lightSeg button').forEach((b) => b.addEventListener('click', () => { state.light = b.dataset.l; state.t = 0; update(); }));
$('tipSel').addEventListener('change', (e) => { state.tip = e.target.value; state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
$('cR').addEventListener('input', (e) => { state.lc = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('auxin', (v, { entered }) => {
  if (entered) { if (['left', 'top', 'none'].includes(v.light)) state.light = v.light; if (['intact', 'cut', 'cover', 'micaLight', 'micaShade'].includes(v.tip)) state.tip = v.tip; state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

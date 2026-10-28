'use strict';

/*
 * 津波の速さ（地学基礎 (2) 自然災害）
 * v ＝ √(gh)。図：沖（深さ 4000 m）から海岸までの海底の断面を、浅くなる形でかく。波の高さはグリーンの法則（深さの −1/4 乗）でふえる（めやす）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { h: 4000, d: 17000, x: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const v = (h) => Math.sqrt(g * h);
const depthAt = (x) => 4000 * Math.pow(1 - x, 1.6) + 5; // x：0 沖 〜 1 海岸
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, sea = H * 0.3, Y = (d) => sea + (d / 4100) * (H * 0.62); ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 0, W, sea);
  ctx.fillStyle = 'rgba(60,130,210,0.4)'; ctx.beginPath(); ctx.moveTo(0, sea); for (let i = 0; i <= 200; i++) { const x = i / 200; ctx.lineTo(x * W * 0.9, Y(depthAt(x))); } ctx.lineTo(W * 0.9, sea); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6b4a'; ctx.beginPath(); ctx.moveTo(0, H); for (let i = 0; i <= 200; i++) { const x = i / 200; ctx.lineTo(x * W * 0.9, Y(depthAt(x))); } ctx.lineTo(W, sea - 10); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // 波
  if (state.x > 0) { const amp = (d) => 8 * Math.pow(4000 / d, 0.25), lam = (d) => 0.12 * Math.sqrt(d / 4000) + 0.02, x0 = Math.min(0.9, state.x), d0 = depthAt(x0); ctx.strokeStyle = '#1f5fb0'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 300; i++) { const x = i / 300 * 0.9, dd = depthAt(x), L = lam(d0), u = (x - x0) / L, y = Math.abs(u) < 1 ? -amp(d0) * Math.cos((u * Math.PI) / 2) : 0; i ? ctx.lineTo(x * W, sea + y) : ctx.moveTo(x * W, sea + y); void dd; } ctx.stroke(); }
  else { ctx.strokeStyle = '#1f5fb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, sea); ctx.lineTo(W * 0.9, sea); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left';
  [[0.02, '沖'], [0.5, ''], [0.85, '海岸']].forEach(([x, t]) => { if (t) ctx.fillText(`${t}（深さ ${fmt(depthAt(x), 0)} m、${fmt(v(depthAt(x)) * 3.6, 0)} km/h）`, x * W * 0.9 - (x > 0.5 ? 150 : 0), sea - 30); });
  if (state.x > 0) { const d0 = depthAt(Math.min(0.9, state.x)); ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`今の深さ ${fmt(d0, 0)} m → 速さ ${fmt(v(d0) * 3.6, 0)} km/h`, 10, 18); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', vv = v(state.h), t = (state.d * 1000) / vv;
  $('hR').value = state.h; $('hV').textContent = `${state.h} m`; $('dR').value = state.d; $('dV').textContent = `${state.d} km`;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 津波を起こす';
  $('calc').innerHTML = `速さ v ＝ √(9.8 × ${state.h})：<b></b><br>${state.d} km を伝わる時間：<span></span><br>（ジェット機 約 900 km/h、新幹線 約 300 km/h）`;
  hideable($('calc').querySelector('b'), `${fmt(vv, 1)} m/s ＝ ${fmt(vv * 3.6, 0)} km/h`, hidden);
  hideable($('calc').querySelector('span'), t < 3600 ? `${fmt(t / 60, 1)} 分` : `${fmt(t / 3600, 1)} 時間`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const d = depthAt(Math.min(0.9, state.x)); state.x += dt * 0.05 * Math.sqrt(d / 4000) * 2.5 + dt * 0.003; if (state.x >= 0.9) { state.x = 0.9; state.playing = false; update(); } draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (state.x >= 0.9 || state.x === 0) state.x = 0.01; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.x = 0; state.playing = false; update(); });
for (const [id, k] of [['hR', 'h'], ['dR', 'd']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('tsunami', (v2, { entered }) => {
  if (entered) { for (const k of ['h', 'd']) { const x = Number(v2[k]); if (v2[k] !== null && v2[k] !== '' && v2[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.x = 0; state.playing = false; }
  lesson.lock = !!v2.lock;
  lesson.answer = v2.answer;
  update();
});

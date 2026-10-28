'use strict';

/*
 * 転向力（地学基礎 (3) 大気の運動）
 * 円盤の回る速さ ω ＝ ω₀ × sin(緯度)（北半球は上から見て反時計回り、南半球は時計回り）。ボールは宇宙から見ると等速直線運動。
 * 円盤の上から見た位置 ＝ 宇宙から見た位置を −ωt 回転させたもの。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const W0 = 1.2, SPEED = 0.42;
const state = { view: 'rot', lat: 35, dir: 90, t: 0, playing: false, trails: [] };
const lesson = { answer: 'show', lock: false };
const omega = () => W0 * Math.sin((state.lat * Math.PI) / 180);
function posAt(t, dir) { const a = (dir * Math.PI) / 180, x0 = -0.0, y0 = 0; const xi = x0 + Math.cos(a) * SPEED * t, yi = y0 + Math.sin(a) * SPEED * t; if (state.view === 'in') return [xi, yi]; const th = -omega() * t, c = Math.cos(th), s = Math.sin(th); return [xi * c - yi * s, xi * s + yi * c]; }
const cv = $('plane'), ctx = cv.getContext('2d');
let cur = [];
function draw() {
  const hidden = lesson.answer !== 'show' && state.t < 2.2 && !state.playing && !state.trails.length;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, R = Math.min(W, H) * 0.46, cx = W / 2, cy = H / 2, P = ([x, y]) => [cx + x * R, cy - y * R]; ctx.clearRect(0, 0, W, H);
  const rotAng = state.view === 'in' ? omega() * state.t : 0;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-rotAng); ctx.fillStyle = '#eef5ea'; ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(31,41,51,0.15)'; ctx.lineWidth = 1; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos((k * Math.PI) / 4) * R, Math.sin((k * Math.PI) / 4) * R); ctx.stroke(); } [0.33, 0.66].forEach((f) => { ctx.beginPath(); ctx.arc(0, 0, R * f, 0, 7); ctx.stroke(); });
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('北', 0, -R + 16); ctx.fillText('東', R - 14, 4); ctx.fillText('南', 0, R - 8); ctx.fillText('西', -R + 14, 4);
  ctx.restore();
  // 回る向き
  const om = omega(); if (Math.abs(om) > 0.01) { ctx.strokeStyle = '#9a4ab0'; ctx.lineWidth = 2; ctx.beginPath(); const a0 = -0.6, a1 = -1.2; ctx.arc(cx, cy, R + 10, om > 0 ? a0 : a1, om > 0 ? a1 : a0, om > 0); ctx.stroke(); ctx.fillStyle = '#9a4ab0'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(om > 0 ? '反時計回り' : '時計回り', cx + R * 0.7, cy - R * 0.95); }
  state.trails.forEach((tr) => { ctx.strokeStyle = 'rgba(31,122,209,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); tr.forEach((p, i) => { const [X, Y] = P(p); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
  if (!hidden && cur.length) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 3; ctx.beginPath(); cur.forEach((p, i) => { const [X, Y] = P(p); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); const [X, Y] = P(cur[cur.length - 1]); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.fill(); }
  // 投げる向き
  const a = (state.dir * Math.PI) / 180; ctx.strokeStyle = 'rgba(226,112,58,0.8)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 0.9, cy - Math.sin(a) * R * 0.9); ctx.stroke(); ctx.setLineDash([]);
  if (hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('点線の向きに投げると、どう曲がって見える？', cx, 18); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', om = omega();
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
  $('latR').value = state.lat; $('latV').textContent = state.lat >= 0 ? `北緯 ${fmt(state.lat, 1)}°` : `南緯 ${fmt(-state.lat, 1)}°`; $('dirR').value = state.dir; $('dirV').textContent = `${state.dir}°`; $('latR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ ボールを転がす';
  $('calc').innerHTML = `転向力の大きさ（北極を 1）：${fmt(Math.abs(Math.sin((state.lat * Math.PI) / 180)), 2)}<br>地球の上から見ると：<b></b>`;
  hideable($('calc').querySelector('b'), Math.abs(om) < 0.01 ? '曲がらない（赤道）' : om > 0 ? '進む向きの右へ曲がる（北半球）' : '進む向きの左へ曲がる（南半球）', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt; cur = []; for (let t = 0; t <= state.t; t += 0.02) cur.push(posAt(t, state.dir)); if (state.t >= 1 / SPEED) { state.playing = false; state.trails.push(cur.slice()); if (state.trails.length > 6) state.trails.shift(); update(); } draw(); } requestAnimationFrame(loop); }
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.v; state.trails = []; cur = []; for (let t = 0; t <= state.t; t += 0.02) cur.push(posAt(t, state.dir)); update(); }));
for (const [id, k] of [['latR', 'lat'], ['dirR', 'dir']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); cur = []; state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { state.t = 0; cur = []; state.playing = true; update(); });
$('clearBtn').addEventListener('click', () => { state.trails = []; cur = []; state.t = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('coriolis', (v, { entered }) => {
  if (entered) { if (v.view === 'rot' || v.view === 'in') state.view = v.view; const x = Number(v.lat); if (v.lat !== null && v.lat !== '' && v.lat !== undefined && Number.isFinite(x)) state.lat = x; state.trails = []; cur = []; state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

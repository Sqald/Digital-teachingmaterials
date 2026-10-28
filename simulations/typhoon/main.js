'use strict';

/*
 * 台風の構造と風（地学基礎 (3) 気象災害）
 * 気圧：p(r) ＝ pc ＋ (1010 − pc)·e^{−rm/r}（ホランドの式の形、rm ＝ 40 km）。うずの最大風速 ≒ 3.4 × (1010 − pc)^0.644 m/s（めやす）。
 * うずの風速：rm より内側は r に比例、外側は (rm/r)^0.6 で減る。反時計回りに 20° 内向き。地表の風 ＝ うずの風 ＋ 進む速さ（北向き）× 0.6。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RM = 40;
const state = { pc: 950, vt: 8, pick: [80, 0] };
const lesson = { answer: 'show', lock: false };
const vmax = () => 3.4 * Math.pow(Math.max(0, 1010 - state.pc), 0.644);
const vort = (r) => (r < RM ? vmax() * (r / RM) : vmax() * Math.pow(RM / r, 0.6));
const pr = (r) => state.pc + (1010 - state.pc) * Math.exp(-RM / Math.max(r, 1));
function windAt(x, y) { const r = Math.hypot(x, y) || 1e-6, s = vort(r), a = Math.atan2(y, x) + Math.PI / 2 + (20 * Math.PI) / 180; return [s * Math.cos(a), s * Math.sin(a) + state.vt * 0.6]; }
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 400, ymin: 0, ymax: 80, pad: { l: 34, r: 34, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
let anim = 0, geo = null;
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, K = (Math.min(W, H) * 0.48) / 300; geo = { cx, cy, K }; sctx.fillStyle = '#2a4a6a'; sctx.fillRect(0, 0, W, H);
  // 雲のうず
  for (let k = 0; k < 6; k++) { sctx.strokeStyle = `rgba(255,255,255,${0.5 - k * 0.06})`; sctx.lineWidth = 14 - k; sctx.beginPath(); for (let t = 0; t < 7; t += 0.05) { const rr = (RM + t * 30 + k * 6) * K, a = -t + anim * 0.6 + k; const x = cx + rr * Math.cos(a), y = cy - rr * Math.sin(a); t ? sctx.lineTo(x, y) : sctx.moveTo(x, y); } sctx.stroke(); }
  sctx.fillStyle = '#2a4a6a'; sctx.beginPath(); sctx.arc(cx, cy, 12 * K, 0, 7); sctx.fill(); sctx.fillStyle = '#fff'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('目', cx, cy + 3);
  // 風の矢印
  for (let gx = -270; gx <= 270; gx += 60) for (let gy = -270; gy <= 270; gy += 60) { if (Math.hypot(gx, gy) < 25 || Math.hypot(gx, gy) > 290) continue; const [u, v] = windAt(gx, gy), s = Math.hypot(u, v), L = Math.min(26, 4 + s * 0.45), x = cx + gx * K, y = cy - gy * K, ex = x + (u / s) * L, ey = y - (v / s) * L; const col = hidden ? '#fff' : `hsl(${Math.max(0, 200 - s * 3.5)},90%,60%)`; sctx.strokeStyle = col; sctx.fillStyle = col; sctx.lineWidth = 2; sctx.beginPath(); sctx.moveTo(x, y); sctx.lineTo(ex, ey); sctx.stroke(); const a = Math.atan2(ey - y, ex - x); sctx.beginPath(); sctx.moveTo(ex, ey); sctx.lineTo(ex - 6 * Math.cos(a - 0.5), ey - 6 * Math.sin(a - 0.5)); sctx.lineTo(ex - 6 * Math.cos(a + 0.5), ey - 6 * Math.sin(a + 0.5)); sctx.closePath(); sctx.fill(); }
  sctx.strokeStyle = '#ffd040'; sctx.lineWidth = 3; sctx.beginPath(); sctx.moveTo(cx, cy - 20); sctx.lineTo(cx, cy - 70); sctx.lineTo(cx - 6, cy - 62); sctx.moveTo(cx, cy - 70); sctx.lineTo(cx + 6, cy - 62); sctx.stroke(); sctx.fillStyle = '#ffd040'; sctx.font = `700 11px ${Plot.FONT}`; sctx.fillText('進む向き', cx, cy - 76);
  if (!hidden) { sctx.fillStyle = 'rgba(255,255,255,0.85)'; sctx.font = `700 12px ${Plot.FONT}`; sctx.fillText('右側（危険半円）', cx + 150 * K, cy + 160 * K); sctx.fillText('左側', cx - 150 * K, cy + 160 * K); }
  const [px, py] = state.pick; sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2.5; sctx.beginPath(); sctx.arc(cx + px * K, cy - py * K, 7, 0, 7); sctx.stroke();
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}km`, yFormat: (v) => `${v}` });
  plane.text('m/s', 2, 76, { size: 10, color: COLORS.red });
  const c = plane.ctx; c.save(); c.fillStyle = COLORS.main; c.font = `10px ${Plot.FONT}`; c.textAlign = 'left'; [880, 920, 960, 1000].forEach((p) => { const y = ((p - 870) / 145) * 80; c.fillText(`${p}`, plane.X(400) + 3, plane.Y(y) + 3); }); c.restore();
  plane.func((r) => ((pr(r) - 870) / 145) * 80, { color: COLORS.main, width: 2.5, from: 1, to: 400 });
  if (!hidden) plane.func((r) => vort(r), { color: COLORS.red, width: 2.5, from: 0, to: 400 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', [px, py] = state.pick, [u, v] = windAt(px, py), [ul, vl] = windAt(-80, 0), [ur, vr] = windAt(80, 0);
  $('pR').value = state.pc; $('pV').textContent = `${state.pc} hPa`; $('vR').value = state.vt; $('vV').textContent = `${fmt(state.vt, 1)} m/s`;
  $('calc').innerHTML = `最大風速（うず）：<b></b><br>えらんだ場所（中心から ${fmt(Math.hypot(px, py), 0)} km）：<span></span><br>中心から 80 km の右側と左側：<i></i>`;
  hideable($('calc').querySelector('b'), `約 ${fmt(vmax(), 0)} m/s（中心から約 ${RM} km）`, hidden);
  hideable($('calc').querySelector('span'), `風速 ${fmt(Math.hypot(u, v), 1)} m/s、気圧 ${fmt(pr(Math.hypot(px, py)), 0)} hPa`, hidden);
  hideable($('calc').querySelector('i'), `右 ${fmt(Math.hypot(ur, vr), 1)} m/s、左 ${fmt(Math.hypot(ul, vl), 1)} m/s`, hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; drawScene(); requestAnimationFrame(loop); }
for (const [id, k] of [['pR', 'pc'], ['vR', 'vt']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
sc.addEventListener('click', (e) => { if (!geo) return; const r = sc.getBoundingClientRect(); state.pick = [(e.clientX - r.left - geo.cx) / geo.K, -(e.clientY - r.top - geo.cy) / geo.K]; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('typhoon', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['pc', 'pressure'], ['vt', 'speed']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

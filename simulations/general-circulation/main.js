'use strict';

/*
 * 大気の大循環（地学基礎 (3) 大気の大循環）
 * 吸収する太陽放射（年平均のめやす）∝ 0.25 ＋ 0.75 cos²(緯度) × (1 − アルベド)、出す地球放射は緯度による差が小さい（めやす）。
 * 地表の風：0〜30° 貿易風（北半球は北東の風）、30〜60° 偏西風（南西の風）、60〜90° 極偏東風。自転なしのときは北と南の 1 つの循環。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { rot: true, cell: true, lat: 35 };
const lesson = { answer: 'show', lock: false };
const absorb = (lat) => 340 * (0.2 + 0.85 * Math.cos((lat * Math.PI) / 180) ** 2) * (1 - (Math.abs(lat) > 65 ? 0.6 : 0.3)) / 0.8;
const emit = (lat) => 240 - 60 * Math.sin((lat * Math.PI) / 180) ** 2;
function wind(lat) {
  const a = Math.abs(lat), n = lat >= 0;
  if (!state.rot) return a < 1 ? ['（風が集まる）', 0, 0] : [n ? '北からの風（極から赤道へ）' : '南からの風（極から赤道へ）', 0, n ? -1 : 1];
  if (a < 30) return [n ? '北東の貿易風' : '南東の貿易風', -0.85, n ? -0.5 : 0.5];
  if (a < 60) return [n ? '南西の偏西風' : '北西の偏西風', 0.85, n ? 0.4 : -0.4];
  return [n ? '北東の極偏東風' : '南東の極偏東風', -0.8, n ? -0.4 : 0.4];
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 350, ymin: -90, ymax: 90, pad: { l: 36, r: 10, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
let anim = 0;
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, R = Math.min(W, H) * 0.4, cx = W * 0.47, cy = H / 2, Y = (lat) => cy - R * Math.sin((lat * Math.PI) / 180), Xw = (lat) => R * Math.cos((lat * Math.PI) / 180);
  sctx.clearRect(0, 0, W, H); sctx.fillStyle = '#0f1a2e'; sctx.fillRect(0, 0, W, H);
  const g = sctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R); g.addColorStop(0, '#4a8ad0'); g.addColorStop(1, '#1f4a80'); sctx.fillStyle = g; sctx.beginPath(); sctx.arc(cx, cy, R, 0, 7); sctx.fill();
  sctx.strokeStyle = 'rgba(255,255,255,0.3)'; sctx.lineWidth = 1; [-60, -30, 0, 30, 60].forEach((l) => { sctx.beginPath(); sctx.ellipse(cx, Y(l), Xw(l), Xw(l) * 0.12, 0, 0, 7); sctx.stroke(); sctx.fillStyle = 'rgba(255,255,255,0.7)'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(`${l}°`, cx + Xw(l) + 4, Y(l) + 3); });
  if (!hidden) { for (let lat = -82.5; lat <= 82.5; lat += 15) { const [, ux, uy] = wind(lat); if (!ux && !uy) continue; for (const f of [-0.5, 0, 0.5]) { const x = cx + f * Xw(lat), y = Y(lat), L = 16, ph = (anim * 0.8 + f) % 1; sctx.strokeStyle = '#fff'; sctx.fillStyle = '#fff'; sctx.lineWidth = 2; const ex = x + ux * L, ey = y - uy * L; sctx.beginPath(); sctx.moveTo(x - ux * L * 0.2, y + uy * L * 0.2); sctx.lineTo(ex, ey); sctx.stroke(); const an = Math.atan2(ey - y, ex - x); sctx.beginPath(); sctx.moveTo(ex, ey); sctx.lineTo(ex - 6 * Math.cos(an - 0.5), ey - 6 * Math.sin(an - 0.5)); sctx.lineTo(ex - 6 * Math.cos(an + 0.5), ey - 6 * Math.sin(an + 0.5)); sctx.closePath(); sctx.fill(); void ph; } } }
  // 縦の循環
  if (state.cell && !hidden) { const cells = state.rot ? [[0, 30, 1], [30, 60, -1], [60, 90, 1]] : [[0, 90, 1]]; cells.forEach(([a, b, d]) => { for (const sg of [1, -1]) { const x0 = cx + R + 22, y1 = Y(sg * a), y2 = Y(sg * b), w = 22; sctx.strokeStyle = d > 0 ? 'rgba(232,120,60,0.9)' : 'rgba(120,200,255,0.9)'; sctx.lineWidth = 2; sctx.beginPath(); sctx.ellipse(x0 + w / 2, (y1 + y2) / 2, w / 2, Math.abs(y2 - y1) / 2 - 2, 0, 0, 7); sctx.stroke(); } }); sctx.fillStyle = '#fff'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(state.rot ? 'ハドレー・フェレル・極' : '1 つの大きな循環', cx + R + 10, 14); }
  // 偏西風（上空）
  if (state.rot && !hidden) { for (const sg of [1, -1]) { sctx.strokeStyle = 'rgba(255,220,120,0.8)'; sctx.lineWidth = 3; sctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, lat = sg * (45 + 6 * Math.sin(t * 12 + anim)), x = cx - Xw(lat) + t * 2 * Xw(lat); i ? sctx.lineTo(x, Y(lat)) : sctx.moveTo(x, Y(lat)); } sctx.stroke(); } sctx.fillStyle = 'rgba(255,220,120,0.9)'; sctx.font = `10px ${Plot.FONT}`; sctx.fillText('上空の偏西風（ジェット気流）', 8, Y(52) - 6); }
  sctx.fillStyle = COLORS.warm; sctx.beginPath(); sctx.arc(cx, Y(state.lat), 6, 0, 7); sctx.fill();
  if (hidden) { sctx.fillStyle = '#ffb4a0'; sctx.font = `700 14px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('地表の風はどちら向き？', cx, 18); }
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: -90, xFormat: (v) => `${v}`, yFormat: (v) => `${v}°` });
  plane.text('W/m²', 345, -84, { size: 10, color: '#5b6672', align: 'right' });
  const pts = (f) => Array.from({ length: 181 }, (_, i) => [f(i - 90), i - 90]);
  if (!hidden) { const poly = [...pts(absorb), ...pts(emit).reverse()]; plane.poly(pts(absorb), { color: COLORS.red, width: 2.5 }); plane.poly(pts(emit), { color: COLORS.main, width: 2.5 }); void poly; plane.text('あまる', 300, 0, { size: 12, bold: true, color: COLORS.red, align: 'right' }); plane.text('足りない', 300, 75, { size: 12, bold: true, color: COLORS.main, align: 'right' }); }
  plane.segment(0, state.lat, 350, state.lat, { color: 'rgba(226,112,58,0.6)', width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', [n] = wind(state.lat), d = absorb(state.lat) - emit(state.lat);
  $('rotChk').checked = state.rot; $('cellChk').checked = state.cell; $('rotChk').disabled = lesson.lock;
  $('latR').value = state.lat; $('latV').textContent = state.lat >= 0 ? `北 ${fmt(state.lat, 1)}°` : `南 ${fmt(-state.lat, 1)}°`;
  $('calc').innerHTML = `地表の風：<b></b><br>エネルギー：<span></span>`;
  hideable($('calc').querySelector('b'), n, hidden);
  hideable($('calc').querySelector('span'), `${d > 0 ? 'あまる' : '足りない'}（吸収 ${fmt(absorb(state.lat), 0)}、放出 ${fmt(emit(state.lat), 0)} W/m²）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; drawScene(); requestAnimationFrame(loop); }
$('rotChk').addEventListener('change', (e) => { state.rot = e.target.checked; update(); });
$('cellChk').addEventListener('change', (e) => { state.cell = e.target.checked; update(); });
$('latR').addEventListener('input', (e) => { state.lat = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('general-circulation', (v, { entered }) => {
  if (entered) { if (v.rotation !== undefined) state.rot = !!v.rotation; const x = Number(v.lat); if (v.lat !== null && v.lat !== '' && v.lat !== undefined && Number.isFinite(x)) state.lat = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

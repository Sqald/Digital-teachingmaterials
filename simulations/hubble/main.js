'use strict';

/*
 * ハッブルの法則と宇宙の膨張（地学 (4) 宇宙の構造）
 * 観測のめやす：本当の H₀ ＝ 70 km/s/Mpc に、距離・速さのばらつき（±10%、銀河の固有の動き ±300 km/s）を加えた点。
 * 宇宙の年齢のめやす ＝ 1/H₀ ＝ 9780 ÷ H₀ 億年（H₀ を km/s/Mpc で）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rnd = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
const DATA = Array.from({ length: 24 }, (_, i) => { const d = 10 + rnd(i + 1) * 390; return [d * (1 + (rnd(i + 50) - 0.5) * 0.2), 70 * d + (rnd(i + 99) - 0.5) * 600]; });
const GAL = Array.from({ length: 40 }, (_, i) => [rnd(i + 200) * 2 - 1, rnd(i + 300) * 2 - 1]).filter(([x, y]) => Math.hypot(x, y) < 0.95);
const state = { H: 50, s: 1, playing: false, ref: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 450, ymin: 0, ymax: 32000, pad: { l: 50, r: 10, t: 10, b: 24 } });
const sc = $('scene'), sctx = sc.getContext('2d');
let geo = null;
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, R = Math.min(W, H) * 0.3 * state.s, cx = W / 2, cy = H / 2; geo = { cx, cy, R }; sctx.fillStyle = '#0a1020'; sctx.fillRect(0, 0, W, H);
  const g = sctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 1.05); g.addColorStop(0, 'rgba(90,110,170,0.5)'); g.addColorStop(1, 'rgba(40,50,90,0.3)'); sctx.fillStyle = g; sctx.beginPath(); sctx.arc(cx, cy, R * 1.05, 0, 7); sctx.fill();
  const [rx, ry] = GAL[state.ref];
  GAL.forEach(([x, y], i) => { const X = cx + x * R, Y = cy + y * R; if (i !== state.ref && state.s > 1.01) { const ox = cx + (x - rx) * 0 + rx * R, oy = cy + ry * R; const vx = (x - rx) * (state.s - 1) * 30, vy = (y - ry) * (state.s - 1) * 30; sctx.strokeStyle = 'rgba(255,140,120,0.8)'; sctx.lineWidth = 1.5; sctx.beginPath(); sctx.moveTo(X, Y); sctx.lineTo(X + vx, Y + vy); sctx.stroke(); void ox; void oy; } sctx.fillStyle = i === state.ref ? '#ffd040' : '#dde'; sctx.beginPath(); sctx.ellipse(X, Y, i === state.ref ? 6 : 4, i === state.ref ? 3.5 : 2.5, 0.5, 0, 7); sctx.fill(); });
  sctx.fillStyle = '#ccc'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'left'; sctx.fillText(`大きさ ×${fmt(state.s, 2)}　黄：自分のいる銀河　赤い線：遠ざかる向きと速さ`, 6, H - 8);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v}` });
  plane.text('Mpc', 445, 900, { size: 10, color: '#5b6672', align: 'right' }); plane.text('km/s', 4, 31000, { size: 10, color: '#5b6672' });
  DATA.forEach(([d, v]) => plane.point(d, v, { r: 4, color: COLORS.main }));
  plane.func((d) => state.H * d, { color: COLORS.red, width: 2.5 });
  if (!hidden) plane.func((d) => 70 * d, { color: 'rgba(47,154,74,0.6)', width: 1.5, dash: [5, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', sse = DATA.reduce((a, [d, v]) => a + (v - state.H * d) ** 2, 0), best = DATA.reduce((a, [d, v]) => a + d * v, 0) / DATA.reduce((a, [d]) => a + d * d, 0);
  $('hR').value = state.H; $('hV').textContent = `${fmt(state.H, 1)} km/s/Mpc`; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ ふくらませる';
  $('calc').innerHTML = `あなたの直線：v ＝ ${fmt(state.H, 1)} × d<br>点とのずれ（小さいほどよい）：${fmt(Math.sqrt(sse / DATA.length), 0)} km/s<br>この H₀ で宇宙の年齢（1 ÷ H₀）：約 ${fmt(9780 / state.H, 0)} 億年<br>いちばん合う H₀・年齢：<b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(best, 1)} km/s/Mpc → 約 ${fmt(9780 / best, 0)} 億年`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.s = Math.min(1.8, state.s + dt * 0.25); if (state.s >= 1.8) state.playing = false; update(); } requestAnimationFrame(loop); }
$('hR').addEventListener('input', (e) => { state.H = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { if (state.s >= 1.8) state.s = 1; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.s = 1; state.playing = false; update(); });
sc.addEventListener('click', (e) => { if (!geo) return; const r = sc.getBoundingClientRect(), x = (e.clientX - r.left - geo.cx) / geo.R, y = (e.clientY - r.top - geo.cy) / geo.R; let best = 0, bd = Infinity; GAL.forEach(([gx, gy], i) => { const d = Math.hypot(gx - x, gy - y); if (d < bd) { bd = d; best = i; } }); state.ref = best; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('hubble', (v, { entered }) => {
  if (entered) { const h = Number(v.H); if (v.H !== null && v.H !== '' && v.H !== undefined && Number.isFinite(h)) state.H = h; state.s = 1; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 太陽の1日の動き（中3 理2-(6) 天体の動きと地球の自転・公転）
 * 緯度 φ、太陽の赤緯 δ、時角 H（12 時から 1 時間に 15°）のとき、高度 h と方位は
 *   sin h ＝ sin φ sin δ ＋ cos φ cos δ cos H
 * 地平座標（東 x・北 y・天頂 z）で、太陽の向き ＝ (−cos δ sin H, cos φ sin δ − sin φ cos δ cos H, sin h)。
 * 南中高度 ＝ 90° − φ ＋ δ、日の出・日の入りの時角 cos H₀ ＝ −tan φ tan δ、昼の長さ ＝ 2H₀ ÷ 15°（時間）。
 * 図は透明半球を斜めから見た正射影（ドラッグで回せる）。地平線の下の道すじは点線。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const state = { lat: 35, dec: 0, h: 9, playing: false, all: false, dots: true, az: -35, el: 14, revealed: false };
const lesson = { answer: 'show', lock: false };

function sunVec(H, dec = state.dec) {
  const p = rad(state.lat), d = rad(dec), h = rad(H);
  return { x: -Math.cos(d) * Math.sin(h), y: Math.cos(p) * Math.sin(d) - Math.sin(p) * Math.cos(d) * Math.cos(h), z: Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h) };
}
const Hof = (hour) => (hour - 12) * 15;
function riseSet(dec = state.dec) {
  const c = -Math.tan(rad(state.lat)) * Math.tan(rad(dec));
  if (c <= -1) return { polar: 'day' };
  if (c >= 1) return { polar: 'night' };
  const H0 = deg(Math.acos(c));
  return { H0, rise: 12 - H0 / 15, set: 12 + H0 / 15, len: (2 * H0) / 15 };
}
const azName = (v) => {
  const a = (deg(Math.atan2(v.x, v.y)) + 360) % 360; // 北から東回り
  const names = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
  return { a, n: names[Math.round(a / 22.5) % 16] };
};

const cv = $('plane'), ctx = cv.getContext('2d');
let W = 0, H = 0, R = 1, cx = 0, cy = 0;
function proj(v) {
  const a = rad(state.az), e = rad(state.el);
  const x1 = v.x * Math.cos(a) - v.y * Math.sin(a), y1 = v.x * Math.sin(a) + v.y * Math.cos(a);
  const y2 = y1 * Math.cos(e) - v.z * Math.sin(e), z2 = y1 * Math.sin(e) + v.z * Math.cos(e);
  return { X: cx + x1 * R, Y: cy - z2 * R, depth: y2 };
}
function path(pts, opts) {
  // 前（depth < 0）は実線、うしろは細い線
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = proj(pts[i]), b = proj(pts[i + 1]), back = (a.depth + b.depth) / 2 > 0.02, below = (pts[i].z + pts[i + 1].z) / 2 < 0;
    ctx.strokeStyle = opts.color; ctx.lineWidth = back ? opts.width * 0.6 : opts.width;
    ctx.globalAlpha = below ? 0.22 : back ? 0.55 : 1;
    ctx.setLineDash(below ? [5, 5] : []);
    ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  W = r.width; H = r.height; R = Math.min(W, H) * 0.4; cx = W / 2; cy = H * 0.6;
  ctx.clearRect(0, 0, W, H);
  const hidden = lesson.answer !== 'show' && !state.revealed;
  // 地面
  const ring = []; for (let a = 0; a <= 360; a += 4) ring.push({ x: Math.sin(rad(a)), y: Math.cos(rad(a)), z: 0 });
  ctx.fillStyle = 'rgba(120,160,90,0.35)'; ctx.beginPath(); ring.forEach((v, i) => { const p = proj({ x: v.x * 1.25, y: v.y * 1.25, z: 0 }); if (i) ctx.lineTo(p.X, p.Y); else ctx.moveTo(p.X, p.Y); }); ctx.fill();
  // 半球（子午線・東西の線）
  const merid = []; for (let t = 0; t <= 180; t += 3) merid.push({ x: 0, y: Math.cos(rad(t)), z: Math.sin(rad(t)) });
  const ew = []; for (let t = 0; t <= 180; t += 3) ew.push({ x: Math.cos(rad(t)), y: 0, z: Math.sin(rad(t)) });
  path(ring, { color: '#5b6672', width: 2 }); path(merid, { color: '#c3cad2', width: 1.2 }); path(ew, { color: '#c3cad2', width: 1.2 });
  // 半球のふち（球の輪郭のうち、地平線より上）
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.fillStyle = 'rgba(200,225,250,0.25)'; ctx.strokeStyle = 'rgba(31,122,209,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
  // 方位
  ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [n, v] of [['北', { x: 0, y: 1.18, z: 0 }], ['南', { x: 0, y: -1.18, z: 0 }], ['東', { x: 1.18, y: 0, z: 0 }], ['西', { x: -1.18, y: 0, z: 0 }]]) { const p = proj(v); ctx.fillStyle = n === '南' ? COLORS.red : COLORS.ink; ctx.fillText(n, p.X, p.Y); }
  const o = proj({ x: 0, y: 0, z: 0 }); ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(o.X, o.Y, 4, 0, Math.PI * 2); ctx.fill();
  // 太陽の道すじ
  const decs = state.all ? [[23.4, '#d0402b'], [0, '#e2a23a'], [-23.4, '#1f7ad1']] : [[state.dec, '#e2703a']];
  if (!hidden) for (const [d, col] of decs) {
    const pts = []; for (let hr = 0; hr <= 24.0001; hr += 0.1) pts.push(sunVec(Hof(hr), d));
    path(pts, { color: col, width: 3 });
    if (state.dots) for (let hr = 0; hr <= 24; hr++) { const v = sunVec(Hof(hr), d); if (v.z < 0) continue; const p = proj(v); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.X, p.Y, 3.5, 0, Math.PI * 2); ctx.fill(); if (hr % 3 === 0) { ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#1f2933'; ctx.fillText(`${hr}時`, p.X, p.Y - 11); } }
  }
  // 南中の高度
  const noon = sunVec(0), alt = deg(Math.asin(Math.max(-1, Math.min(1, noon.z))));
  if (!hidden && alt > 0) {
    const pn = proj(noon); ctx.strokeStyle = 'rgba(208,64,43,0.6)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(o.X, o.Y); ctx.lineTo(pn.X, pn.Y); ctx.stroke(); ctx.setLineDash([]);
  }
  // 今の太陽
  const s = sunVec(Hof(state.h)), ps = proj(s);
  ctx.strokeStyle = 'rgba(226,112,58,0.5)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(o.X, o.Y); ctx.lineTo(ps.X, ps.Y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = s.z >= 0 ? '#ffb000' : 'rgba(255,176,0,0.4)'; ctx.beginPath(); ctx.arc(ps.X, ps.Y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b47b00'; ctx.lineWidth = 1.5; ctx.stroke();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#seasonSeg button').forEach((b) => { b.classList.toggle('active', Math.abs(Number(b.dataset.d) - state.dec) < 0.05); b.disabled = lesson.lock; });
  $('latR').value = state.lat; $('decR').value = state.dec; $('hR').value = state.h;
  $('latR').disabled = $('decR').disabled = lesson.lock;
  $('latV').textContent = state.lat >= 0 ? `北緯 ${fmt(state.lat, 1)}°` : `南緯 ${fmt(-state.lat, 1)}°`;
  $('decV').textContent = `${state.dec > 0 ? '+' : ''}${fmt(state.dec, 1)}°`;
  $('hV').textContent = `${Math.floor(state.h)}時${String(Math.round((state.h % 1) * 60)).padStart(2, '0')}分`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 1 日を動かす';
  $('allChk').checked = state.all; $('dotChk').checked = state.dots;
  $('revealBtn').hidden = !hidden;
  const s = sunVec(Hof(state.h)), alt = deg(Math.asin(s.z)), az = azName(s), rs = riseSet();
  const culm = 90 - state.lat + state.dec;
  const culmTxt = culm > 90 ? `${fmt(180 - culm, 1)}°（北の空）` : `${fmt(culm, 1)}°`;
  const rsTxt = rs.polar === 'day' ? '一日中しずまない（白夜）' : rs.polar === 'night' ? '一日中のぼらない（極夜）' : `日の出 ${fmt(rs.rise, 2)} 時、日の入り ${fmt(rs.set, 2)} 時`;
  const riseAz = rs.H0 !== undefined ? azName(sunVec(-rs.H0)).n : '－';
  $('calc').innerHTML = `今の太陽：高度 ${fmt(alt, 1)}°、方位 ${az.n}<br>南中高度 ＝ 90° − ${fmt(state.lat, 1)}° ＋ (${fmt(state.dec, 1)}°) ＝ <b></b><br>${rsTxt}<br>昼の長さ：<span></span><br>日の出の方位：<i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], culmTxt, hidden);
  hideable(bs[1], rs.len !== undefined ? `${fmt(rs.len, 2)} 時間（約 ${Math.floor(rs.len)} 時間 ${Math.round((rs.len % 1) * 60)} 分）` : rs.polar === 'day' ? '24 時間' : '0 時間', hidden);
  hideable(bs[2], riseAz, hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.h += dt * 1.5; if (state.h > 24) state.h -= 24; update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { last = performance.now(); requestAnimationFrame(tick); } update(); });
document.querySelectorAll('#seasonSeg button').forEach((b) => b.addEventListener('click', () => { state.dec = Number(b.dataset.d); update(); }));
for (const [id, k] of [['latR', 'lat'], ['decR', 'dec'], ['hR', 'h']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('allChk').addEventListener('change', (e) => { state.all = e.target.checked; update(); });
$('dotChk').addEventListener('change', (e) => { state.dots = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: state.az, el: state.el }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; state.az = drag.az + (e.clientX - drag.x) * 0.4; state.el = Math.max(0, Math.min(89, drag.el + (e.clientY - drag.y) * 0.3)); redraw(); });
cv.addEventListener('pointerup', () => { drag = null; });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sun-diurnal', (v, { entered }) => {
  if (entered) {
    const la = Number(v.lat), de = Number(v.dec);
    if (v.lat !== null && v.lat !== '' && Number.isFinite(la)) state.lat = Math.max(-90, Math.min(90, la));
    if (v.dec !== null && v.dec !== '' && Number.isFinite(de)) state.dec = Math.max(-23.4, Math.min(23.4, de));
    state.all = !!v.all; state.revealed = false; state.playing = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

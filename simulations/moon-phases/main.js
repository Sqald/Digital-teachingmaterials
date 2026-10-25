'use strict';

/*
 * 月の満ち欠けと日食・月食（中3 理2-(6) 月や金星の運動と見え方）
 * 北極の上から見て、太陽の光は右から来る。月齢 a 日のとき、月は地球から見て太陽の方向から θ ＝ 360° × a ÷ 29.53 回った所（反時計回り）。
 * 地球から見た明るい部分の割合 k ＝ (1 − cos θ) ÷ 2。月が南中する時刻 ≈ 12 時 ＋ 24 × a ÷ 29.53（1 日に約 49 分おそくなる）。
 * 月の公転面は地球の公転面に 5.1° 傾いているので、月の黄緯 β ＝ 5.1° × sin(θ − 交点の向き)。
 * 新月で |β| ＜ 1.5° なら日食、満月で |β| ＜ 1.0° なら月食が起こる（めやす）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const P = 29.53;
const state = { age: 3, h: 18, node: 60, playing: false, eight: false, revealed: false };
const lesson = { answer: 'show', lock: false };
const th = (age = state.age) => (2 * Math.PI * age) / P;
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
// 満ち欠けの形をかく（k：明るい割合、right：右側が明るいか）
function phase(x, cx, cy, r, k, right) {
  x.fillStyle = '#2b2f3a'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#f5e9b8';
  x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !right); x.fill();
  const w = r * Math.abs(2 * k - 1);
  x.fillStyle = k > 0.5 ? '#f5e9b8' : '#2b2f3a';
  x.beginPath(); x.ellipse(cx, cy, w, r, 0, 0, Math.PI * 2); x.fill();
}
function name(a) {
  if (a < 1 || a > 28.5) return '新月';
  if (a < 5.5) return '三日月（細い月）';
  if (a < 9.5) return '上弦の月';
  if (a < 13.5) return '満月の前のふくらんだ月';
  if (a < 16) return '満月';
  if (a < 20) return '満月のあとのふくらんだ月';
  if (a < 24) return '下弦の月';
  return '明け方の細い月';
}
const beta = (age = state.age) => 5.1 * Math.sin(th(age) - (state.node * Math.PI) / 180);
function eclipse() {
  const a = state.age, b = beta();
  if ((a < 0.6 || a > P - 0.6) && Math.abs(b) < 1.5) return '日食が起こる（太陽・月・地球が一直線）';
  if (Math.abs(a - P / 2) < 0.6 && Math.abs(b) < 1.0) return '月食が起こる（太陽・地球・月が一直線）';
  if (a < 0.6 || a > P - 0.6) return `新月だが、月が地球の公転面から ${fmt(Math.abs(b), 1)}° ずれているので日食にならない`;
  if (Math.abs(a - P / 2) < 0.6) return `満月だが、月が ${fmt(Math.abs(b), 1)}° ずれているので月食にならない`;
  return 'なし';
}
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show' && !state.revealed;
  const { x, W, H } = setup($('plane')), cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.36, re = Math.min(W, H) * 0.07;
  geo = { cx, cy, R };
  // 太陽の光
  x.strokeStyle = 'rgba(255,220,120,0.35)'; x.lineWidth = 2;
  for (let y = 0.1; y < 1; y += 0.12) { x.beginPath(); x.moveTo(W - 4, y * H); x.lineTo(W - 46, y * H); x.stroke(); x.beginPath(); x.moveTo(W - 46, y * H); x.lineTo(W - 38, y * H - 4); x.lineTo(W - 38, y * H + 4); x.closePath(); x.fillStyle = 'rgba(255,220,120,0.5)'; x.fill(); }
  x.fillStyle = '#ffd84a'; x.font = `700 13px ${Plot.FONT}`; x.textAlign = 'right'; x.fillText('太陽の光 ←', W - 8, 16);
  x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 1; x.setLineDash([4, 5]); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
  // 地球（右半分が昼）
  x.fillStyle = '#2a6bd1'; x.beginPath(); x.arc(cx, cy, re, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(cx, cy, re, Math.PI / 2, (3 * Math.PI) / 2); x.fill();
  // 観測者（反時計回りに自転）
  const oa = (2 * Math.PI * (state.h - 12)) / 24, ox = cx + Math.cos(oa) * re, oy = cy - Math.sin(oa) * re;
  x.strokeStyle = '#ffb347'; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, oy); x.lineTo(cx + Math.cos(oa) * (re + 16), cy - Math.sin(oa) * (re + 16)); x.stroke();
  x.fillStyle = '#ffb347'; x.beginPath(); x.arc(cx + Math.cos(oa) * (re + 18), cy - Math.sin(oa) * (re + 18), 4, 0, Math.PI * 2); x.fill();
  // 地平線（観測者の位置での接線）
  x.strokeStyle = 'rgba(255,179,71,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ox - Math.sin(oa) * 40, oy - Math.cos(oa) * 40); x.lineTo(ox + Math.sin(oa) * 40, oy + Math.cos(oa) * 40); x.stroke();
  // 8 つの位置
  const rm = Math.max(7, re * 0.42);
  const moonAt = (age, big) => {
    const t = th(age), mx = cx + Math.cos(t) * R, my = cy - Math.sin(t) * R, r = big ? rm : rm * 0.75;
    x.fillStyle = '#2b2f3a'; x.beginPath(); x.arc(mx, my, r, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f5e9b8'; x.beginPath(); x.arc(mx, my, r, -Math.PI / 2, Math.PI / 2); x.fill();
    return { mx, my };
  };
  if (state.eight) for (let k = 0; k < 8; k++) {
    const age = (k * P) / 8, { mx, my } = moonAt(age, false), t = th(age);
    if (!hidden) phase(x, cx + Math.cos(t) * (R + rm * 3.2), cy - Math.sin(t) * (R + rm * 3.2), rm * 0.9, (1 - Math.cos(t)) / 2, Math.sin(t) >= 0);
    void mx; void my;
  }
  const m = moonAt(state.age, true);
  x.strokeStyle = 'rgba(255,255,255,0.4)'; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(cx, cy); x.lineTo(m.mx, m.my); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#fff'; x.font = `12px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText('月', m.mx, m.my - rm - 6);
  x.fillText('北極の上から見た図', 70, H - 10);
  drawLook(hidden); drawTilt();
}
function drawLook(hidden) {
  const { x, W, H } = setup($('look')), t = th(), k = (1 - Math.cos(t)) / 2;
  if (hidden) { x.fillStyle = '#fff'; x.font = `700 15px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText('？　どんな形に見える？', W / 2, H / 2); return; }
  phase(x, W / 2, H / 2, Math.min(W, H) * 0.36, k, Math.sin(t) >= 0);
}
function drawTilt() {
  const { x, W, H } = setup($('tilt')), cy = H / 2, ex = W * 0.42, sc = 3; // 傾きは 3 倍にしてかく
  x.strokeStyle = 'rgba(255,255,255,0.3)'; x.beginPath(); x.moveTo(10, cy); x.lineTo(W - 10, cy); x.stroke();
  x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(W - 24, cy, 14, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a6bd1'; x.beginPath(); x.arc(ex, cy, 9, 0, Math.PI * 2); x.fill();
  // 地球の影
  x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.moveTo(ex, cy - 9); x.lineTo(ex - W * 0.35, cy - 4); x.lineTo(ex - W * 0.35, cy + 4); x.lineTo(ex, cy + 9); x.fill();
  // 月（横から見ると、太陽の方向の成分 cos θ）
  const t = th(), mxx = ex + Math.cos(t) * W * 0.3, my = cy - Math.tan((beta() * sc * Math.PI) / 180) * W * 0.3;
  x.fillStyle = '#f5e9b8'; x.beginPath(); x.arc(mxx, my, 5, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ccd'; x.font = `11px ${Plot.FONT}`; x.textAlign = 'left';
  x.fillText(`月のずれ ${fmt(beta(), 1)}°（図では 3 倍）`, 8, 14);
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show' && !state.revealed, t = th();
  $('ageR').value = state.age; $('hR').value = state.h; $('nodeR').value = state.node;
  $('ageR').disabled = lesson.lock;
  $('ageV').textContent = `${fmt(state.age, 1)} 日`; $('hV').textContent = `${Math.floor(state.h)}時${state.h % 1 ? '30' : '00'}分`; $('nodeV').textContent = `${fmt(state.node, 0)}°`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 日にちを進める';
  $('eightChk').checked = state.eight; $('revealBtn').hidden = !hidden;
  const k = (1 - Math.cos(t)) / 2, transit = (12 + (24 * state.age) / P) % 24;
  // 観測者から月が見えるか
  const oa = (2 * Math.PI * (state.h - 12)) / 24, up = [Math.cos(oa), Math.sin(oa)], east = [-Math.sin(oa), Math.cos(oa)], md = [Math.cos(t), Math.sin(t)];
  const alt = md[0] * up[0] + md[1] * up[1], ea = md[0] * east[0] + md[1] * east[1];
  const sky = alt <= 0 ? '見えない（地平線の下）' : alt > 0.85 ? '南の空（南中のころ）' : ea > 0 ? '東の空' : '西の空';
  const hh = (v) => `${Math.floor(((v % 24) + 24) % 24)}時ごろ`;
  $('calc').innerHTML = `月の形：<b></b><br>明るい部分の割合 ＝ (1 − cos ${fmt((t * 180) / Math.PI, 0)}°) ÷ 2 ＝ ${fmt(k * 100, 0)}％<br>南中：${hh(transit)}（出る ${hh(transit - 6)}、しずむ ${hh(transit + 6)}）<br>${Math.floor(state.h)}時に：<span></span><br>日食・月食：<i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], name(state.age), hidden);
  hideable(bs[1], sky, hidden);
  hideable(bs[2], eclipse(), hidden);
  redraw();
}
let last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.age = (state.age + dt * 2) % P; state.age = Math.round(state.age * 20) / 20; update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { last = performance.now(); requestAnimationFrame(tick); } update(); });
for (const [id, k] of [['ageR', 'age'], ['hR', 'h'], ['nodeR', 'node']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('eightChk').addEventListener('change', (e) => { state.eight = e.target.checked; update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
$('plane').addEventListener('pointerdown', (e) => {
  if (lesson.lock) return;
  const c = $('plane'); c.setPointerCapture(e.pointerId);
  const mv = (ev) => { const r = c.getBoundingClientRect(); let a = Math.atan2(-(ev.clientY - r.top - geo.cy), ev.clientX - r.left - geo.cx); if (a < 0) a += 2 * Math.PI; state.age = Math.round(((a / (2 * Math.PI)) * P) * 2) / 2 % P; update(); };
  mv(e); c.onpointermove = mv; c.onpointerup = () => { c.onpointermove = null; };
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('moon-phases', (v, { entered }) => {
  if (entered) {
    const a = Number(v.age), h = Number(v.time);
    if (v.age !== null && v.age !== '' && Number.isFinite(a)) state.age = Math.max(0, Math.min(29.5, a));
    if (v.time !== null && v.time !== '' && Number.isFinite(h)) state.h = Math.max(0, Math.min(24, h));
    state.eight = !!v.eight; state.playing = false; state.revealed = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

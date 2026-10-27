'use strict';

/*
 * 慣性力（物理 (1) 運動の法則）
 * 電車：加速度 a（進む向き ＋）。つり革のおもりは tan θ ＝ a/g だけ後ろにかたむいて静止（ゆれは考えない）。床の上の球は摩擦なし。
 *   外から見る：電車が加速、球は地面に対してはじめの速さのまま。中から見る：電車は止まって見え、球は −a で後ろへすべり出す。
 * エレベーター：上向き ＋ の加速度 a。体重計の値 N ＝ m(g ＋ a)。a ＝ −g なら 0（無重量）。
 * 答えを隠すと、つり革のかたむき・球の動き・体重計の値を隠す（予想してから開く）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8, V0 = 3;
const state = { s: 'train', v: 'out', a: 2, m: 50, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function arrow(x, y, dx, dy, col, label, w = 3) {
  const L = Math.hypot(dx, dy); if (L < 3) return;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
  const ux = dx / L, uy = dy / L; ctx.beginPath(); ctx.moveTo(x + dx + ux * 3, y + dy + uy * 3); ctx.lineTo(x + dx - ux * 9 - uy * 6, y + dy - uy * 9 + ux * 6); ctx.lineTo(x + dx - ux * 9 + uy * 6, y + dy - uy * 9 - ux * 6); ctx.closePath(); ctx.fill();
  if (label) { ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x + dx + ux * 14, y + dy + uy * 14 + 4); }
}
function drawTrain(W, H, show) {
  const t = state.t, a = state.a, sc = 26; // 1 m ＝ 26 px
  const carX = state.v === 'out' ? ((V0 * t + 0.5 * a * t * t) * sc) : 0;
  const groundShift = state.v === 'in' ? -((V0 * t + 0.5 * a * t * t) * sc) : 0;
  const cw = W * 0.5, ch = H * 0.45, x0 = W * 0.25 + (((carX % W) + W) % W) * (state.v === 'out' ? 1 : 0) - (state.v === 'out' ? W * 0.25 * 0 : 0), y0 = H * 0.2;
  const cx = state.v === 'out' ? ((W * 0.08 + carX) % (W * 0.9)) : W * 0.25;
  // 地面と目印
  ctx.fillStyle = '#c9b48a'; ctx.fillRect(0, y0 + ch + 14, W, H);
  ctx.fillStyle = '#8a6b4a'; for (let k = -2; k < 12; k++) { const gx = (((k * 80 + groundShift) % (W + 160)) + W + 160) % (W + 160) - 80; ctx.fillRect(gx, y0 + ch + 14, 4, 18); }
  // 車体
  ctx.fillStyle = '#e3effb'; ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 3; ctx.fillRect(cx, y0, cw, ch); ctx.strokeRect(cx, y0, cw, ch);
  ctx.fillStyle = '#1f2933'; for (const wx of [cx + 30, cx + cw - 30]) { ctx.beginPath(); ctx.arc(wx, y0 + ch + 6, 9, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText('進む向き →', cx + cw - 6, y0 - 6);
  // つり革（おもり）
  const th = show ? Math.atan2(a, g) : 0, px = cx + cw * 0.3, py = y0 + 4, L = ch * 0.45, bx = px - L * Math.sin(th), by = py + L * Math.cos(th);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 7); ctx.fill();
  if (!show) { ctx.fillStyle = '#d0402b'; ctx.font = `700 16px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('？', px + 16, py + L / 2); }
  if (show) {
    const k = 3.2; arrow(bx, by, 0, g * k, '#5b6672', 'mg', 2); arrow(bx, by, (px - bx) / L * Math.hypot(g, a) * k, (py - by) / L * Math.hypot(g, a) * k, COLORS.second, 'T', 2);
    if (state.v === 'in' && Math.abs(a) > 0.05) arrow(bx, by, -a * k, 0, COLORS.red, '慣性力 −ma', 2.5);
    if (state.v === 'out' && Math.abs(a) > 0.05) arrow(bx, by + 30, a * k, 0, COLORS.main, '合力 ma', 2.5);
  }
  // 床の上の球（摩擦なし）
  const rel = show ? -0.5 * a * t * t * sc : 0, ballX = Math.max(cx + 10, Math.min(cx + cw - 10, cx + cw * 0.65 + rel));
  ctx.fillStyle = '#23885b'; ctx.beginPath(); ctx.arc(ballX, y0 + ch - 10, 10, 0, 7); ctx.fill();
  if (show && state.v === 'in' && Math.abs(a) > 0.05) arrow(ballX, y0 + ch - 34, -a * 3.2, 0, COLORS.red, '', 2.5);
}
function drawElev(W, H, show) {
  const a = state.a, t = state.t, sc = 14, y = state.v === 'out' ? (0.5 * a * t * t) * sc : 0;
  const ew = W * 0.3, eh = H * 0.62, ex = W * 0.35, ey = H * 0.2 - Math.max(-H * 0.15, Math.min(H * 0.15, y));
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(ex + ew / 2 - 2, 0, 4, ey);
  ctx.fillStyle = '#e3effb'; ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 3; ctx.fillRect(ex, ey, ew, eh); ctx.strokeRect(ex, ey, ew, eh);
  // 人と体重計
  const fx = ex + ew / 2, fy = ey + eh - 14;
  ctx.fillStyle = '#5b6672'; ctx.fillRect(fx - 30, fy, 60, 12);
  ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(show ? `${fmt((state.m * (g + a)) / g, 1)} kg重` : '？', fx, fy + 10);
  ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(fx, fy - 70, 11, 0, 7); ctx.fill(); ctx.fillRect(fx - 9, fy - 58, 18, 40); ctx.fillRect(fx - 9, fy - 18, 7, 18); ctx.fillRect(fx + 2, fy - 18, 7, 18);
  if (show) {
    const k = 0.09; arrow(fx + 34, fy - 40, 0, state.m * g * k, '#5b6672', 'mg', 2); arrow(fx - 34, fy - 40, 0, -state.m * (g + a) * k, COLORS.second, 'N', 2);
    if (state.v === 'in' && Math.abs(a) > 0.05) arrow(fx + 60, fy - 40, 0, state.m * a * k, COLORS.red, '慣性力', 2.5);
    if (state.v === 'out' && Math.abs(a) > 0.05) arrow(fx + 60, fy - 40, 0, -state.m * a * k, COLORS.main, '合力 ma', 2.5);
  }
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(a > 0.05 ? '加速度 上向き ↑' : a < -0.05 ? '加速度 下向き ↓' : '加速度 0（止まっている・一定の速さ）', 10, 18);
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, show = lesson.answer === 'show';
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#f7f8fa'; ctx.fillRect(0, 0, W, H);
  if (state.s === 'train') drawTrain(W, H, show); else drawElev(W, H, show);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', a = state.a;
  document.querySelectorAll('#sceneSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.v));
  $('aR').value = a; $('aV').textContent = `${fmt(a, 1)} m/s²`; $('mR').value = state.m; $('mV').textContent = `${state.m} kg`; $('mR').parentElement.hidden = state.s !== 'elev';
  $('aR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  if (state.s === 'train') {
    $('calc').innerHTML = `電車の加速度 ${fmt(a, 1)} m/s²（${a > 0 ? '発車・加速' : a < 0 ? 'ブレーキ' : '一定の速さ'}）<br>つり革のかたむき：<b></b><br>床の上の球（摩擦なし）：<span></span>`;
    hideable($('calc').querySelector('b'), Math.abs(a) < 0.05 ? 'まっすぐ下' : `${a > 0 ? '後ろ' : '前'}へ θ（tan θ ＝ ${fmt(Math.abs(a), 1)} ÷ 9.8 → θ ＝ ${fmt((Math.atan(Math.abs(a) / g) * 180) / Math.PI, 1)}°）`, hidden);
    hideable($('calc').querySelector('span'), Math.abs(a) < 0.05 ? '動かない' : `中から見ると ${a > 0 ? '後ろ' : '前'}へ ${fmt(Math.abs(a), 1)} m/s² ですべり出す（外から見ると、はじめの速さのまま進んでいるだけ）`, hidden);
  } else {
    const N = state.m * (g + a);
    $('calc').innerHTML = `重さ mg ＝ ${fmt(state.m * g, 0)} N<br>体重計がおす力 N ＝ m(g ＋ a) ＝ <b></b><br>体重計の表示：<span></span>`;
    hideable($('calc').querySelector('b'), `${state.m} × (9.8 ${a >= 0 ? '＋' : '−'} ${fmt(Math.abs(a), 1)}) ＝ ${fmt(N, 1)} N`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(N / g, 1)} kg（${N > state.m * g + 0.5 ? '重くなる' : N < state.m * g - 0.5 ? '軽くなる' : '変わらない'}）${Math.abs(a + g) < 0.1 ? '　無重量！' : ''}`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt; if (state.t > 3) { state.t = 0; } draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
document.querySelectorAll('#sceneSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; state.t = 0; update(); }));
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.v = b.dataset.v; state.t = 0; update(); }));
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); state.t = 0; update(); });
$('mR').addEventListener('input', (e) => { state.m = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('inertial-force', (v, { entered }) => {
  if (entered) { if (v.scene === 'train' || v.scene === 'elev') state.s = v.scene; if (v.view === 'out' || v.view === 'in') state.v = v.view; const a = Number(v.a); if (v.a !== null && v.a !== '' && v.a !== undefined && Number.isFinite(a)) state.a = a; state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

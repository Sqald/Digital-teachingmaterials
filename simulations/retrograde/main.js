'use strict';

/*
 * 惑星の視運動（地学 (4) 惑星の運動）
 * 円軌道：地球 1 AU・365.25 日、火星 1.524 AU・687 日。はじめの位置は 390 日目ごろに衝になるようにした。
 * 見える方向（黄経）＝ 地球から火星へのベクトルの向き。前の日より黄経が減っていれば逆行。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { t: 300, playing: false, line: true };
const lesson = { answer: 'show', lock: false };
const E = (t) => { const a = (2 * Math.PI * t) / 365.25; return [Math.cos(a), Math.sin(a)]; };
const OPP = 390, M0 = (2 * Math.PI * OPP) / 365.25 - (2 * Math.PI * OPP) / 687;
const Mp = (t) => { const a = M0 + (2 * Math.PI * t) / 687; return [1.524 * Math.cos(a), 1.524 * Math.sin(a)]; };
const lon = (t) => { const [ex, ey] = E(t), [mx, my] = Mp(t); return Math.atan2(my - ey, mx - ex); };
const unwrap = (arr) => { const out = [arr[0]]; for (let i = 1; i < arr.length; i++) { let d = arr[i] - arr[i - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; out.push(out[i - 1] + d); } return out; };
const sc = $('scene'), sctx = sc.getContext('2d'), sk = $('sky'), kctx = sk.getContext('2d');
const fit = (c, x) => { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(sc, sctx); const cx = W / 2, cy = H / 2, s = Math.min(W, H) * 0.24, P = ([x, y]) => [cx + x * s, cy - y * s]; sctx.fillStyle = '#0a1020'; sctx.fillRect(0, 0, W, H);
  sctx.strokeStyle = 'rgba(255,255,255,0.25)'; [1, 1.524].forEach((r) => { sctx.beginPath(); sctx.arc(cx, cy, r * s, 0, 7); sctx.stroke(); });
  sctx.fillStyle = '#ffd040'; sctx.beginPath(); sctx.arc(cx, cy, 8, 0, 7); sctx.fill();
  const days = []; for (let d = Math.max(0, state.t - 200); d <= state.t; d += 10) days.push(d);
  if (state.line) days.forEach((d) => { const [ex, ey] = P(E(d)), [mx, my] = P(Mp(d)), dx = mx - ex, dy = my - ey, L = Math.hypot(dx, dy); sctx.strokeStyle = 'rgba(255,140,120,0.25)'; sctx.lineWidth = 1; sctx.beginPath(); sctx.moveTo(ex, ey); sctx.lineTo(ex + (dx / L) * W, ey + (dy / L) * W); sctx.stroke(); });
  const [ex, ey] = P(E(state.t)), [mx, my] = P(Mp(state.t)); sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2; sctx.beginPath(); sctx.moveTo(ex, ey); sctx.lineTo(ex + (mx - ex) * 3, ey + (my - ey) * 3); sctx.stroke();
  sctx.fillStyle = '#4a8ad0'; sctx.beginPath(); sctx.arc(ex, ey, 6, 0, 7); sctx.fill(); sctx.fillStyle = '#e06040'; sctx.beginPath(); sctx.arc(mx, my, 5, 0, 7); sctx.fill();
  sctx.fillStyle = '#fff'; sctx.font = `11px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('地球', ex, ey + 18); sctx.fillText('火星', mx, my - 10); sctx.fillText('太陽', cx, cy + 22);
  // 空
  [W, H] = fit(sk, kctx); kctx.fillStyle = '#0f1a2e'; kctx.fillRect(0, 0, W, H);
  const ts = []; for (let d = 0; d <= 800; d += 2) ts.push(d); const L = unwrap(ts.map(lon)), idx = Math.round(state.t / 2), center = L[Math.round(OPP / 2)], X = (l) => W / 2 - (l - center) * (W / 1.6), Y = (d) => H * 0.15 + (d / 800) * H * 0.75;
  for (let k = 0; k < 40; k++) { kctx.fillStyle = 'rgba(255,255,255,0.6)'; kctx.beginPath(); kctx.arc((k * 97) % W, (k * 53) % H, 1.3, 0, 7); kctx.fill(); }
  kctx.strokeStyle = 'rgba(224,96,64,0.9)'; kctx.lineWidth = 2; kctx.beginPath(); for (let i = 0; i <= idx; i++) { const x = X(L[i]), y = Y(ts[i]); i ? kctx.lineTo(x, y) : kctx.moveTo(x, y); } kctx.stroke();
  if (!hidden) for (let i = 1; i < idx; i++) if (L[i] < L[i - 1]) { kctx.fillStyle = 'rgba(255,220,120,0.9)'; kctx.fillRect(X(L[i]) - 1.5, Y(ts[i]) - 1.5, 3, 3); }
  kctx.fillStyle = '#e06040'; kctx.beginPath(); kctx.arc(X(L[idx]), Y(ts[idx]), 6, 0, 7); kctx.fill();
  kctx.fillStyle = '#ccc'; kctx.font = `11px ${Plot.FONT}`; kctx.textAlign = 'left'; kctx.fillText('← 東', 6, 14); kctx.textAlign = 'right'; kctx.fillText('西 →', W - 6, 14); kctx.textAlign = 'left'; kctx.fillText('下へ行くほど日がたつ', 6, H - 6);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', dl = lon(state.t + 1) - lon(state.t), d = ((dl + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  $('tR').value = state.t; $('tV').textContent = `${Math.round(state.t)} 日`; $('lineChk').checked = state.line; $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  const [ex, ey] = E(state.t), [mx, my] = Mp(state.t), opp = Math.abs(Math.atan2(ey, ex) - Math.atan2(my, mx)) % (2 * Math.PI);
  $('calc').innerHTML = `${Math.round(state.t)} 日目の火星の動き：<b></b><br>衝（地球が太陽と火星の間）：${OPP - state.t >= 0 ? `あと ${Math.round(OPP - state.t)} 日` : `${Math.round(state.t - OPP)} 日前`}`;
  hideable($('calc').querySelector('b'), d < 0 ? '逆行（東 → 西）' : '順行（西 → 東）', hidden); void opp;
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(800, state.t + dt * 60); if (state.t >= 800) state.playing = false; update(); } requestAnimationFrame(loop); }
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 800) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('retrograde', (v, { entered }) => {
  if (entered) { const t = Number(v.day); if (v.day !== null && v.day !== '' && v.day !== undefined && Number.isFinite(t)) state.t = t; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

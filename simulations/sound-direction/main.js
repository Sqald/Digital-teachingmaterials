'use strict';

/*
 * 音の来る方向を知る（到達時間差 TDOA）。広い周波数の音（雑音のかたまり）を作り、2 つのマイクの位置での遅れを本当に計算してサンプリングし、相互相関の最大のずれから角度を求める。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const C = 340;
const state = { th: 30, d: 10, fs: 48000, noise: 0.3, seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const HI = 192000;
function run() {
  const R = rng(state.seed), N = 2400, src = new Float32Array(N + 400); let lp = 0; for (let i = 0; i < src.length; i++) { lp = 0.5 * lp + R.normal(); src[i] = lp * Math.exp(-((i - 900) ** 2) / (2 * 400 ** 2)); }
  const dt = ((state.d / 100) * Math.sin((state.th * Math.PI) / 180)) / C, step = HI / state.fs, n = Math.floor(N / step), m1 = new Float32Array(n), m2 = new Float32Array(n), Rn = rng(state.seed + 7);
  const at = (t) => { const k = Math.floor(t), f = t - k; return (src[k] || 0) * (1 - f) + (src[k + 1] || 0) * f; };
  for (let i = 0; i < n; i++) { const t = 200 + i * step; m1[i] = at(t + (dt * HI) / 2) + state.noise * 0.3 * Rn.normal(); m2[i] = at(t - (dt * HI) / 2) + state.noise * 0.3 * Rn.normal(); }
  const maxLag = Math.ceil(((state.d / 100) / C) * state.fs) + 2, cc = [];
  for (let L = -maxLag; L <= maxLag; L++) { let s = 0; for (let i = 0; i < n; i++) { const j = i + L; if (j >= 0 && j < n) s += m1[i] * m2[j]; } cc.push([L, s]); }
  const best = cc.reduce((a, b) => (b[1] > a[1] ? b : a));
  const est = Math.asin(Math.max(-1, Math.min(1, (C * best[0]) / state.fs / (state.d / 100)))) * 180 / Math.PI;
  return { dt, m1, m2, cc, lag: best[0], est, maxLag };
}
let view = null, drag = false;
function draw() {
  const { ctx, W, H } = canvas(cv), R = run(), hide = lesson.answer !== 'show', cx = W / 2, cy = H * 0.62, rr = Math.min(W, H) * 0.42, sp = Math.min(60, 2.2 * state.d);
  view = { cx, cy, rr };
  ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
  for (let a = -90; a <= 90; a += 30) { const t = (a * Math.PI) / 180; ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + rr * Math.sin(t), cy - rr * Math.cos(t)); ctx.stroke(); ctx.fillStyle = '#9aa5b1'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${a}°`, cx + (rr + 12) * Math.sin(t), cy - (rr + 12) * Math.cos(t) + 4); }
  ctx.fillStyle = '#1f2933'; [[cx - sp / 2, 'マイク 1', 'right', -6], [cx + sp / 2, 'マイク 2', 'left', 6]].forEach(([x, n, al, dx]) => { ctx.beginPath(); ctx.arc(x, cy, 6, 0, 7); ctx.fill(); ctx.font = '10px sans-serif'; ctx.textAlign = al; ctx.fillText(n, x + dx, cy + 18); }); ctx.textAlign = 'center';
  const t = (state.th * Math.PI) / 180, sx = cx + rr * 0.85 * Math.sin(t), sy = cy - rr * 0.85 * Math.cos(t);
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.font = '700 11px sans-serif'; ctx.fillText('話す人', sx, sy - 14);
  if (!hide) { const e = (R.est * Math.PI) / 180; [1, -1].forEach((s) => { ctx.strokeStyle = s > 0 ? COLORS.main : 'rgba(31,122,209,0.3)'; ctx.lineWidth = 3; ctx.setLineDash(s > 0 ? [] : [6, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + rr * Math.sin(e), cy - s * rr * Math.cos(e)); ctx.stroke(); }); ctx.setLineDash([]); ctx.lineWidth = 1; ctx.fillStyle = COLORS.main; ctx.font = '11px sans-serif'; ctx.fillText('後ろ側にも同じ答えがある', cx + rr * 0.6 * Math.sin(e), cy + rr * 0.6 * Math.cos(e) + 14); }
  // 波と相互相関
  const g = canvas(cv2), c = g.ctx, W2 = g.W, H2 = g.H, n = Math.min(R.m1.length, Math.round(state.fs * 0.004)), off = Math.round(R.m1.length / 2 - n / 2), X = (i) => 8 + (i / n) * (W2 * 0.6 - 16);
  let mx = 1e-6; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(R.m1[off + i]), Math.abs(R.m2[off + i]));
  [[R.m1, COLORS.main, H2 * 0.3], [R.m2, COLORS.warm, H2 * 0.7]].forEach(([m, col, y0]) => { c.strokeStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const y = y0 - (m[off + i] / mx) * H2 * 0.18; if (i) c.lineTo(X(i), y); else c.moveTo(X(i), y); } c.stroke(); });
  c.fillStyle = '#5b6672'; c.font = '10px sans-serif'; c.textAlign = 'left'; c.fillText('マイク 1', 8, 10); c.fillText('マイク 2', 8, H2 * 0.5 + 6);
  const x0 = W2 * 0.64, x1 = W2 - 8, cmx = Math.max(...R.cc.map((q) => Math.abs(q[1]))) || 1, XL = (L) => x0 + ((L + R.maxLag) / (2 * R.maxLag)) * (x1 - x0);
  c.strokeStyle = '#9aa5b1'; c.beginPath(); c.moveTo(x0, H2 - 16); c.lineTo(x1, H2 - 16); c.stroke();
  if (!hide) R.cc.forEach(([L, s]) => { const h = (s / cmx) * (H2 - 36); c.fillStyle = L === R.lag ? COLORS.warm : '#9fc5ea'; c.fillRect(XL(L) - 2, H2 - 16 - Math.max(0, h), 4, Math.max(0, h)); });
  c.fillStyle = '#5b6672'; c.textAlign = 'center'; c.fillText('ずらした数（サンプル）ごとの重なり', (x0 + x1) / 2, 10); c.fillText(`${-R.maxLag}`, x0, H2 - 4); c.fillText('0', XL(0), H2 - 4); c.fillText(`${R.maxLag}`, x1, H2 - 4);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = run();
  $('dR').value = state.d; $('dV').textContent = `${state.d} cm`; $('fR').value = state.fs; $('fV').textContent = `${(state.fs / 1000).toFixed(0)} kHz`; $('nR').value = state.noise; $('nV').textContent = state.noise.toFixed(2);
  $('sT').textContent = `${state.th.toFixed(0)}°`; $('sE').textContent = hide ? '？' : `${R.est.toFixed(1)}°`; $('sE').className = `v ${hide ? '' : Math.abs(R.est - state.th) < 3 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `本当の時間差 ＝ ${state.d / 100} × sin ${state.th.toFixed(0)}° ÷ 340 ＝ ${(R.dt * 1e6).toFixed(1)} μ秒（${(R.dt * state.fs).toFixed(2)} サンプル分）<br>一番重なるずれ ＝ ${R.lag} サンプル ＝ ${((R.lag / state.fs) * 1e6).toFixed(1)} μ秒<br>角度 ＝ arcsin(340 × ${((R.lag / state.fs) * 1e6).toFixed(1)} μ秒 ÷ ${state.d / 100} m) ＝ <b>${R.est.toFixed(1)}°</b><br><span class="note">1 サンプル分の時間 ${(1e6 / state.fs).toFixed(1)} μ秒が、測れる細かさ</span>`;
  redraw();
}
const setTh = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left - view.cx, y = view.cy - (e.clientY - r.top); state.th = Math.max(-90, Math.min(90, (Math.atan2(x, Math.max(1, y)) * 180) / Math.PI)); render(); };
cv.addEventListener('pointerdown', (e) => { if (!view) return; drag = true; cv.setPointerCapture?.(e.pointerId); setTh(e); });
cv.addEventListener('pointermove', (e) => { if (drag) setTh(e); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = false; }));
cv.style.touchAction = 'none';
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); render(); });
$('fR').addEventListener('input', (e) => { state.fs = Math.round(Number(e.target.value)); render(); });
$('nR').addEventListener('input', (e) => { state.noise = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('sound-direction', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.th) !== null) state.th = num(v.th); if (num(v.d)) state.d = num(v.d); if (num(v.fs)) state.fs = num(v.fs); if (num(v.noise) !== null) state.noise = num(v.noise); }
  render();
});

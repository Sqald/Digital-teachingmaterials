'use strict';

/*
 * 電波をねらって飛ばす（ビームフォーミング）。等間隔に並べた N 本のアンテナに位相差 2π d sinθ0 を与え、平面の各点で波（振幅 1/√r）を本当に足し合わせて強さを色にする。スマホの方向の利得はアレイ因子 |Σe^{iψn}|²/N。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 8, d: 0.5, a: 30, auto: true, wave: false, ph: [7, 7.7], t: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const WX = 12, WY = 8; // 波長を 1 とした広さ
let view = null, drag = false;
const elems = () => Array.from({ length: state.n }, (_, k) => [0.6, WY / 2 + (k - (state.n - 1) / 2) * state.d]);
const phoneAngle = () => (Math.atan2(state.ph[1] - WY / 2, state.ph[0] - 0.6) * 180) / Math.PI;
const steer = () => (state.auto ? phoneAngle() : state.a);
function af(th) { const s = (steer() * Math.PI) / 180, t = (th * Math.PI) / 180; let re = 0, im = 0; for (let k = 0; k < state.n; k++) { const psi = 2 * Math.PI * state.d * k * (Math.sin(t) - Math.sin(s)); re += Math.cos(psi); im += Math.sin(psi); } return (re * re + im * im) / state.n; }
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2; view = { s, ox, oy };
  const E = elems(), st = (steer() * Math.PI) / 180, gx = 120, gy = 80, cw = (WX * s) / gx, ch = (WY * s) / gy, hide = lesson.answer !== 'show';
  if (!hide) {
    for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) {
      const x = ((i + 0.5) / gx) * WX, y = ((j + 0.5) / gy) * WY; let re = 0, im = 0;
      E.forEach(([ex, ey], k) => { const r = Math.max(0.3, Math.hypot(x - ex, y - ey)), p = 2 * Math.PI * r + 2 * Math.PI * state.d * k * Math.sin(st) - state.t; re += Math.cos(p) / Math.sqrt(r); im += Math.sin(p) / Math.sqrt(r); });
      let v; if (state.wave) { v = re / Math.sqrt(state.n); ctx.fillStyle = v > 0 ? `rgba(226,112,58,${Math.min(1, v * 0.9)})` : `rgba(31,122,209,${Math.min(1, -v * 0.9)})`; } else { v = (re * re + im * im) / state.n; ctx.fillStyle = `rgba(226,112,58,${Math.min(1, v * 0.35)})`; }
      ctx.fillRect(ox + i * cw, oy + j * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.strokeStyle = '#c4ccd4'; ctx.strokeRect(ox, oy, WX * s, WY * s);
  E.forEach(([ex, ey]) => { ctx.fillStyle = '#1f2933'; ctx.fillRect(ox + ex * s - 4, oy + ey * s - 4, 8, 8); });
  const [px, py] = state.ph; ctx.fillStyle = '#1f7ad1'; ctx.fillRect(ox + px * s - 6, oy + py * s - 10, 12, 20); ctx.fillStyle = '#fff'; ctx.fillRect(ox + px * s - 4, oy + py * s - 8, 8, 13);
  // 強さの図（右上の小さな極座標）
  const cx = ox + WX * s - 70, cy = oy + 70, R0 = 56; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, R0 + 6, -Math.PI / 2 - 0.05, Math.PI / 2 + 0.05); ctx.fill();
  ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.arc(cx, cy, R0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); for (let th = -90; th <= 90; th += 1) { const g = af(th) / state.n, r = R0 * g, a = (th * Math.PI) / 180; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (th === -90) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('方向ごとの強さ', cx, cy + R0 + 16);
}
const redraw = redrawer(draw);
const anim = loop((dt) => { state.t += dt / 160; redraw(); if (!state.wave) return false; });
function render() {
  const hide = lesson.answer !== 'show', pa = phoneAngle(), g = af(pa), st = steer();
  $('nR').value = state.n; $('nV').textContent = `${state.n} 本`; $('dR').value = state.d; $('dV').textContent = `${state.d.toFixed(2)} 波長`; $('aR').value = st; $('aV').textContent = `${Math.round(st)}°`; $('autoC').checked = state.auto; $('waveC').checked = state.wave;
  $('sG').textContent = hide ? '？' : `${g.toFixed(2)} 倍（${(10 * Math.log10(Math.max(1e-6, g))).toFixed(1)} dB）`; $('sDir').textContent = `${pa.toFixed(0)}°`;
  let lobes = 0; for (let th = -89; th <= 89; th++) if (af(th) > 0.9 * state.n && af(th) >= af(th - 1) && af(th) >= af(th + 1)) lobes++;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `となりのアンテナとの位相のずれ ＝ 360° × ${state.d.toFixed(2)} × sin ${Math.round(st)}° ＝ ${(360 * state.d * Math.sin((st * Math.PI) / 180)).toFixed(1)}°<br>ねらった方向の強さ ＝ ${state.n} 倍（${(10 * Math.log10(state.n)).toFixed(1)} dB）<br>強い方向の数：${lobes} つ${lobes > 1 ? '（間かくが広すぎて、ほかの方向にも強く飛んでいる）' : ''}`;
  redraw();
}
const toW = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(2, Math.min(WX - 0.2, (e.clientX - r.left - view.ox) / view.s)), Math.max(0.2, Math.min(WY - 0.2, (e.clientY - r.top - view.oy) / view.s))]; };
cv.addEventListener('pointerdown', (e) => { if (!view) return; drag = true; state.ph = toW(e); cv.setPointerCapture?.(e.pointerId); render(); });
cv.addEventListener('pointermove', (e) => { if (drag) { state.ph = toW(e); render(); } });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = false; }));
cv.style.touchAction = 'none';
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); render(); });
$('aR').addEventListener('input', (e) => { state.a = Math.round(Number(e.target.value)); state.auto = false; render(); });
$('autoC').addEventListener('change', (e) => { state.auto = e.target.checked; if (!state.auto) state.a = Math.round(phoneAngle()); render(); });
$('waveC').addEventListener('change', (e) => { state.wave = e.target.checked; if (state.wave) anim.start(); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('beamforming', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.n)) state.n = num(v.n); if (num(v.d)) state.d = num(v.d); if (num(v.a) !== null) { state.a = num(v.a); state.auto = false; } if (v.auto === 'on') state.auto = true; }
  render();
});

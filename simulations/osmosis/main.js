'use strict';

/*
 * 浸透圧（化学 (1) 溶液の性質）
 * Π ＝ i c R T。液面差 h が ρgh ＋ 加える圧力 ＝ Π になるまで、水が移動する（うすまる効果は考えない）。
 * 液面差は大きくなるので、図は「1 目もり ＝ 1 m」でかき、上限をこえる分は矢印で示す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RG = 8.31e3;
const state = { s: 'glc', c: 0.005, T: 300, P: 0, h: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const Pi = () => (state.s === 'nacl' ? 2 : 1) * state.c * RG * state.T;
const heq = () => (Pi() - state.P * 1000) / (1000 * 9.8);
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const lx = W * 0.22, rx = W * 0.52, tw = W * 0.12, bot = H * 0.9, mid = H * 0.55, top = H * 0.06, mPx = (mid - top) / 5, hv = Math.max(-2.4, Math.min(4.8, state.h)), ly = mid + (hv / 2) * mPx, ry = mid - (hv / 2) * mPx;
  // 液
  ctx.fillStyle = 'rgba(80,160,230,0.25)'; ctx.fillRect(lx, ly, tw, bot - ly); ctx.fillStyle = 'rgba(80,160,230,0.42)'; ctx.fillRect(rx, ry, tw, bot - ry);
  ctx.fillStyle = 'rgba(80,160,230,0.25)'; ctx.fillRect(lx, bot - 30, rx + tw - lx, 30);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(lx, bot); ctx.lineTo(rx + tw, bot); ctx.lineTo(rx + tw, top); ctx.moveTo(lx + tw, top); ctx.lineTo(lx + tw, bot - 30); ctx.lineTo(rx, bot - 30); ctx.lineTo(rx, top); ctx.stroke();
  // 半透膜
  const mx = (lx + tw + rx) / 2; ctx.strokeStyle = '#c8a640'; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(mx, bot - 30); ctx.lineTo(mx, bot); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#8a6b20'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('半透膜', mx, bot + 14);
  // 溶質の粒
  ctx.fillStyle = '#9a4ab0'; const nS = Math.round(state.c * 1500 * (state.s === 'nacl' ? 2 : 1));
  for (let k = 0; k < nS; k++) { const a = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(k * 78.233) * 12345.6) % 1, inTube = k % 4 !== 0, x = inTube ? rx + 4 + a * (tw - 8) : mx + 4 + a * (rx + tw - mx - 8), y = inTube ? ry + 4 + b * (bot - 34 - ry) : bot - 26 + b * 22; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
  // 水分子が膜を通る
  const flow = Math.sign(heq() - state.h); if (Math.abs(heq() - state.h) > 0.01) { ctx.fillStyle = '#1f7ad1'; for (let k = 0; k < 4; k++) { const ph = (k / 4 + anim * 0.6) % 1, x = mx + flow * (ph - 0.5) * 40; ctx.beginPath(); ctx.arc(x, bot - 22 + k * 5, 2.4, 0, 7); ctx.fill(); } }
  // ピストン
  if (state.P > 0) { ctx.fillStyle = '#7a8a9a'; ctx.fillRect(rx + 2, ry - 12, tw - 4, 10); ctx.fillRect(rx + tw / 2 - 3, ry - 40, 6, 28); ctx.fillStyle = '#1f2933'; ctx.fillText(`${fmt(state.P, 1)} kPa`, rx + tw / 2, ry - 46); }
  // 目もり
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.font = `10px ${Plot.FONT}`; for (let m = -2; m <= 5; m++) { const y = mid - m * mPx; if (y < top || y > bot - 30) continue; ctx.fillRect(lx - 8, y, 6, 1); ctx.fillText(`${m} m`, lx - 10, y + 3); }
  ctx.textAlign = 'center'; ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText('純水', lx + tw / 2, bot + 14); ctx.fillText('溶液', rx + tw / 2, bot + 14);
  if (state.h > 4.8) { ctx.fillStyle = COLORS.red; ctx.fillText('↑ さらに上', rx + tw / 2, top + 12); }
  if (!hidden && Math.abs(state.h) > 0.02) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; const xx = rx + tw + 16; ctx.beginPath(); ctx.moveTo(xx, ly); ctx.lineTo(xx, ry); ctx.stroke(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(lx + tw, ly); ctx.lineTo(xx, ly); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.red; ctx.textAlign = 'left'; ctx.fillText(`液面差 ${fmt(state.h, 2)} m`, xx + 6, (ly + ry) / 2); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', i = state.s === 'nacl' ? 2 : 1;
  document.querySelectorAll('#soluteSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('cR').value = state.c; $('cV').textContent = `${fmt(state.c, 4)} mol/L`; $('tR').value = state.T; $('tV').textContent = `${state.T} K`; $('pR').value = state.P; $('pV').textContent = `${fmt(state.P, 1)} kPa`;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  const he = heq();
  $('calc').innerHTML = `粒子の濃度 ${i > 1 ? `${fmt(state.c, 4)} × 2 ＝ ` : ''}${fmt(state.c * i, 4)} mol/L<br>浸透圧 Π ＝ cRT：<b></b><br>止まるときの液面差：<span></span><br>水の動く向き：<i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(state.c * i, 4)} × 8.31×10³ × ${state.T} ＝ ${fmt(Pi() / 1000, 2)} kPa`, hidden);
  hideable($('calc').querySelector('span'), `${state.P > 0 ? `(Π − 加える圧力) ÷ (ρg) ＝ ` : 'Π ÷ (ρg) ＝ '}${fmt(he, 2)} m（水の密度 1.0 g/cm³）`, hidden);
  hideable($('calc').querySelector('i'), he > state.h + 0.01 ? '純水 → 溶液（溶液側が上がる）' : he < state.h - 0.01 ? '溶液 → 純水（逆浸透）' : 'つりあって動かない', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; anim += dt; if (state.playing) { state.h += (heq() - state.h) * Math.min(1, dt * 0.8); update(); } else draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#soluteSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; update(); }));
for (const [id, k] of [['cR', 'c'], ['tR', 'T'], ['pR', 'P']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.h = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('osmosis', (v, { entered }) => {
  if (entered) { if (v.solute === 'glc' || v.solute === 'nacl') state.s = v.solute; for (const k of ['c', 'T', 'P']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.h = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

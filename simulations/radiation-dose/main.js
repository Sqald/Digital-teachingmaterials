'use strict';

/*
 * 放射線の単位と被ばく（物理基礎 (5) 物理学が拓く世界／放射線）
 * セシウム 137 の点線源（γ 線）を想定。線量率 ＝ Γ × A ÷ r² × (1/2)^(x/半価層)、Γ ≒ 0.093 μSv·m²/(MBq·h)。
 * 半価層（γ 線が半分になる厚さ）の目安：鉛 0.7 cm、コンクリート 4.9 cm、水 9 cm。散乱などは考えないおよその値。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MAT = { lead: { n: '鉛', h: 0.7, c: '#6b7684' }, concrete: { n: 'コンクリート', h: 4.9, c: '#b9b2a6' }, water: { n: '水', h: 9, c: '#8cc4ec' } };
const G = 0.093;
const REF = [[0.06, '胸の X 線検査 1 回（0.06 mSv）'], [0.2, '東京〜ニューヨーク往復の飛行機（約 0.1〜0.2 mSv）'], [2.1, '日本で 1 年に自然から受ける量（約 2.1 mSv）'], [100, '健康への影響がはっきりしはじめる目安（100 mSv）']];
const state = { lgA: 3, r: 2, x: 0, m: 'lead', t: 1 };
const lesson = { answer: 'show', lock: false };
const rate = () => (G * 10 ** state.lgA) / (state.r * state.r) * 0.5 ** (state.x / MAT[state.m].h); // μSv/h
const cv = $('scene'), ctx = cv.getContext('2d'), bv = $('bar'), bctx = bv.getContext('2d');
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function size(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; }
function draw() {
  const [W, H] = size(cv), hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  const sx = 40, px = sx + (W - 90) * (state.r / 10), cy = H / 2, M = MAT[state.m];
  // 放射線の点（距離の 2 乗で広がる）
  seed = 7; const N = Math.round(60 + 25 * state.lgA);
  const shX = sx + (px - sx) * 0.45, shW = Math.min((px - sx) * 0.35, 4 + state.x * 3);
  for (let i = 0; i < N * 4; i++) { const ang = (rnd() - 0.5) * Math.PI * 0.9, d = rnd() * (W - sx), x = sx + d * Math.cos(ang), y = cy + d * Math.sin(ang); if (x > shX + shW && rnd() > 0.5 ** (state.x / M.h)) continue; if (x > px + 8) continue; ctx.fillStyle = 'rgba(35,136,91,0.55)'; ctx.fillRect(x, y, 2, 2); }
  if (state.x > 0) { ctx.fillStyle = M.c; ctx.fillRect(shX, 16, shW, H - 32); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${M.n} ${fmt(state.x, 1)} cm`, shX + shW / 2, 12); }
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(sx, cy, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('線源', sx, cy + 26);
  // 人
  ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(px, cy - 22, 8, 0, 7); ctx.fill(); ctx.fillRect(px - 6, cy - 12, 12, 26); ctx.fillRect(px - 6, cy + 14, 4, 16); ctx.fillRect(px + 2, cy + 14, 4, 16);
  ctx.fillStyle = '#1f2933'; ctx.fillText(`${fmt(state.r, 1)} m`, (sx + px) / 2, H - 6);
  // 目安の棒（対数）
  const [BW, BH] = size(bv); bctx.clearRect(0, 0, BW, BH);
  const lo = -4, hi = 3, X = (mSv) => 10 + ((Math.log10(mSv) - lo) / (hi - lo)) * (BW - 20);
  bctx.fillStyle = '#eef1f4'; bctx.fillRect(10, BH * 0.35, BW - 20, 14);
  bctx.font = `10px ${Plot.FONT}`; bctx.fillStyle = '#5b6672'; bctx.textAlign = 'center';
  for (let e = lo; e <= hi; e++) { const x = X(10 ** e); bctx.fillRect(x, BH * 0.35 + 14, 1, 4); bctx.fillText(e < 0 ? `${fmt(10 ** (e + 3), 3)} μSv` : `${fmt(10 ** e, 0)} mSv`, x, BH * 0.35 + 28); }
  REF.forEach(([v, l], i) => { const x = X(v); bctx.fillStyle = '#9aa5b1'; bctx.fillRect(x - 1, BH * 0.2, 2, BH * 0.15 + 14); bctx.font = `10px ${Plot.FONT}`; bctx.textAlign = i === REF.length - 1 ? 'right' : 'center'; bctx.fillText(l.replace(/（.*/, ''), x, i % 2 ? BH * 0.16 : BH * 0.08); });
  const dose = (rate() * state.t) / 1000;
  if (!hidden) { const x = Math.max(10, Math.min(BW - 10, X(Math.max(1e-6, dose)))); bctx.fillStyle = COLORS.red; bctx.fillRect(10, BH * 0.35, x - 10, 14); bctx.beginPath(); bctx.moveTo(x, BH * 0.35 + 30); bctx.lineTo(x - 6, BH * 0.35 + 40); bctx.lineTo(x + 6, BH * 0.35 + 40); bctx.fill(); bctx.font = `700 12px ${Plot.FONT}`; bctx.textAlign = 'center'; bctx.fillText('受ける量', x, BH * 0.35 + 54); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', A = 10 ** state.lgA, R = rate(), dose = R * state.t, M = MAT[state.m];
  document.querySelectorAll('#matSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.m); b.disabled = lesson.lock && b.dataset.m !== state.m; });
  $('aR').value = state.lgA; $('aV').textContent = A >= 1000 ? `${fmt(A / 1000, 2)} GBq` : `${fmt(A, A < 10 ? 2 : 0)} MBq`;
  $('rR').value = state.r; $('rV').textContent = `${fmt(state.r, 1)} m`; $('xR').value = state.x; $('xV').textContent = `${fmt(state.x, 1)} cm`; $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 1)} 時間`;
  $('aR').disabled = lesson.lock;
  $('calc').innerHTML = `線源：セシウム 137、${A >= 1000 ? `${fmt(A / 1000, 2)} GBq` : `${fmt(A, 2)} MBq`}（1 秒に ${fmt(A, 3)} × 10⁶ 個崩壊）<br>遮へいで ×(1/2)^(${fmt(state.x, 1)} ÷ ${M.h}) ＝ ×${fmt(0.5 ** (state.x / M.h), 4)}<br>線量率 ＝ 0.093 × ${fmt(A, 3)} ÷ ${fmt(state.r, 1)}² × ${fmt(0.5 ** (state.x / M.h), 4)} ＝ <b></b><br>${fmt(state.t, 1)} 時間で受ける量 ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(R, 4)} μSv/時`, hidden);
  hideable($('calc').querySelector('span'), dose >= 1000 ? `${fmt(dose / 1000, 3)} mSv` : `${fmt(dose, 3)} μSv`, hidden);
  redraw();
}
document.querySelectorAll('#matSeg button').forEach((b) => b.addEventListener('click', () => { state.m = b.dataset.m; update(); }));
for (const [id, k] of [['aR', 'lgA'], ['rR', 'r'], ['xR', 'x'], ['tR', 't']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('radiation-dose', (v, { entered }) => {
  if (entered) { if (MAT[v.material]) state.m = v.material; for (const [k, key] of [['distance', 'r'], ['thickness', 'x']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

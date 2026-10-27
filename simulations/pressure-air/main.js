'use strict';

/*
 * 大気圧と水圧・浮力の計算（物理基礎 (1) 力）
 * p ＝ p₀ ＋ ρgh、浮力 F ＝ ρ液 V g、重力 W ＝ ρ物 V g。物体は立方体として、上下の面の圧力の差 × 面積 ＝ 浮力 になることを示す。
 * 浮くとき（ρ物 ＜ ρ液）は、水面に浮かんだときの沈む割合 ρ物/ρ液 も出す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8, P0 = 1.013e5;
const LQ = { water: { n: '水', r: 1000, c: 'rgba(80,160,230,0.35)' }, sea: { n: '海水', r: 1025, c: 'rgba(40,130,190,0.4)' }, oil: { n: '油', r: 800, c: 'rgba(220,180,60,0.35)' }, hg: { n: '水銀', r: 13600, c: 'rgba(160,170,180,0.6)' } };
const state = { l: 'water', h: 10, V: 1000, d: 2700 };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function arrow(x, y, dx, dy, col, w = 3) {
  const L = Math.hypot(dx, dy); if (L < 2) return;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
  const ux = dx / L, uy = dy / L; ctx.beginPath(); ctx.moveTo(x + dx + ux * 3, y + dy + uy * 3); ctx.lineTo(x + dx - ux * 9 - uy * 6, y + dy - uy * 9 + ux * 6); ctx.lineTo(x + dx - ux * 9 + uy * 6, y + dy - uy * 9 - ux * 6); ctx.closePath(); ctx.fill();
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = LQ[state.l], top = H * 0.12, Hm = 52, Y = (h) => top + (h / Hm) * (H - top - 10), hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e8f3fc'; ctx.fillRect(0, 0, W, top);
  ctx.fillStyle = L.c; ctx.fillRect(0, top, W, H - top);
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'left';
  for (let h = 0; h <= 50; h += 10) { ctx.fillRect(0, Y(h), 8, 1); ctx.fillText(`${h} m`, 10, Y(h) + 3); }
  // 気圧の目盛り（右）
  ctx.textAlign = 'right'; for (let h = 0; h <= 50; h += 10) ctx.fillText(hidden ? '' : `${fmt((P0 + L.r * g * h) / P0, 2)} 気圧`, W - 6, Y(h) + 3);
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('空気（大気圧 1 気圧）', 50, top - 8);
  // 物体（立方体）
  const a = Math.cbrt(state.V / 1e6), side = Math.max(24, Math.min(90, a * 400)), cx = W * 0.5;
  const floats = state.d < L.r, depthTop = state.h;
  const yTop = Y(depthTop), ySide = side;
  ctx.fillStyle = '#8a6b4a'; if (state.d > 5000) ctx.fillStyle = '#6b7684'; if (state.d < 1000) ctx.fillStyle = '#d9b98a';
  ctx.fillRect(cx - side / 2, yTop, side, ySide);
  ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${state.d} kg/m³`, cx, yTop + ySide / 2 + 4);
  const pT = P0 + L.r * g * state.h, pB = P0 + L.r * g * (state.h + a), Fs = 60 / (P0 + L.r * g * 55);
  arrow(cx, yTop - pT * Fs - 4, 0, pT * Fs, COLORS.main);
  arrow(cx, yTop + ySide + pB * Fs + 4, 0, -pB * Fs, COLORS.main);
  for (const sgn of [-1, 1]) arrow(cx + sgn * (side / 2 + 4 + 30), yTop + ySide / 2, -sgn * 30, 0, 'rgba(31,122,209,0.5)', 2);
  if (!hidden) {
    const F = L.r * (state.V / 1e6) * g, Wt = state.d * (state.V / 1e6) * g, s = 50 / Math.max(F, Wt);
    arrow(cx + side / 2 + 50, yTop + ySide / 2, 0, -F * s, COLORS.second, 4); ctx.fillStyle = COLORS.second; ctx.textAlign = 'left'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`浮力 ${fmt(F, 2)} N`, cx + side / 2 + 58, yTop + ySide / 2 - F * s);
    arrow(cx - side / 2 - 50, yTop + ySide / 2, 0, Wt * s, COLORS.red, 4); ctx.fillStyle = COLORS.red; ctx.textAlign = 'right'; ctx.fillText(`重力 ${fmt(Wt, 2)} N`, cx - side / 2 - 58, yTop + ySide / 2 + Wt * s);
  }
  void floats;
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = LQ[state.l], V = state.V / 1e6, a = Math.cbrt(V), p = P0 + L.r * g * state.h, F = L.r * V * g, Wt = state.d * V * g;
  document.querySelectorAll('#liqSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.l === state.l); b.disabled = lesson.lock && b.dataset.l !== state.l; });
  $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 1)} m`; $('vR').value = state.V; $('vV').textContent = `${fmt(state.V, 0)} cm³`; $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 0)} kg/m³`;
  $('vR').disabled = $('dR').disabled = lesson.lock;
  $('calc').innerHTML = `${L.n}の密度 ρ ＝ ${L.r} kg/m³<br>深さ ${fmt(state.h, 1)} m の圧力 p ＝ 1.013 × 10⁵ ＋ ${L.r} × 9.8 × ${fmt(state.h, 1)} ＝ <b></b><br>上下の面の圧力の差 × 面積 ＝ ρga × a² ＝ <span></span><br>重力 ＝ ${fmt(Wt, 3)} N → <i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(p, 0)} Pa（${fmt(p / P0, 3)} 気圧）`, hidden);
  hideable($('calc').querySelector('span'), `浮力 ρVg ＝ ${L.r} × ${fmt(V, 6)} × 9.8 ＝ ${fmt(F, 3)} N（${fmt(a * 100, 1)} cm 角の立方体）`, hidden);
  hideable($('calc').querySelector('i'), state.d < L.r ? `浮く（浮かんだとき ${fmt((state.d / L.r) * 100, 1)}％ が液体の中）` : Math.abs(state.d - L.r) < 1 ? '液体の中で止まる' : `しずむ（手で支えるには ${fmt(Wt - F, 3)} N）`, hidden);
  redraw();
}
document.querySelectorAll('#liqSeg button').forEach((b) => b.addEventListener('click', () => { state.l = b.dataset.l; update(); }));
for (const [id, k] of [['hR', 'h'], ['vR', 'V'], ['dR', 'd']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('pressure-air', (v, { entered }) => {
  if (entered) { if (LQ[v.liquid]) state.l = v.liquid; for (const [k, key] of [['depth', 'h'], ['density', 'd']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

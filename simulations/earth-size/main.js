'use strict';

/*
 * エラトステネスの地球の大きさ（地学基礎 (1) 地球の形と大きさ）
 * 周 ＝ きょり × 360 ÷ 角度。エラトステネス：5000 スタジア（約 925 km）、7.2°。日本：鹿児島（北緯 31.6°）と札幌（43.1°）の南北のきょり約 1280 km、角度 11.5°。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CASES = [[7.2, 925, 'シエネ', 'アレクサンドリア'], [11.5, 1280, '鹿児島', '札幌'], null];
const state = { c: 0, a: 7.2, d: 925 };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', C = CASES[state.c] || [state.a, state.d, 'A 地点', 'B 地点'];
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, R = Math.min(W * 0.32, H * 0.4), cx = W * 0.62, cy = H * 0.55, a = (state.a * Math.PI) / 180; ctx.clearRect(0, 0, W, H);
  // 太陽光（左から平行）
  ctx.strokeStyle = 'rgba(232,184,48,0.7)'; ctx.lineWidth = 2; for (let k = -3; k <= 3; k++) { const y = cy - R * 1.05 + k * 14; ctx.beginPath(); ctx.moveTo(10, y + R * 0.7); ctx.lineTo(cx - 10, y + R * 0.7); ctx.stroke(); }
  ctx.fillStyle = '#e8b830'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('太陽の光（平行）', 12, cy - R * 0.5);
  ctx.fillStyle = '#cfe3f3'; ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  // 地点：A は光の方向（左）を真上に、B は角度 a だけ上にずれる
  const pA = [cx - R, cy], pB = [cx - R * Math.cos(a), cy - R * Math.sin(a)];
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...pA); ctx.moveTo(cx, cy); ctx.lineTo(...pB); ctx.stroke(); ctx.setLineDash([]);
  // 棒
  const stick = (p, ang, len) => { ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(p[0] - Math.cos(ang) * len, p[1] - Math.sin(ang) * len); ctx.stroke(); };
  stick(pA, 0, 30); stick(pB, a, 30);
  // B のかげ
  const tip = [pB[0] - Math.cos(a) * 30, pB[1] - Math.sin(a) * 30]; ctx.strokeStyle = 'rgba(232,184,48,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tip[0] - 60, tip[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
  if (!hidden) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 30, Math.PI, Math.PI + a); ctx.stroke(); ctx.beginPath(); ctx.arc(tip[0], tip[1], 18, a, 0, true); ctx.stroke(); ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`${fmt(state.a, 1)}°`, cx - 70, cy - 12); ctx.fillText(`${fmt(state.a, 1)}°`, tip[0] + 18, tip[1] - 4); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(C[2], pA[0] - 34, pA[1] + 4); ctx.fillText(C[3], pB[0] - 34, pB[1] - 4);
  ctx.strokeStyle = '#2f9a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI + a); ctx.stroke(); ctx.fillStyle = '#2f9a4a'; ctx.textAlign = 'left'; ctx.fillText(`${state.d} km`, cx - R * Math.cos(a / 2) + 8, cy - R * Math.sin(a / 2));
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = (state.d * 360) / state.a;
  $('caseSel').value = state.c; $('caseSel').disabled = lesson.lock; $('aR').value = state.a; $('aV').textContent = `${fmt(state.a, 1)}°`; $('dR').value = state.d; $('dV').textContent = `${state.d} km`;
  $('calc').innerHTML = `地球の周の長さ ＝ きょり × 360 ÷ 角度<br>＝ <b></b><br>半径：<span></span><br>（本当の周は約 40000 km、半径 約 6400 km）`;
  hideable($('calc').querySelector('b'), `${state.d} × 360 ÷ ${fmt(state.a, 1)} ＝ ${fmt(L, 0)} km`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(L, 0)} ÷ 2π ＝ ${fmt(L / (2 * Math.PI), 0)} km`, hidden);
  redraw();
}
$('caseSel').addEventListener('change', (e) => { state.c = Number(e.target.value); const C = CASES[state.c]; if (C) { state.a = C[0]; state.d = C[1]; } update(); });
for (const [id, k] of [['aR', 'a'], ['dR', 'd']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.c = 2; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('earth-size', (v, { entered }) => {
  if (entered) { const c = Number(v.case); if (v.case !== null && v.case !== '' && v.case !== undefined && Number.isFinite(c)) { state.c = Math.max(0, Math.min(2, Math.round(c))); const C = CASES[state.c]; if (C) { state.a = C[0]; state.d = C[1]; } } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

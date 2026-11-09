'use strict';

/*
 * 車が止まるまでの距離。空走距離 ＝ v × 反応時間、制動距離 ＝ v² ÷ (2μg)（g ＝ 9.8 m/s²）を計算し、急ブレーキのようすをアニメーションする。路面の μ の目安（かわいた 0.7・雨 0.45・雪 0.2・氷 0.1）ごとに、速さと停止距離のグラフをかく。μ は教材用の目安。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const ROAD = { dry: ['かわいた道', 0.7], wet: ['雨の道', 0.45], snow: ['雪の道', 0.2], ice: ['こおった道', 0.1] };
const state = { v: 60, tr: 0.75, mu: 0.7, road: 'dry', anim: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const G = 9.8;
const calc = (v = state.v, mu = state.mu) => { const ms = v / 3.6, r = ms * state.tr, b = (ms * ms) / (2 * mu * G); return { ms, r, b, s: r + b }; };
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', h1 = H * 0.36, L = 20, R = W - 14, mxD = Math.max(80, C.s * 1.15), X = (d) => L + 30 + (d / mxD) * (R - L - 40);
  ctx.fillStyle = '#5b6672'; ctx.fillRect(L, h1 - 6, R - L, 12); ctx.strokeStyle = '#fff'; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(L, h1); ctx.lineTo(R, h1); ctx.stroke(); ctx.setLineDash([]);
  const A = state.anim, pos = A ? A.x : 0;
  if (!hide || A) { ctx.fillStyle = 'rgba(226,112,58,0.7)'; ctx.fillRect(X(0), h1 - 26, X(C.r) - X(0), 8); ctx.fillStyle = 'rgba(192,57,43,0.75)'; ctx.fillRect(X(C.r), h1 - 26, X(C.s) - X(C.r), 8); ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; if (!hide) { ctx.fillText(`空走 ${C.r.toFixed(1)} m`, (X(0) + X(C.r)) / 2, h1 - 30); ctx.fillText(`制動 ${C.b.toFixed(1)} m`, (X(C.r) + X(C.s)) / 2, h1 - 30); } }
  ctx.fillStyle = COLORS.main; ctx.fillRect(X(pos) - 30, h1 - 16, 30, 12); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(X(pos) - 24, h1 - 3, 3.5, 0, 7); ctx.arc(X(pos) - 6, h1 - 3, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; for (let d = 0; d <= mxD; d += mxD > 200 ? 50 : 20) ctx.fillText(`${d} m`, X(d), h1 + 18);
  if (A) { ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${A.t.toFixed(2)} 秒　${(A.v * 3.6).toFixed(0)} km/h　${A.phase}`, L, 14); }
  // グラフ
  const T2 = h1 + 34, B2 = H - 22, L2 = 50, mxS = calc(120, 0.1).s, Xv = (v) => L2 + ((v - 10) / 110) * (R - L2), Ys = (s) => B2 - (Math.min(s, mxS) / mxS) * (B2 - T2);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L2, T2); ctx.lineTo(L2, B2); ctx.lineTo(R, B2); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [0, 200, 400, 600].forEach((s) => s <= mxS && ctx.fillText(`${s} m`, L2 - 3, Ys(s) + 3)); ctx.textAlign = 'center'; [20, 40, 60, 80, 100, 120].forEach((v) => ctx.fillText(`${v} km/h`, Xv(v), H - 8));
  if (!hide) Object.entries(ROAD).forEach(([k, [n, mu]], i) => { const col = ['#23885b', COLORS.main, '#8e44ad', '#c0392b'][i]; ctx.strokeStyle = col; ctx.lineWidth = k === state.road ? 2.5 : 1.2; ctx.beginPath(); for (let v = 10; v <= 120; v += 2) { const s = calc(v, mu).s; if (v === 10) ctx.moveTo(Xv(v), Ys(s)); else ctx.lineTo(Xv(v), Ys(s)); } ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.fillText(n, R - 2, Ys(Math.min(mxS, calc(120, mu).s)) - 3); });
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(Xv(state.v), Ys(C.s), 5, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
const anim = loop((dt) => { const A = state.anim, C = calc(); if (!A) return false; const s = Math.min(0.05, dt / 1000) * 0.5; A.t += s; if (A.t < state.tr) { A.phase = '空走中（まだブレーキがきかない）'; A.x += A.v * s; } else { A.phase = 'ブレーキ中'; A.v = Math.max(0, A.v - state.mu * G * s); A.x += A.v * s; } if (A.v <= 0) { A.phase = '止まった'; A.x = C.s; redraw(); return false; } redraw(); });
function render() {
  const C = calc(), hide = lesson.answer !== 'show', C2 = calc(state.v * 2);
  $('vR').value = state.v; $('vV').textContent = `${state.v} km/h`; $('trR').value = state.tr; $('trV').textContent = `${state.tr.toFixed(2)} 秒`; $('muR').value = state.mu; $('muV').textContent = state.mu.toFixed(2);
  $('sR').textContent = hide ? '？' : `${C.r.toFixed(1)} m`; $('sB').textContent = hide ? '？' : `${C.b.toFixed(1)} m`; $('sS').textContent = hide ? '？' : `${C.s.toFixed(1)} m`;
  $('calc').innerHTML = hide ? '止まるまで何 m 進む？ 計算してから開こう。' : `${state.v} km/h ＝ ${state.v} ÷ 3.6 ＝ ${C.ms.toFixed(2)} m/秒<br>空走距離 ＝ ${C.ms.toFixed(2)} × ${state.tr.toFixed(2)} ＝ ${C.r.toFixed(1)} m<br>制動距離 ＝ ${C.ms.toFixed(2)}² ÷ (2 × ${state.mu.toFixed(2)} × 9.8) ＝ ${C.b.toFixed(1)} m<br>速さが 2 倍（${state.v * 2} km/h）なら、空走 ${C2.r.toFixed(1)} m（2 倍）・制動 ${C2.b.toFixed(1)} m（4 倍）`;
  redraw();
}
$('goBtn').addEventListener('click', () => { state.anim = { x: 0, v: state.v / 3.6, t: 0, phase: '' }; anim.start(); });
const setRoad = seg('roadSeg', (v) => { state.road = v; state.mu = ROAD[v][1]; state.anim = null; render(); });
[['v', 'vR'], ['tr', 'trR'], ['mu', 'muR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.anim = null; render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('car-braking', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); state.anim = null; if (v.road && ROAD[v.road]) { state.road = v.road; setRoad(v.road); } if (num(v.v)) state.v = num(v.v); if (num(v.tr)) state.tr = num(v.tr); }
  render();
});

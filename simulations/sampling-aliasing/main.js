'use strict';

/*
 * 標本化定理とエイリアシング。周波数 f の正弦波を fs で標本化し、点からシンク関数の補間（ホイッタカー・シャノンの式）で波を作り直す。見かけの周波数は |f − k×fs|（k は f÷fs に一番近い整数）で計算し、周波数のじくでの「折り返し」も示す。回るタイヤを fs コマ／秒で写したときの見かけの回り方も計算する。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { f: 3, fs: 10, orig: true, ang: 0, t: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const alias = () => { const k = Math.round(state.f / state.fs), a = state.f - k * state.fs; return { k, a, abs: Math.abs(a) }; };
const sinc = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', w1 = W * 0.68, T0 = 0, T1 = 2, top = 12, mid = H * 0.42, amp = H * 0.28, X = (t) => 30 + ((t - T0) / (T1 - T0)) * (w1 - 40), Y = (v) => mid - v * amp;
  ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(X(T0), mid); ctx.lineTo(X(T1), mid); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; [0, 0.5, 1, 1.5, 2].forEach((t) => ctx.fillText(`${t} 秒`, X(t), mid + amp + 14));
  if (state.orig) { ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= 1600; i++) { const t = T0 + (i / 1600) * (T1 - T0), y = Y(Math.sin(2 * Math.PI * state.f * t)); if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); } ctx.stroke(); }
  const n0 = Math.floor((T0 - 3) * state.fs), n1 = Math.ceil((T1 + 3) * state.fs), S = []; for (let n = n0; n <= n1; n++) S.push([n / state.fs, Math.sin(2 * Math.PI * state.f * (n / state.fs))]);
  if (!hide) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2.4; ctx.beginPath(); for (let i = 0; i <= 600; i++) { const t = T0 + (i / 600) * (T1 - T0); let v = 0; S.forEach(([tn, yn]) => { v += yn * sinc((t - tn) * state.fs); }); const y = Y(Math.max(-1.3, Math.min(1.3, v))); if (i) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); } ctx.stroke(); ctx.lineWidth = 1; }
  S.forEach(([t, v]) => { if (t < T0 - 1e-9 || t > T1 + 1e-9) return; ctx.strokeStyle = 'rgba(31,122,209,0.35)'; ctx.beginPath(); ctx.moveTo(X(t), mid); ctx.lineTo(X(t), Y(v)); ctx.stroke(); ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(X(t), Y(v), 4, 0, 7); ctx.fill(); });
  // 周波数のじく
  const fy = H - 22, FX = (f) => 30 + (f / 50) * (w1 - 40), A = alias();
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(FX(0), fy); ctx.lineTo(FX(50), fy); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; [0, 10, 20, 30, 40, 50].forEach((f) => ctx.fillText(`${f} Hz`, FX(f), fy + 13));
  ctx.fillStyle = 'rgba(35,136,91,0.15)'; ctx.fillRect(FX(0), fy - 12, FX(state.fs / 2) - FX(0), 12); ctx.strokeStyle = '#23885b'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(FX(state.fs / 2), fy - 16); ctx.lineTo(FX(state.fs / 2), fy); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#23885b'; ctx.textAlign = 'left'; ctx.fillText('正しく残せるはんい', FX(0) + 2, fy - 15);
  ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(FX(state.f), fy - 6, 5, 0, 7); ctx.fill(); if (!hide) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(FX(A.abs), fy - 6, 5, 0, 7); ctx.fill(); if (Math.abs(A.abs - state.f) > 0.01) { ctx.strokeStyle = COLORS.warm; ctx.beginPath(); ctx.moveTo(FX(state.f), fy - 10); ctx.quadraticCurveTo((FX(state.f) + FX(A.abs)) / 2, fy - 34, FX(A.abs), fy - 10); ctx.stroke(); } }
  // タイヤ
  const cx = w1 + (W - w1) / 2, cy = H * 0.42, R = Math.min(W - w1, H) * 0.32;
  ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, 7); ctx.fill();
  for (let k = 0; k < 1; k++) { const a = state.ang; ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 0.7, cy + Math.sin(a) * R * 0.7); ctx.stroke(); ctx.lineWidth = 1; }
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`1 秒に ${state.f} 回転`, cx, cy + R + 16); ctx.fillText(`カメラ ${state.fs} コマ／秒`, cx, cy + R + 30);
  if (!hide) { ctx.fillStyle = COLORS.warm; ctx.fillText(A.a === 0 ? '止まって見える' : `見かけ ${A.a > 0 ? '同じ向き' : '逆向き'} ${A.abs.toFixed(2)} 回転`, cx, cy + R + 44); }
}
const redraw = redrawer(draw);
let acc = 0;
const anim = loop((dt) => { acc += dt / 1000; const fr = 1 / state.fs; while (acc >= fr) { acc -= fr; state.t += fr; state.ang = 2 * Math.PI * state.f * state.t; } redraw(); });
function render() {
  const hide = lesson.answer !== 'show', A = alias(), ok = state.f < state.fs / 2;
  $('fR').value = state.f; $('fV').textContent = `${state.f} Hz`; $('sR').value = state.fs; $('sV').textContent = `${state.fs} 回`; $('origC').checked = state.orig;
  $('sN').textContent = `${(state.fs / 2).toFixed(2)} Hz`; $('sA').textContent = hide ? '？' : `${A.abs.toFixed(2)} Hz`; $('sOk').textContent = hide ? '？' : ok ? 'できる' : 'できない'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '測った点から作り直すと、どんな波になる？ 予想してから開こう。' : `ナイキスト周波数 ＝ ${state.fs} ÷ 2 ＝ ${(state.fs / 2).toFixed(2)} Hz<br>${ok ? `f ＝ ${state.f} Hz はそれより小さい → もとの波のまま` : `f ＝ ${state.f} Hz はそれ以上 → 見かけの周波数 ＝ |f − ${A.k} × fs| ＝ |${state.f} − ${(A.k * state.fs).toFixed(2)}| ＝ ${A.abs.toFixed(2)} Hz`}<br>正しく残すには、fs を ${(state.f * 2).toFixed(2)} 回より多くする`;
  redraw();
}
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); render(); });
$('sR').addEventListener('input', (e) => { state.fs = Number(e.target.value); render(); });
$('origC').addEventListener('change', (e) => { state.orig = e.target.checked; render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = 'タイヤを回す'; } else { anim.start(); $('playBtn').textContent = '止める'; } });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('sampling-aliasing', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.f)) state.f = num(v.f); if (num(v.fs)) state.fs = num(v.fs); if (v.orig) state.orig = v.orig === 'on'; }
  render();
});

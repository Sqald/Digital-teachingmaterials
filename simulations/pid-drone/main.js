'use strict';

/*
 * ドローンを安定させる（PID 制御）。質量 1 kg・重力 9.8・空気のていこうを入れて、0.01 秒ずつ高さの運動を本当に計算する。推力＝P×ずれ＋I×ずれの積分＋D×ずれの微分（0〜30 N に制限）。行きすぎ・落ち着くまでの時間（±2%）・最後のずれを数える。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['P だけ', 6, 0, 0], ['PD', 6, 0, 4], ['PID', 6, 2, 4], ['ゆれすぎ', 25, 6, 0], ['ゆっくり', 2, 0.5, 3]];
const DT = 0.01, TEND = 20, M = 1, G = 9.8, TARGET = 5;
const state = { p: 6, i: 0, d: 0, wind: false, t: 6, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function sim() {
  let h = 0, v = 0, I = 0, eOld = TARGET; const H = [], U = [];
  for (let k = 0; k <= TEND / DT; k++) { const t = k * DT, e = TARGET - h; I += e * DT; I = Math.max(-50, Math.min(50, I)); const de = (e - eOld) / DT; eOld = e; let u = state.p * e + state.i * I + state.d * de + (k === 0 ? 0 : 0); u = Math.max(0, Math.min(30, u)); const wind = state.wind && t >= 8 && t < 8.5 ? -15 : 0; const a = (u + wind) / M - G - 0.5 * v; v += a * DT; h += v * DT; if (h < 0) { h = 0; v = Math.max(0, v); } H.push(h); U.push(u); }
  const peak = Math.max(...H), over = Math.max(0, ((peak - TARGET) / TARGET) * 100); let settle = null; for (let k = H.length - 1; k >= 0; k--) if (Math.abs(H[k] - TARGET) > 0.1) { settle = (k + 1) * DT; break; }
  const end = H.slice(-200).reduce((a, b) => a + b, 0) / 200;
  return { H, U, over, settle: settle === null ? 0 : settle, err: TARGET - end };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show', k = Math.min(R.H.length - 1, Math.round(state.t / DT)), w1 = W * 0.18, maxH = 8;
  const Yd = (h) => H - 20 - (h / maxH) * (H - 40);
  ctx.fillStyle = '#eef4ea'; ctx.fillRect(0, H - 20, w1, 20); ctx.strokeStyle = COLORS.warm; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(4, Yd(TARGET)); ctx.lineTo(w1 - 4, Yd(TARGET)); ctx.stroke(); ctx.setLineDash([]);
  const dy = Yd(R.H[k]), dx = w1 / 2; ctx.fillStyle = '#1f2933'; ctx.fillRect(dx - 18, dy - 4, 36, 8); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx - 26, dy - 8); ctx.lineTo(dx - 8, dy - 8); ctx.moveTo(dx + 8, dy - 8); ctx.lineTo(dx + 26, dy - 8); ctx.stroke(); ctx.lineWidth = 1;
  const up = R.U[k] / 30; ctx.strokeStyle = 'rgba(31,122,209,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx, dy + 6); ctx.lineTo(dx, dy + 6 + up * 30); ctx.stroke(); ctx.lineWidth = 1;
  const L = w1 + 40, Rr = W - 10, T = 10, B = H * 0.68, X = (t) => L + (t / TEND) * (Rr - L), Y = (h) => B - (h / maxH) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(Rr, B); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [0, 2, 4, 6, 8].forEach((h) => ctx.fillText(`${h} m`, L - 4, Y(h) + 3)); ctx.textAlign = 'center'; [0, 5, 10, 15, 20].forEach((t) => ctx.fillText(`${t} 秒`, X(t), H - 4));
  ctx.strokeStyle = COLORS.warm; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(0), Y(TARGET)); ctx.lineTo(X(TEND), Y(TARGET)); ctx.stroke(); ctx.setLineDash([]);
  if (!hide) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.2; ctx.beginPath(); R.H.forEach((h, i) => { if (i % 2) return; if (i) ctx.lineTo(X(i * DT), Y(Math.min(maxH, h))); else ctx.moveTo(X(0), Y(h)); }); ctx.stroke(); ctx.lineWidth = 1;
    const U0 = B + 14, U1 = H - 16; ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); R.U.forEach((u, i) => { if (i % 2) return; const y = U1 - (u / 30) * (U1 - U0); if (i) ctx.lineTo(X(i * DT), y); else ctx.moveTo(X(0), y); }); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('力（0〜30 N）', L + 4, U0 - 2); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(state.t), T); ctx.lineTo(X(state.t), H - 14); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  state.res = sim(); const hide = lesson.answer !== 'show', R = state.res, k = Math.min(R.H.length - 1, Math.round(state.t / DT));
  [['p', 'pR', 'pV'], ['i', 'iR', 'iV'], ['d', 'dR', 'dV']].forEach(([key, r, v]) => { $(r).value = state[key]; $(v).textContent = state[key].toFixed(1); }); $('windC').checked = state.wind; $('tR').value = state.t; $('tV').textContent = `${state.t.toFixed(2)} 秒`;
  $('sO').textContent = hide ? '？' : `${R.over.toFixed(0)}%`; $('sS').textContent = hide ? '？' : R.settle >= TEND - 0.01 ? '落ち着かない' : `${R.settle.toFixed(1)} 秒`; $('sE').textContent = hide ? '？' : `${R.err.toFixed(2)} m`;
  $('sE').className = `v ${hide ? '' : Math.abs(R.err) < 0.05 ? 'good' : 'bad'}`;
  const e = TARGET - R.H[k];
  $('calc').innerHTML = hide ? '予想してから開こう。' : `${state.t.toFixed(2)} 秒のとき：高さ ${R.H[k].toFixed(2)} m、ずれ ${e.toFixed(2)} m<br>力 ＝ P ${state.p} × ずれ ＋ I ${state.i} × ずれの合計 ＋ D ${state.d} × ずれの変化 ＝ ${R.U[k].toFixed(1)} N<br>うかぶのに必要な力 ＝ 1 kg × 9.8 ＝ 9.8 N${state.i === 0 ? `<br>I なしで止まると、P × ずれ ＝ 9.8 なので、ずれ ＝ 9.8 ÷ ${state.p} ≒ ${(9.8 / Math.max(0.1, state.p)).toFixed(2)} m 残る` : ''}`;
  redraw();
}
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; [, state.p, state.i, state.d] = PRE[Number(b.dataset.p)]; render(); });
[['p', 'pR'], ['i', 'iR'], ['d', 'dR'], ['t', 'tR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('windC').addEventListener('change', (e) => { state.wind = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('pid-drone', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['p', 'i', 'd'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.wind) state.wind = v.wind === 'on'; }
  render();
});

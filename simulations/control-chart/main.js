'use strict';

/*
 * 管理図で異常を見つける。はじめの日数のデータから平均と標準偏差を計算して管理限界（平均 ± kσ）を決め、限界の外・7 回続けて片側（連）・6 回続けて増加か減少（傾向）を本当に判定する。お手本は、安定・途中から平均がずれる・だんだんずれる・1 回だけはずれる を正規乱数で作る。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const SC = { stable: ['安定している', () => 0], shift: ['21 日目から平均がずれる', (t) => (t >= 21 ? 2 : 0)], trend: ['20 日目からだんだんずれる', (t) => (t >= 20 ? (t - 20) * 0.35 : 0)], spike: ['1 回だけはずれる', (t) => (t === 25 ? 4.2 : 0)] };
const state = { sc: 'shift', seed: 3, base: 20, k: 3, run: true, tr: true, data: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen() { const R = rng(state.seed * 31 + 7); return Array.from({ length: 40 }, (_, t) => +(500 + 2 * (R.normal() + SC[state.sc][1](t + 1))).toFixed(1)); }
function analyze(D) {
  const b = D.slice(0, Math.min(state.base, D.length)), m = b.reduce((a, x) => a + x, 0) / b.length, sd = Math.sqrt(b.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, b.length - 1)), U = m + state.k * sd, Lw = m - state.k * sd, sig = [];
  D.forEach((x, i) => { if (x > U || x < Lw) sig.push([i, '限界の外']); });
  if (state.run) for (let i = 6; i < D.length; i++) { const s = D.slice(i - 6, i + 1); if (s.every((x) => x > m) || s.every((x) => x < m)) if (!sig.some(([j]) => j === i)) sig.push([i, '7 回続けて片側']); }
  if (state.tr) for (let i = 5; i < D.length; i++) { const s = D.slice(i - 5, i + 1); let up = true, dn = true; for (let k = 1; k < 6; k++) { if (!(s[k] > s[k - 1])) up = false; if (!(s[k] < s[k - 1])) dn = false; } if ((up || dn) && !sig.some(([j]) => j === i)) sig.push([i, `6 回続けて${up ? '上がる' : '下がる'}`]); }
  sig.sort((a, b) => a[0] - b[0]);
  return { m, sd, U, L: Lw, sig };
}
function draw() {
  const { ctx, W, H } = canvas(cv), D = state.data, A = analyze(D), hide = lesson.answer !== 'show', L = 46, R = W - 10, T = 10, B = H - 22, lo = Math.min(A.L, ...D) - A.sd, hi = Math.max(A.U, ...D) + A.sd, X = (i) => L + ((i + 0.5) / D.length) * (R - L), Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
  ctx.fillStyle = 'rgba(31,122,209,0.06)'; ctx.fillRect(L, T, X(Math.min(state.base, D.length) - 1) - L + (R - L) / D.length / 2, B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();
  [[A.U, '上方管理限界'], [A.L, '下方管理限界']].forEach(([v, t]) => { ctx.strokeStyle = '#c0392b'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#c0392b'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${t} ${v.toFixed(1)}`, R - 2, Y(v) - 3); });
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, Y(A.m)); ctx.lineTo(R, Y(A.m)); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText(`平均 ${A.m.toFixed(1)}`, R - 2, Y(A.m) - 3);
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.5; ctx.beginPath(); D.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)))); ctx.stroke(); ctx.lineWidth = 1;
  const sigSet = new Set(A.sig.map(([i]) => i)); D.forEach((v, i) => { const bad = !hide && sigSet.has(i); ctx.fillStyle = bad ? '#c0392b' : COLORS.main; ctx.beginPath(); ctx.arc(X(i), Y(v), bad ? 5 : 3, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; for (let i = 0; i < D.length; i += 5) ctx.fillText(`${i + 1}`, X(i), H - 8); ctx.textAlign = 'left'; ctx.fillText('青い部分のデータで限界を決めた', L + 4, T + 10);
}
const redraw = redrawer(draw);
function render() {
  const D = state.data, A = analyze(D), hide = lesson.answer !== 'show';
  $('bR').max = Math.max(5, D.length); $('bR').value = state.base; $('bV').textContent = `${Math.min(state.base, D.length)} 日`; $('kR').value = state.k; $('kV').textContent = `${state.k.toFixed(1)} σ`; $('runC').checked = state.run; $('trC').checked = state.tr;
  $('sL').textContent = `${A.L.toFixed(1)}〜${A.U.toFixed(1)}`; $('sN').textContent = hide ? '？' : `${A.sig.length} 個`; $('sF').textContent = hide ? '？' : A.sig.length ? `${A.sig[0][0] + 1} 日目` : 'なし'; $('sN').className = `v ${hide ? '' : A.sig.length ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? 'どこから異常だと思う？ 予想してから開こう。' : `はじめ ${Math.min(state.base, D.length)} 日の平均 ${A.m.toFixed(2)}、標準偏差 σ ＝ ${A.sd.toFixed(2)}<br>管理限界 ＝ ${A.m.toFixed(2)} ± ${state.k.toFixed(1)} × ${A.sd.toFixed(2)} ＝ ${A.L.toFixed(2)}〜${A.U.toFixed(2)}<br>${A.sig.slice(0, 6).map(([i, w]) => `${i + 1} 日目：${w}`).join('、') || '異常のサインなし'}${A.sig.length > 6 ? ' …' : ''}`;
  redraw();
}
$('scSel').innerHTML = Object.entries(SC).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; state.data = gen(); $('dIn').value = state.data.join(' '); render(); });
$('newBtn').addEventListener('click', () => { state.seed++; state.data = gen(); $('dIn').value = state.data.join(' '); render(); });
$('dBtn').addEventListener('click', () => { const D = $('dIn').value.split(/[\s,、，]+/).map(Number).filter(Number.isFinite); if (D.length >= 5) { state.data = D; state.base = Math.min(state.base, D.length); } render(); });
$('bR').addEventListener('input', (e) => { state.base = Math.round(Number(e.target.value)); render(); });
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); render(); });
$('runC').addEventListener('change', (e) => { state.run = e.target.checked; render(); });
$('trC').addEventListener('change', (e) => { state.tr = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
$('scSel').value = state.sc; state.data = gen(); $('dIn').value = state.data.join(' '); render();
window.Steps.init('control-chart', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.sc && SC[v.sc]) { state.sc = v.sc; $('scSel').value = v.sc; state.data = gen(); $('dIn').value = state.data.join(' '); } if (num(v.k)) state.k = num(v.k); }
  render();
});

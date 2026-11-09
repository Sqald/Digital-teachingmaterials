'use strict';

/*
 * 損益分岐点。値段・1 個の変動費・固定費から、売上 ＝ 値段 × 数、費用 ＝ 固定費 ＋ 変動費 × 数、利益 ＝ 売上 − 費用 を計算し、損益分岐点の数（固定費 ÷ 限界利益）と売上高（固定費 ÷ (1 − 変動費率)）、目標の利益に必要な数を出す。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { crepe: ['文化祭のクレープ', 400, 150, 50000, 20000, 300], app: ['スマホのアプリ', 300, 30, 900000, 300000, 2000], cafe: ['カフェのコーヒー', 500, 120, 600000, 100000, 1500] };
const state = { p: 400, v: 150, f: 50000, t: 20000, q: 300, max: 1000 };
const lesson = { answer: 'show' };
const cv = $('cv');
const yen = (v) => `${Math.round(v).toLocaleString()} 円`;
function calc() { const m = state.p - state.v, be = m > 0 ? state.f / m : Infinity, sales = state.p * state.q, cost = state.f + state.v * state.q, prof = sales - cost, tq = m > 0 ? (state.f + state.t) / m : Infinity, vr = state.v / state.p; return { m, be, sales, cost, prof, tq, vr, beS: m > 0 ? state.f / (1 - vr) : Infinity }; }
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', L = 64, R = W - 10, T = 10, B = H - 24, M = state.max, mx = Math.max(state.p * M, state.f + state.v * M) * 1.05, X = (q) => L + (q / M) * (R - L), Y = (v) => B - (v / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${Math.round(mx / 10000)} 万円`, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; [0, 0.25, 0.5, 0.75, 1].forEach((k) => ctx.fillText(Math.round(M * k), X(M * k), H - 8));
  if (Number.isFinite(C.be) && C.be <= M && !hide) { ctx.fillStyle = 'rgba(192,57,43,0.08)'; ctx.beginPath(); ctx.moveTo(X(0), Y(state.f)); ctx.lineTo(X(C.be), Y(state.p * C.be)); ctx.lineTo(X(0), Y(0)); ctx.fill(); ctx.fillStyle = 'rgba(35,136,91,0.10)'; ctx.beginPath(); ctx.moveTo(X(C.be), Y(state.p * C.be)); ctx.lineTo(X(M), Y(state.p * M)); ctx.lineTo(X(M), Y(state.f + state.v * M)); ctx.fill(); }
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(0), Y(state.f)); ctx.lineTo(X(M), Y(state.f)); ctx.stroke(); ctx.setLineDash([]);
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(X(0), Y(state.f)); ctx.lineTo(X(M), Y(state.f + state.v * M)); ctx.stroke(); ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(M), Y(state.p * M)); ctx.stroke(); ctx.lineWidth = 1;
  ctx.font = '700 11px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = COLORS.main; ctx.fillText('売上', X(M) - 4, Y(state.p * M) - 6); ctx.fillStyle = '#c0392b'; ctx.fillText('費用', X(M) - 4, Y(state.f + state.v * M) + 14); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.font = '10px sans-serif'; ctx.fillText('固定費', X(0) + 4, Y(state.f) - 4);
  if (Number.isFinite(C.be) && C.be <= M && !hide) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(C.be), Y(state.p * C.be), 6, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(state.q), T); ctx.lineTo(X(state.q), B); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  const C = calc(), hide = lesson.answer !== 'show';
  $('qR').max = state.max; $('qR').value = state.q; $('qV').textContent = `${state.q.toLocaleString()} 個`;
  [['p', 'pR', 'pV'], ['v', 'vR', 'vV'], ['f', 'fR', 'fV'], ['t', 'tR', 'tV']].forEach(([k, r, v]) => { $(r).value = state[k]; $(v).textContent = yen(state[k]); });
  $('sB').textContent = hide ? '？' : Number.isFinite(C.be) ? `${Math.ceil(C.be).toLocaleString()} 個` : 'なし'; $('sP').textContent = hide ? '？' : yen(C.prof); $('sP').className = `v ${hide ? '' : C.prof >= 0 ? 'good' : 'bad'}`; $('sT').textContent = hide ? '？' : Number.isFinite(C.tq) ? `${Math.ceil(C.tq).toLocaleString()} 個` : 'なし';
  $('calc').innerHTML = hide ? '損益分岐点を計算してから開こう。' : C.m <= 0 ? '値段が変動費以下なので、売るほど赤字。損益分岐点はない。' : `限界利益 ＝ ${state.p} − ${state.v} ＝ ${C.m} 円／個<br>損益分岐点 ＝ ${state.f.toLocaleString()} ÷ ${C.m} ＝ ${C.be.toFixed(1)} → ${Math.ceil(C.be)} 個（売上 ${yen(C.beS)}）<br>変動費率 ＝ ${state.v} ÷ ${state.p} ＝ ${C.vr.toFixed(3)}、損益分岐点売上高 ＝ ${state.f.toLocaleString()} ÷ (1 − ${C.vr.toFixed(3)}) ＝ ${yen(C.beS)}<br>${state.q} 個売ると：売上 ${yen(C.sales)} − 費用 ${yen(C.cost)} ＝ 利益 ${yen(C.prof)}<br>目標 ${yen(state.t)} には (${state.f.toLocaleString()} ＋ ${state.t.toLocaleString()}) ÷ ${C.m} ＝ ${Math.ceil(C.tq)} 個`;
  redraw();
}
function usePre(k) { const [, p, v, f, t, mx] = PRE[k]; Object.assign(state, { p, v, f, t, max: mx, q: Math.round(mx * 0.3) }); $('pR').max = Math.max(1000, p * 2); $('fR').max = Math.max(200000, f * 2); $('tR').max = Math.max(200000, t * 3); }
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { usePre(e.target.value); render(); });
[['q', 'qR'], ['p', 'pR'], ['v', 'vR'], ['f', 'fR'], ['t', 'tR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('break-even', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { usePre(v.pre); $('preSel').value = v.pre; } ['p', 'v', 'f', 'q'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); }
  render();
});

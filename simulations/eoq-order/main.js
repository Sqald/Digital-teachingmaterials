'use strict';

/*
 * 経済的発注量と発注点。1 年の需要 D・1 回の発注費用 S・1 個 1 年の保管費用 H から、年間の発注費用 (D/Q)S・保管費用 (Q/2)H・合計の曲線を描き、EOQ ＝ √(2DS/H) を計算する。発注点 ＝ 1 日の需要 × 調達期間 ＋ 安全在庫 で、在庫ののこぎりの形（届くまでの間も減る）を描く。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { D: 3600, S: 2000, H: 40, Q: 300, L: 5, ss: 20 };
const lesson = { answer: 'show' };
const cv = $('cv');
const yen = (v) => `${Math.round(v).toLocaleString()} 円`;
const cost = (Q) => ({ o: (state.D / Q) * state.S, h: (Q / 2) * state.H });
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', eoq = Math.sqrt((2 * state.D * state.S) / state.H), Qmax = Math.max(state.Q, eoq) * 2.2, L = 60, R = W - 10, T = 10, B = H * 0.55, X = (q) => L + (q / Qmax) * (R - L), mxC = cost(eoq).o * 4, Y = (v) => B - (v / mxC) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(yen(mxC), L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; ctx.fillText('1 回の注文量 Q →', (L + R) / 2, B + 12);
  const curve = (f, col, w) => { ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let i = 1; i <= 200; i++) { const q = (i / 200) * Qmax; if (i === 1) ctx.moveTo(X(q), Y(f(q))); else ctx.lineTo(X(q), Y(f(q))); } ctx.stroke(); ctx.lineWidth = 1; ctx.restore(); };
  curve((q) => cost(q).o, '#8e44ad', 1.5); curve((q) => cost(q).h, '#23885b', 1.5); curve((q) => cost(q).o + cost(q).h, COLORS.main, 2.5);
  ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#8e44ad'; ctx.fillText('発注費用', X(Qmax * 0.3), Y(cost(Qmax * 0.3).o) + 14); ctx.fillStyle = '#23885b'; ctx.fillText('保管費用', X(Qmax * 0.85), Y(cost(Qmax * 0.85).h) - 6); ctx.fillStyle = COLORS.main; ctx.fillText('合計', X(Qmax * 0.7), Y(cost(Qmax * 0.7).o + cost(Qmax * 0.7).h) - 6);
  if (!hide) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(eoq), Y(cost(eoq).o + cost(eoq).h), 6, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(state.Q), T); ctx.lineTo(X(state.Q), B); ctx.stroke(); ctx.setLineDash([]);
  // のこぎり
  const T2 = B + 26, B2 = H - 16, days = 365, d = state.D / days, rp = d * state.L + state.ss, top = state.Q + state.ss + d * 0, mxI = Math.max(top, rp) * 1.15, X2 = (t) => L + (t / days) * (R - L), Y2 = (v) => B2 - (Math.max(0, v) / mxI) * (B2 - T2);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T2); ctx.lineTo(L, B2); ctx.lineTo(R, B2); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText('在庫', L - 3, T2 + 8); ctx.textAlign = 'center'; ctx.fillText('1 年 →', (L + R) / 2, H - 2);
  let inv = state.Q + state.ss, pending = null; ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(X2(0), Y2(inv)); for (let t = 0; t <= days; t += 0.25) { inv -= d * 0.25; if (pending === null && inv <= rp) pending = t + state.L; if (pending !== null && t >= pending) { ctx.lineTo(X2(t), Y2(inv)); inv += state.Q; pending = null; } ctx.lineTo(X2(t), Y2(inv)); } ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = COLORS.warm; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(L, Y2(rp)); ctx.lineTo(R, Y2(rp)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.warm; ctx.textAlign = 'left'; ctx.fillText(`発注点 ${Math.ceil(rp)}`, L + 4, Y2(rp) - 3);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', eoq = Math.sqrt((2 * state.D * state.S) / state.H), c = cost(state.Q), ce = cost(eoq), d = state.D / 365, rp = d * state.L + state.ss;
  [['D', 'dR', 'dV', (v) => `${v.toLocaleString()} 個`], ['S', 'sR', 'sV', yen], ['H', 'hR', 'hV', yen], ['Q', 'qR', 'qV', (v) => `${v.toLocaleString()} 個`], ['L', 'lR', 'lV', (v) => `${v} 日`], ['ss', 'ssR', 'ssV', (v) => `${v} 個`]].forEach(([k, r, v, f]) => { $(r).value = state[k]; $(v).textContent = f(state[k]); });
  $('sE').textContent = hide ? '？' : `${eoq.toFixed(0)} 個`; $('sC').textContent = hide ? '？' : yen(c.o + c.h); $('sR2').textContent = hide ? '？' : `${Math.ceil(rp)} 個`;
  $('calc').innerHTML = hide ? 'EOQ と発注点を計算してから開こう。' : `EOQ ＝ √(2 × ${state.D} × ${state.S} ÷ ${state.H}) ＝ √${((2 * state.D * state.S) / state.H).toFixed(0)} ＝ ${eoq.toFixed(1)} 個<br>Q ＝ ${state.Q}：発注費用 ${state.D}÷${state.Q}×${state.S} ＝ ${yen(c.o)}、保管費用 ${state.Q}÷2×${state.H} ＝ ${yen(c.h)}、合計 ${yen(c.o + c.h)}（EOQ なら ${yen(ce.o + ce.h)}）<br>1 日に売れる数 ＝ ${state.D} ÷ 365 ＝ ${d.toFixed(2)}、発注点 ＝ ${d.toFixed(2)} × ${state.L} ＋ ${state.ss} ＝ ${rp.toFixed(1)} → ${Math.ceil(rp)} 個`;
  redraw();
}
[['D', 'dR'], ['S', 'sR'], ['H', 'hR'], ['Q', 'qR'], ['L', 'lR'], ['ss', 'ssR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('eoq-order', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['D', 'S', 'H', 'Q', 'L', 'ss'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); }
  render();
});

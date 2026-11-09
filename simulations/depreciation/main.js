'use strict';

/*
 * 減価償却。取得価額・耐用年数・残存価額（取得価額の %）から、定額法（毎年 (取得 − 残存) ÷ 年数）と定率法（期首帳簿価額 × 償却率、最後の年に残存価額まで調整）の年ごとの償却費・期末帳簿価額を本当に計算して表とグラフにする。定率法は、残りを均等にしたほうが大きくなったら均等に切りかえる（実際の制度の考え方を簡単にしたもの）。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { c: 500, n: 5, r: 10, k: 0.4, auto: true };
const lesson = { answer: 'show' };
const cv = $('cv');
function sched() {
  const res = (state.c * state.r) / 100, sl = [], db = []; let b = state.c;
  for (let y = 1; y <= state.n; y++) { const d = (state.c - res) / state.n; sl.push({ y, beg: state.c - d * (y - 1), dep: d, end: state.c - d * y }); }
  for (let y = 1; y <= state.n; y++) { let d = b * state.k; const even = (b - res) / (state.n - y + 1); if (even > d) d = even; if (y === state.n || b - d < res) d = b - res; db.push({ y, beg: b, dep: d, end: b - d }); b -= d; }
  return { sl, db, res };
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = sched(), hide = lesson.answer !== 'show', L = 54, R = W - 10, T = 10, B = H * 0.7, n = state.n, X = (y) => L + (y / n) * (R - L), Y = (v) => B - (v / state.c) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${state.c} 万`, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; for (let y = 0; y <= n; y += Math.max(1, Math.round(n / 10))) ctx.fillText(`${y} 年`, X(y), B + 12);
  if (S.res > 0) { ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(L, Y(S.res)); ctx.lineTo(R, Y(S.res)); ctx.stroke(); ctx.setLineDash([]); ctx.textAlign = 'left'; ctx.fillText('残存価額', L + 4, Y(S.res) - 3); }
  if (!hide) [[S.sl, COLORS.main], [S.db, COLORS.warm]].forEach(([rows, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(0), Y(state.c)); rows.forEach((r) => ctx.lineTo(X(r.y), Y(r.end))); ctx.stroke(); ctx.lineWidth = 1; rows.forEach((r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(r.y), Y(r.end), 3, 0, 7); ctx.fill(); }); });
  const B2 = H - 8, T2 = B + 22, mxD = Math.max(...S.sl.map((r) => r.dep), ...S.db.map((r) => r.dep)), bw = (R - L) / n / 2.6;
  if (!hide) S.sl.forEach((r, i) => { const h = (r.dep / mxD) * (B2 - T2), h2 = (S.db[i].dep / mxD) * (B2 - T2), x = X(r.y - 0.5); ctx.fillStyle = COLORS.main; ctx.fillRect(x - bw, B2 - h, bw, h); ctx.fillStyle = COLORS.warm; ctx.fillRect(x, B2 - h2, bw, h2); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('毎年の償却費', L, T2 - 4);
}
const redraw = redrawer(draw);
function render() {
  if (state.auto) state.k = Math.min(0.8, 2 / state.n);
  const S = sched(), hide = lesson.answer !== 'show', f = (v) => (+v.toFixed(1)).toLocaleString();
  $('cR').value = state.c; $('cV').textContent = `${state.c} 万円`; $('nR').value = state.n; $('nV').textContent = `${state.n} 年`; $('rR').value = state.r; $('rV').textContent = `${state.r}%`; $('kR').value = state.k; $('kV').textContent = state.k.toFixed(3); $('autoC').checked = state.auto;
  $('dp').innerHTML = `<tr><th>年</th><th>定額法 償却費</th><th>期末の価値</th><th>定率法 償却費</th><th>期末の価値</th></tr>${S.sl.map((r, i) => `<tr><td>${r.y}</td><td>${hide ? '？' : f(r.dep)}</td><td>${hide ? '？' : f(r.end)}</td><td>${hide ? '？' : f(S.db[i].dep)}</td><td>${hide ? '？' : f(S.db[i].end)}</td></tr>`).join('')}<tr><td>計</td><td>${hide ? '？' : f(S.sl.reduce((a, r) => a + r.dep, 0))}</td><td></td><td>${hide ? '？' : f(S.db.reduce((a, r) => a + r.dep, 0))}</td><td></td></tr>`;
  $('sS').textContent = hide ? '？' : `${f(S.sl[0].dep)} 万`; $('sD').textContent = hide ? '？' : `${f(S.db[0].dep)} 万`; const y3 = Math.min(3, state.n) - 1; $('sG').textContent = hide ? '？' : `${f(S.sl[y3].end - S.db[y3].end)} 万`;
  $('calc').innerHTML = hide ? '1 年目の償却費を計算してから開こう。' : `定額法 ＝ (${state.c} − ${f(S.res)}) ÷ ${state.n} ＝ ${f(S.sl[0].dep)} 万円（毎年）<br>定率法 1 年目 ＝ ${state.c} × ${state.k.toFixed(3)} ＝ ${f(S.db[0].dep)} 万円、2 年目 ＝ ${f(S.db[0].end)} × ${state.k.toFixed(3)} ＝ ${f(state.n > 1 ? S.db[1].dep : 0)} 万円<br>合計はどちらも ${f(state.c - S.res)} 万円（取得価額 − 残存価額）`;
  redraw();
}
[['c', 'cR'], ['n', 'nR'], ['r', 'rR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('kR').addEventListener('input', (e) => { state.k = Number(e.target.value); state.auto = false; render(); });
$('autoC').addEventListener('change', (e) => { state.auto = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('depreciation', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.c)) state.c = num(v.c); if (num(v.n)) state.n = num(v.n); if (num(v.r) !== null) state.r = num(v.r); if (num(v.k)) { state.k = num(v.k); state.auto = false; } }
  render();
});

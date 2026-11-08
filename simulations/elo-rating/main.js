'use strict';

/*
 * 強さのレーティング（イロレーティング）。期待値 E＝1/(1+10^((Rb−Ra)/400))、R'＝R＋K(S−E) で本当に更新する。自動の試合は、隠れた本当の強さどうしの期待値で勝敗を乱数で決める。選手は架空。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const P = [['ソラ', 1800], ['カイ', 1650], ['ミオ', 1500], ['リン', 1400], ['ユウ', 1250]], COL = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad', '#c0392b'];
const state = { r: P.map(() => 1500), hist: [P.map(() => 1500)], K: 32, a: 0, b: 1, last: null, showTrue: false, seed: 1, games: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const E = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / 400));
function play(a, b, s) {
  const ra = state.r[a], rb = state.r[b], ea = E(ra, rb), d = state.K * (s - ea);
  state.r[a] = ra + d; state.r[b] = rb - d; state.games++;
  state.last = { a, b, s, ra, rb, ea, d }; state.hist.push(state.r.slice());
}
function draw() {
  const { ctx, W, H } = canvas(cv), Hs = state.hist, n = Hs.length - 1, vals = Hs.flat(), lo = Math.min(1100, ...vals) - 20, hi = Math.max(1900, ...vals) + 20, L = 42, X = (i) => L + (i / Math.max(10, n)) * (W - L - 50), Y = (v) => 8 + ((hi - v) / (hi - lo)) * (H - 26);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let v = Math.ceil(lo / 100) * 100; v <= hi; v += 100) { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(W - 50, Y(v)); ctx.stroke(); ctx.fillText(v, L - 4, Y(v)); }
  P.forEach((p, k) => { ctx.strokeStyle = COL[k]; ctx.lineWidth = 2; ctx.beginPath(); Hs.forEach((h, i) => { if (i) ctx.lineTo(X(i), Y(h[k])); else ctx.moveTo(X(i), Y(h[k])); }); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COL[k]; ctx.textAlign = 'left'; ctx.fillText(p[0], W - 46, Y(Hs[n][k])); if (state.showTrue) { ctx.setLineDash([4, 4]); ctx.strokeStyle = COL[k]; ctx.beginPath(); ctx.moveTo(L, Y(p[1])); ctx.lineTo(W - 50, Y(p[1])); ctx.stroke(); ctx.setLineDash([]); } });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(`試合の数 ${n}`, (L + W - 50) / 2, H - 14);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  $('kR').value = state.K; $('kV').textContent = state.K; $('trueC').checked = state.showTrue;
  const order = P.map((p, k) => k).sort((x, y) => state.r[y] - state.r[x]);
  $('tb').innerHTML = `<tr><th>順位</th><th>選手</th><th class="num">レート</th>${state.showTrue ? '<th class="num">本当の強さ</th>' : ''}</tr>${order.map((k, i) => `<tr><td>${i + 1}</td><td style="color:${COL[k]};font-weight:700">${P[k][0]}</td><td class="num">${hide ? '？' : Math.round(state.r[k])}</td>${state.showTrue ? `<td class="num">${P[k][1]}</td>` : ''}</tr>`).join('')}`;
  const L = state.last;
  $('calc').innerHTML = !L ? '試合の結果を押そう。' : hide ? 'レートはどれだけ動く？ 予想してから開こう。' : `${P[L.a][0]}（${Math.round(L.ra)}）対 ${P[L.b][0]}（${Math.round(L.rb)}）<br>${P[L.a][0]}が勝つ見こみ ＝ 1 ÷ (1 ＋ 10<sup>(${Math.round(L.rb)} − ${Math.round(L.ra)}) ÷ 400</sup>) ＝ <b>${L.ea.toFixed(3)}</b><br>結果 ${L.s === 1 ? '勝ち（1）' : L.s === 0 ? '負け（0）' : '引き分け（0.5）'}<br>動く量 ＝ ${state.K} × (${L.s} − ${L.ea.toFixed(3)}) ＝ <b>${L.d >= 0 ? '+' : ''}${L.d.toFixed(1)}</b><br>${P[L.a][0]} ${Math.round(L.ra)} → ${Math.round(L.ra + L.d)}、${P[L.b][0]} ${Math.round(L.rb)} → ${Math.round(L.rb - L.d)}`;
  $('tbl2').innerHTML = [0, 100, 200, 400, 800].map((d) => `差 ${d}：強い方が勝つ確率 ${(E(1500 + d, 1500) * 100).toFixed(1)}%`).join('<br>');
  redraw();
}
const fill = () => { const o = P.map((p, k) => `<option value="${k}">${p[0]}</option>`).join(''); $('aSel').innerHTML = o; $('bSel').innerHTML = o; $('aSel').value = state.a; $('bSel').value = state.b; };
$('aSel').addEventListener('change', (e) => { state.a = Number(e.target.value); });
$('bSel').addEventListener('change', (e) => { state.b = Number(e.target.value); });
document.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { if (state.a === state.b) return; play(state.a, state.b, Number(b.dataset.r)); render(); }));
$('autoBtn').addEventListener('click', () => { const R = rng(1000 + state.seed++); for (let i = 0; i < 100; i++) { const a = R.int(5); let b = R.int(4); if (b >= a) b++; play(a, b, R() < E(P[a][1], P[b][1]) ? 1 : 0); } render(); });
$('resetBtn').addEventListener('click', () => { state.r = P.map(() => 1500); state.hist = [state.r.slice()]; state.last = null; state.games = 0; render(); });
$('kR').addEventListener('input', (e) => { state.K = Math.round(Number(e.target.value)); render(); });
$('trueC').addEventListener('change', (e) => { state.showTrue = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
fill(); render();
window.Steps.init('elo-rating', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.reset) $('resetBtn').click(); if (num(v.K)) state.K = num(v.K); if (v.showTrue) state.showTrue = v.showTrue === 'on'; if (num(v.auto)) { for (let i = 0; i < num(v.auto) / 100; i++) $('autoBtn').click(); } }
  render();
});

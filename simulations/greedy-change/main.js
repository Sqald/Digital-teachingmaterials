'use strict';

/*
 * 貪欲法とおつり。硬貨の組み合わせを自由に入れ、貪欲法（大きい硬貨から使えるだけ）と、動的計画法で求めた最少枚数を、1〜上限のすべての金額で本当に計算してくらべ、貪欲法が失敗する金額を全部さがす。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['日本', '1 5 10 50 100 500'], ['1・3・4', '1 3 4'], ['1・7・10', '1 7 10'], ['昔のイギリス風', '1 3 6 12 24 30'], ['アメリカ', '1 5 10 25']];
const state = { coins: [1, 5, 10, 50, 100, 500], a: 6, max: 999 };
const lesson = { answer: 'show' };
const cv = $('cv');
function greedy(a) { const out = []; let r = a; [...state.coins].sort((x, y) => y - x).forEach((c) => { while (r >= c) { out.push(c); r -= c; } }); return r ? null : out; }
function opt(M) { const dp = Array(M + 1).fill(Infinity), last = Array(M + 1).fill(0); dp[0] = 0; for (let a = 1; a <= M; a++) state.coins.forEach((c) => { if (c <= a && dp[a - c] + 1 < dp[a]) { dp[a] = dp[a - c] + 1; last[a] = c; } }); return { dp, last }; }
const parts = (O, a) => { const out = []; while (a > 0 && O.last[a]) { out.push(O.last[a]); a -= O.last[a]; } return out; };
const fmt = (arr) => { const m = new Map(); arr.forEach((c) => m.set(c, (m.get(c) || 0) + 1)); return [...m.entries()].sort((x, y) => y[0] - x[0]).map(([c, k]) => `${c} 円×${k}`).join('、'); };
let O = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', M = Math.min(state.max, 120), L = 30, R = W - 8, T = 10, B = H - 20, mxY = Math.max(4, ...Array.from({ length: M }, (_, i) => (greedy(i + 1) || []).length)), X = (a) => L + ((a - 0.5) / M) * (R - L), Y = (v) => B - (v / mxY) * (B - T), bw = (R - L) / M;
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${mxY} 枚`, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; [1, Math.round(M / 2), M].forEach((a) => ctx.fillText(`${a} 円`, X(a), H - 6));
  for (let a = 1; a <= M; a++) { const g = greedy(a), o = O.dp[a], fail = g && g.length > o; if (fail && !hide) { ctx.fillStyle = 'rgba(192,57,43,0.15)'; ctx.fillRect(X(a) - bw / 2, T, bw, B - T); } if (g) { ctx.fillStyle = a === state.a ? '#1f2933' : COLORS.main; ctx.fillRect(X(a) - bw * 0.35, Y(g.length), bw * 0.7, B - Y(g.length)); } if (!hide && Number.isFinite(o)) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(a), Y(o), Math.min(3, bw * 0.4 + 1), 0, 7); ctx.fill(); } }
  if (state.max > 120) { ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText('（グラフは 120 円まで）', R, T + 6); }
}
const redraw = redrawer(draw);
function render() {
  O = opt(state.max); const hide = lesson.answer !== 'show', g = greedy(state.a), o = O.dp[state.a], op = parts(O, state.a);
  if (document.activeElement !== $('cIn')) $('cIn').value = state.coins.join(' ');
  $('aR').value = state.a; $('aV').textContent = `${state.a} 円`;
  $('pay').innerHTML = `貪欲法：${g ? `${g.join(' ＋ ')}` : '払えない'}`;
  $('sG').textContent = g ? `${g.length} 枚` : '払えない'; $('sO').textContent = hide ? '？' : Number.isFinite(o) ? `${o} 枚` : '払えない';
  $('sG').className = `v ${hide || !g ? '' : g.length > o ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '一番少ない枚数を考えてから開こう。' : `貪欲法：${g ? fmt(g) : '—'}<br>一番少ない：${Number.isFinite(o) ? fmt(op) : '—'}<br>表の作り方：枚数[金額] ＝ 1 ＋ （枚数[金額 − 硬貨] の一番小さいもの）`;
  const fails = []; for (let a = 1; a <= state.max; a++) { const gg = greedy(a); if (gg && gg.length > O.dp[a]) fails.push(a); }
  $('sF').textContent = hide ? '？' : `${fails.length} 個`; $('sF').className = `v ${hide ? '' : fails.length ? 'bad' : 'good'}`;
  $('fails').innerHTML = hide ? '' : fails.length ? `1〜${state.max} 円で：${fails.slice(0, 30).join('、')}${fails.length > 30 ? ' …' : ''} 円` : `1〜${state.max} 円のどの金額でも、貪欲法が一番少ない枚数になる`;
  redraw();
}
function setCoins(s) { const c = [...new Set(String(s).split(/[\s,、]+/).map(Number).filter((x) => Number.isInteger(x) && x > 0 && x <= 1000))].sort((a, b) => a - b); if (c.length) state.coins = c; render(); }
$('cIn').addEventListener('change', (e) => setCoins(e.target.value));
$('preRow').innerHTML = PRE.map(([n, c]) => `<button class="btn" data-c="${c}">${n}</button>`).join('');
$('preRow').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) setCoins(b.dataset.c); });
$('aR').addEventListener('input', (e) => { state.a = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('greedy-change', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.coins) setCoins(v.coins); if (num(v.a)) state.a = Math.round(num(v.a)); }
  render();
});

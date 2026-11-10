'use strict';

/*
 * シンプソンのパラドックス。2 つのもの（A・B）× 2 つのグループの 成功数/人数 の表から、グループごとと全体の割合を計算する。
 *   結石の治療：Charig ら（1986, BMJ）の腎臓結石の治療の成績（A ＝ 開腹手術、B ＝ 経皮的腎砕石術、小さい石・大きい石）
 *   打率：デレク・ジーター と デビッド・ジャスティス の 1995・1996 年の安打/打数（Ross 2004 で知られる例）
 *   塾：架空の例
 * スライダーは、A の人数の合計を変えずに、むずかしい方のグループにいる割合を動かす（各グループの成功率はそのまま）。
 */
const { $, canvas, seg, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = {
  kidney: { what: '治療が成功した割合', A: '治療 A', B: '治療 B', g: ['小さい石', '大きい石'], d: [[81, 87, 192, 263], [234, 270, 55, 80]] },
  batting: { what: '打率（安打 ÷ 打数）', A: 'ジーター', B: 'ジャスティス', g: ['1995 年', '1996 年'], d: [[12, 48, 183, 582], [104, 411, 45, 140]] },
  school: { what: '合格した割合', A: '北塾', B: '南塾', g: ['ふつうの学校', '難しい学校'], d: [[45, 50, 63, 150], [70, 80, 8, 20]] },
};
const state = { pre: 'kidney', d: null, mix: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const load = (k) => { state.pre = k; state.d = PRE[k].d.map((r) => r.slice()); state.mix = null; };
function rows() { // 表の値（スライダーで A の人数の分け方を変えたもの）
  const d = state.d.map((r) => r.slice());
  if (state.mix !== null) { const [s1, n1, s2, n2] = d[0], N = n1 + n2, r1 = s1 / n1, r2 = s2 / n2, m2 = Math.round(N * state.mix), m1 = N - m2; d[0] = [Math.round(r1 * m1), m1, Math.round(r2 * m2), m2]; }
  return d;
}
const rate = (s, n) => (n ? s / n : 0);
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const hide = lesson.answer !== 'show', P = PRE[state.pre], d = rows(), groups = [P.g[0], P.g[1], '全体'], L = 46, R = W - 10, T = 24, B = H - 34, gw = (R - L) / 3;
  const vals = d.map(([s1, n1, s2, n2]) => [rate(s1, n1), rate(s2, n2), rate(s1 + s2, n1 + n2)]), ns = d.map(([, n1, , n2]) => [n1, n2, n1 + n2]);
  const lo = Math.max(0, Math.floor((Math.min(...vals.flat()) - 0.1) * 10) / 10), Y = (v) => B - ((v - lo) / (1 - lo)) * (B - T);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (let v = lo; v <= 1.0001; v += 0.1) { ctx.strokeStyle = '#eef0f3'; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke(); ctx.fillText(`${Math.round(v * 100)}%`, L - 4, Y(v)); }
  const maxN = Math.max(...ns.flat());
  groups.forEach((g, gi) => {
    const x0 = L + gi * gw; ctx.fillStyle = gi === 2 ? '#f6f1e7' : '#fff'; ctx.fillRect(x0 + 4, T, gw - 8, B - T);
    [0, 1].forEach((w) => { const v = vals[w][gi], x = x0 + gw * (w ? 0.62 : 0.38), bw = gw * 0.2, col = w ? COLORS.warm : COLORS.main; if (hide && gi === 2) return; ctx.fillStyle = col; ctx.fillRect(x - bw / 2, Y(v), bw, B - Y(v)); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = '700 11px sans-serif'; ctx.fillText(`${(v * 100).toFixed(1)}%`, x, Y(v) - 2); const r = 3 + 12 * Math.sqrt(ns[w][gi] / maxN); ctx.fillStyle = col; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(x, B - r - 2, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
    ctx.fillStyle = '#1f2933'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(g, x0 + gw / 2, B + 6);
    if (hide && gi === 2) { ctx.fillStyle = '#5b6672'; ctx.textBaseline = 'middle'; ctx.fillText('全体では？', x0 + gw / 2, (T + B) / 2); }
  });
  ctx.fillStyle = COLORS.main; ctx.fillRect(L, 4, 12, 10); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '11px sans-serif'; ctx.fillText(P.A, L + 16, 3); ctx.fillStyle = COLORS.warm; ctx.fillRect(L + 100, 4, 12, 10); ctx.fillStyle = '#1f2933'; ctx.fillText(P.B, L + 116, 3); ctx.textAlign = 'right'; ctx.fillText(P.what, R, 3);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', P = PRE[state.pre], d = rows(), pct = (s, n) => `${(rate(s, n) * 100).toFixed(1)}%`;
  const [a, b] = d, ga = [rate(a[0], a[1]), rate(a[2], a[3]), rate(a[0] + a[2], a[1] + a[3])], gb = [rate(b[0], b[1]), rate(b[2], b[3]), rate(b[0] + b[2], b[1] + b[3])];
  const win = (i) => (ga[i] > gb[i] ? 0 : ga[i] < gb[i] ? 1 : -1);
  $('tbl').innerHTML = `<tr><th></th><th colspan="2">${esc(P.g[0])}</th><th colspan="2">${esc(P.g[1])}</th><th>全体</th></tr><tr><th></th><th>成功/人数</th><th>割合</th><th>成功/人数</th><th>割合</th><th>割合</th></tr>${[0, 1].map((w) => `<tr><th>${esc(w ? P.B : P.A)}</th><td><input data-r="${w}" data-c="0" value="${d[w][0]}">/<input data-r="${w}" data-c="1" value="${d[w][1]}"></td><td class="${win(0) === w ? 'win' : ''}">${pct(d[w][0], d[w][1])}</td><td><input data-r="${w}" data-c="2" value="${d[w][2]}">/<input data-r="${w}" data-c="3" value="${d[w][3]}"></td><td class="${win(1) === w ? 'win' : ''}">${pct(d[w][2], d[w][3])}</td><td class="${!hide && win(2) === w ? 'win' : ''}">${hide ? '？' : pct(d[w][0] + d[w][2], d[w][1] + d[w][3])}</td></tr>`).join('')}`;
  const paradox = win(0) === win(1) && win(0) !== -1 && win(2) !== -1 && win(2) !== win(0);
  $('mixR').value = state.mix === null ? a[3] / (a[1] + a[3]) : state.mix; $('mixV').textContent = `${Math.round((state.mix === null ? a[3] / (a[1] + a[3]) : state.mix) * 100)}%`;
  $('stats').innerHTML = [[`${P.g[0]}でよいのは`, [P.A, P.B, '同じ'][win(0) < 0 ? 2 : win(0)]], [`${P.g[1]}でよいのは`, [P.A, P.B, '同じ'][win(1) < 0 ? 2 : win(1)]], ['全体でよいのは', hide ? '？' : [P.A, P.B, '同じ'][win(2) < 0 ? 2 : win(2)]], ['逆転', hide ? '？' : paradox ? '起きている' : '起きていない']].map(([k, v]) => `<div class="stat"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('');
  const share = (r) => r[3] / (r[1] + r[3]);
  $('calc').innerHTML = hide ? '全部まとめると、どちらがよく見えると思う？' : `${esc(P.A)} の全体 ＝ (${a[0]} ＋ ${a[2]}) ÷ (${a[1]} ＋ ${a[3]}) ＝ ${pct(a[0] + a[2], a[1] + a[3])}<br>＝ ${pct(a[0], a[1])} × ${(1 - share(a)).toFixed(2)} ＋ ${pct(a[2], a[3])} × ${share(a).toFixed(2)}（人数の重みつき平均）<br>${esc(P.B)} の全体 ＝ ${pct(b[0], b[1])} × ${(1 - share(b)).toFixed(2)} ＋ ${pct(b[2], b[3])} × ${share(b).toFixed(2)} ＝ ${pct(b[0] + b[2], b[1] + b[3])}<br>${esc(P.g[1])}の人の割合が ${esc(P.A)} は ${Math.round(share(a) * 100)}%、${esc(P.B)} は ${Math.round(share(b) * 100)}%。${paradox ? 'この差が逆転を生んでいる。' : ''}`;
  redraw();
}
$('tbl').addEventListener('change', (e) => { const t = e.target; if (t.tagName !== 'INPUT') return; const v = Math.max(0, Math.round(Number(t.value) || 0)); state.d = rows(); state.mix = null; state.d[Number(t.dataset.r)][Number(t.dataset.c)] = v; render(); });
$('mixR').addEventListener('input', (e) => { state.mix = Number(e.target.value); render(); });
$('mixBtn').addEventListener('click', () => { state.mix = null; render(); });
const setPre = seg('preSeg', (v) => { load(v); render(); });
new ResizeObserver(redraw).observe(cv);
load('kidney'); render();
window.Steps.init('simpson-paradox', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (PRE[v.pre]) { load(v.pre); setPre(v.pre); } if (num(v.mix) !== null) state.mix = num(v.mix); }
  render();
});

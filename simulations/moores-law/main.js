'use strict';

/*
 * ムーアの法則と指数的な成長（情報Ⅱ (1)）
 * CPU のトランジスタ数は公表されているおよその値。対数をとった最小二乗法で 2 倍になる年数を求める。
 */
const { $, canvas, chart, seg, range, num, big, duration } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const CPU = [[1971, 2300, '4004'], [1974, 6000, '8080'], [1978, 29000, '8086'], [1982, 134000, '80286'], [1985, 275000, '80386'], [1989, 1180000, '80486'], [1993, 3100000, 'Pentium'], [1999, 9500000, 'Pentium III'], [2000, 42000000, 'Pentium 4'], [2006, 291000000, 'Core 2 Duo'], [2012, 1400000000, 'Core i7（第 3 世代）'], [2017, 19200000000, 'Epyc'], [2020, 16000000000, 'Apple M1'], [2022, 114000000000, 'Apple M1 Ultra'], [2023, 134000000000, 'Apple M2 Ultra']];
const state = { d: 2, y: 50, axis: 'lin', pts: true, fold: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function draw() {
  const { ctx, W, H } = canvas(cv), hidden = lesson.answer !== 'show', f = (t) => 2300 * 2 ** ((t - 1971) / state.d), L = [];
  for (let t = 1971; t <= 2025; t += 0.5) L.push([t, f(t)]);
  const ymax = Math.max(2e11, Math.min(1e15, f(2025))), log = state.axis === 'log';
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [1970, 2025], xTicks: 10, y: log ? [1000, Math.max(1e12, ymax)] : [0, ymax], log, logStep: 1, xFmt: (v) => String(Math.round(v)), yFmt: (v) => big(v), xLabel: '年', yLabel: 'トランジスタの数', padL: 78, series: hidden ? [] : [{ data: L, color: COLORS.main }] });
  if (state.pts) { CPU.forEach(([t, n, name], i) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(c.X(t), c.Y(n), 4, 0, 7); ctx.fill(); if (log && i % 3 === 0) { ctx.fillStyle = COLORS.soft; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(name, c.X(t) + 6, c.Y(n) + 3); } }); }
}
const redraw = redrawer(draw);
function update() {
  $('dR').value = state.d; $('dV').textContent = `${state.d} 年`; $('yR').value = state.y; $('yV').textContent = `${state.y} 年`; $('ptChk').checked = state.pts;
  const n = state.y / state.d, r = 2 ** n, hidden = lesson.answer !== 'show';
  $('calc').innerHTML = `倍率 ＝ 2<sup>(${state.y} ÷ ${state.d})</sup> ＝ 2<sup>${n.toFixed(1)}</sup> ＝ <b id="cR"></b> 倍<br><span class="note">直線でふえるなら（1 回に 1 ふえる）、${n.toFixed(1)} 回で ${(1 + n).toFixed(1)} 倍にしかならない。</span>`;
  hideable($('cR'), big(r), hidden); hideable($('ratio'), `${big(r)} 倍`, hidden);
  hideable($('time'), `今なら ${duration(1 / r)}`, hidden);
  const th = 0.1 * 2 ** state.fold, thick = th < 10 ? `${th.toFixed(1)} mm` : th < 1000 ? `${(th / 10).toFixed(1)} cm` : th < 1e6 ? `${big(th / 1000)} m` : `${big(th / 1e6)} km`;
  const cmp = th < 2e3 ? '手で持てる' : th < 3.776e6 ? '富士山より低い' : th < 3.84e11 ? '富士山より高い！' : '月までのきょり（38 万 km）をこえた！';
  $('fold').innerHTML = `${state.fold} 回折ると 0.1 mm × 2<sup>${state.fold}</sup> ＝ <b>${thick}</b><br><span class="note">${cmp}（紙の話として計算したもの。実際に折れるのは 10 回くらいまで）</span>`;
  redraw();
}
const setA = seg('axisSeg', (v) => { state.axis = v; update(); });
range('dR', (v) => { state.d = v; update(); });
range('yR', (v) => { state.y = Math.round(v); update(); });
$('ptChk').addEventListener('change', (e) => { state.pts = e.target.checked; update(); });
$('fitBtn').addEventListener('click', () => { const xs = CPU.map((p) => p[0]), ys = CPU.map((p) => Math.log2(p[1])), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length; let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; }); state.d = Math.round((sxx / sxy) * 10) / 10; update(); });
$('foldBtn').addEventListener('click', () => { state.fold = Math.min(60, state.fold + 1); update(); });
$('fold10').addEventListener('click', () => { state.fold = Math.min(60, state.fold + 10); update(); });
$('foldReset').addEventListener('click', () => { state.fold = 0; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('moores-law', (v, { entered }) => {
  if (entered) { if (num(v.d)) state.d = num(v.d); if (num(v.y)) state.y = num(v.y); if (v.axis) { state.axis = v.axis; setA(v.axis); } if (v.pts) state.pts = v.pts === 'on'; state.fold = 0; }
  lesson.answer = v.answer;
  update();
});

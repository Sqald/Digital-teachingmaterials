'use strict';

/*
 * CPU の性能計算。命令の種類ごとの割合（%）と、CPU A・B それぞれの CPI から、平均 CPI ＝ Σ割合×CPI、MIPS ＝ 周波数(MHz) ÷ 平均 CPI、実行時間 ＝ 命令数 × 平均 CPI ÷ 周波数 を本当に計算する。割合の合計が 100% でないときは知らせる。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer } = window.Plot;
const COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f', '#5b6672'];
const PRE = {
  exam: ['試験によく出る形', [['演算', 50, 4, 4], ['メモリの読み書き', 30, 8, 8], ['分岐', 20, 5, 5]], 1, 1, 100],
  vs: ['クロックが速いのにおそい？', [['演算', 50, 1, 3], ['メモリの読み書き', 30, 4, 7], ['分岐', 20, 2, 4]], 1.5, 3, 500],
  game: ['ゲーム風（演算が多い）', [['整数の演算', 40, 1, 1], ['小数の演算', 30, 6, 2], ['メモリ', 20, 3, 4], ['分岐', 10, 2, 2]], 2, 2, 800],
};
const state = { mix: PRE.vs[1].map((r) => r.slice()), fa: 1.5, fb: 3, n: 500 };
const lesson = { answer: 'show' };
const cv = $('cv');
function calc() { const tot = state.mix.reduce((a, r) => a + r[1], 0), cpiA = state.mix.reduce((a, r) => a + (r[1] / 100) * r[2], 0), cpiB = state.mix.reduce((a, r) => a + (r[1] / 100) * r[3], 0), mA = (state.fa * 1000) / cpiA, mB = (state.fb * 1000) / cpiB, tA = (state.n * 1e6 * cpiA) / (state.fa * 1e9), tB = (state.n * 1e6 * cpiB) / (state.fb * 1e9); return { tot, cpiA, cpiB, mA, mB, tA, tB }; }
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', mx = Math.max(C.cpiA, C.cpiB, 1) * 1.15, L = 90, R = W - 20, bh = (H - 40) / 2.6, X = (v) => L + (v / mx) * (R - L);
  [['CPU A', 2, C.cpiA], ['CPU B', 3, C.cpiB]].forEach(([nm, col, tot], i) => { const y = 14 + i * (bh + 14); ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(nm, L - 8, y + bh / 2 + 4); let x0 = 0; state.mix.forEach((r, k) => { const v = (r[1] / 100) * r[col]; ctx.fillStyle = COL[k % COL.length]; ctx.fillRect(X(x0), y, X(x0 + v) - X(x0), bh); if (!hide && X(x0 + v) - X(x0) > 28) { ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v.toFixed(2), (X(x0) + X(x0 + v)) / 2, y + bh / 2 + 4); } x0 += v; }); if (!hide) { ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`CPI ${tot.toFixed(2)}`, X(x0) + 6, y + bh / 2 + 4); } });
  ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; let lx = L; state.mix.forEach((r, k) => { ctx.fillStyle = COL[k % COL.length]; ctx.fillRect(lx, H - 14, 10, 10); ctx.fillStyle = '#1f2933'; ctx.fillText(r[0], lx + 13, H - 5); lx += ctx.measureText(r[0]).width + 30; });
}
const redraw = redrawer(draw);
function render() {
  const C = calc(), hide = lesson.answer !== 'show', f = (v, d = 2) => (+v.toFixed(d)).toLocaleString();
  if (!document.activeElement?.closest?.('#mix')) $('mix').innerHTML = `<tr><th>命令の種類</th><th>割合 %</th><th>CPI（A）</th><th>CPI（B）</th></tr>${state.mix.map((r, i) => `<tr><td><input class="text" data-i="${i}" data-f="0" value="${esc(r[0])}" style="width:8em"></td>${[1, 2, 3].map((f2) => `<td><input class="text mono" type="number" min="0" step="0.5" data-i="${i}" data-f="${f2}" value="${r[f2]}"></td>`).join('')}</tr>`).join('')}<tr><td>合計</td><td class="mono" id="totCell">${C.tot}%</td><td></td><td></td></tr>`;
  else $('totCell').textContent = `${C.tot}%`;
  $('faR').value = state.fa; $('faV').textContent = `${state.fa} GHz`; $('fbR').value = state.fb; $('fbV').textContent = `${state.fb} GHz`; $('nR').value = state.n; $('nV').textContent = `${state.n} 百万`;
  $('sC').textContent = hide ? '？' : `${f(C.cpiA)} ／ ${f(C.cpiB)}`; $('sM').textContent = hide ? '？' : `${f(C.mA, 0)} ／ ${f(C.mB, 0)}`; $('sT').textContent = hide ? '？' : `${f(C.tA, 3)} ／ ${f(C.tB, 3)} 秒`;
  $('calc').innerHTML = hide ? '計算してから開こう。' : `${C.tot !== 100 ? `<span style="color:#c0392b">割合の合計が ${C.tot}%（100% にしよう）</span><br>` : ''}平均 CPI（A）＝ ${state.mix.map((r) => `${(r[1] / 100).toFixed(2)}×${r[2]}`).join(' ＋ ')} ＝ ${f(C.cpiA)}<br>MIPS（A）＝ ${state.fa * 1000} MHz ÷ ${f(C.cpiA)} ＝ ${f(C.mA, 1)}<br>1 クロック（A）＝ 1 ÷ ${state.fa} GHz ＝ ${f(1 / state.fa, 3)} ns、1 命令の平均 ＝ ${f(C.cpiA / state.fa, 3)} ns<br>実行時間 ＝ 命令数 × CPI ÷ 周波数 → A ${f(C.tA, 3)} 秒、B ${f(C.tB, 3)} 秒 → <b>${C.tA < C.tB ? 'A' : C.tA > C.tB ? 'B' : 'どちらも同じ'}</b>${C.tA !== C.tB ? ` が ${f(Math.max(C.tA, C.tB) / Math.min(C.tA, C.tB))} 倍速い` : ''}`;
  redraw();
}
$('mix').addEventListener('input', (e) => { const el = e.target, i = Number(el.dataset.i), f = Number(el.dataset.f); if (Number.isNaN(i)) return; state.mix[i][f] = f ? Math.max(0, num(el.value) ?? 0) : el.value; render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; state.mix = p[1].map((r) => r.slice()); state.fa = p[2]; state.fb = p[3]; state.n = p[4]; render(); });
[['fa', 'faR'], ['fb', 'fbR'], ['n', 'nR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
$('preSel').value = 'vs'; render();
window.Steps.init('cpu-performance', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { const p = PRE[v.pre]; state.mix = p[1].map((r) => r.slice()); state.fa = p[2]; state.fb = p[3]; state.n = p[4]; $('preSel').value = v.pre; } if (num(v.fa)) state.fa = num(v.fa); if (num(v.fb)) state.fb = num(v.fb); }
  render();
});

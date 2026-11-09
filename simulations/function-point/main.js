'use strict';

/*
 * ファンクションポイント法。5 種類の機能（外部入力・外部出力・外部照会・内部論理ファイル・外部インタフェースファイル）× むずかしさ 3 段階の数に、IFPUG の標準の重み（3/4/6、4/5/7、3/4/6、7/10/15、5/7/10）をかけて未調整 FP を計算し、調整係数と生産性から調整後 FP と工数を出す。
 */
const { $, canvas, num } = window.Kit;
const { redrawer } = window.Plot;
const TYPES = [['外部入力（EI）', '本を登録する・返す', [3, 4, 6]], ['外部出力（EO）', '延滞の一覧を印刷', [4, 5, 7]], ['外部照会（EQ）', '本を検索して表示', [3, 4, 6]], ['内部論理ファイル（ILF）', '本・利用者・貸出の記録', [7, 10, 15]], ['外部インタフェースファイル（EIF）', '学校の生徒名簿', [5, 7, 10]]];
const COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f'];
const PRE = { lib: ['図書館の貸し出し', [[2, 2, 0], [1, 1, 0], [2, 0, 0], [2, 1, 0], [1, 0, 0]], 1, 10], shop: ['ネットショップ', [[3, 3, 2], [2, 3, 1], [3, 2, 1], [2, 3, 1], [1, 2, 0]], 1.1, 12], small: ['小さい（アンケート）', [[1, 0, 0], [1, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]], 0.9, 10] };
const state = { c: PRE.lib[1].map((r) => r.slice()), vaf: 1, prod: 10 };
const lesson = { answer: 'show' };
const cv = $('cv');
function calc() { const per = TYPES.map((t, i) => state.c[i].reduce((a, n, j) => a + n * t[2][j], 0)), U = per.reduce((a, b) => a + b, 0), A = U * state.vaf; return { per, U, A, E: A / state.prod }; }
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', L = 10, R = W - 10, y = H / 2 - 16, h = 32, X = (v) => L + (v / Math.max(1, C.U)) * (R - L);
  let x0 = 0; C.per.forEach((v, i) => { if (!v) return; ctx.fillStyle = COL[i]; ctx.fillRect(X(x0), y, X(x0 + v) - X(x0), h); if (!hide && X(x0 + v) - X(x0) > 26) { ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v, (X(x0) + X(x0 + v)) / 2, y + 21); } x0 += v; });
  ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; let lx = L; TYPES.forEach((t, i) => { ctx.fillStyle = COL[i]; ctx.fillRect(lx, y + h + 10, 10, 10); ctx.fillStyle = '#1f2933'; const n = t[0].replace(/（.*）/, ''); ctx.fillText(n, lx + 13, y + h + 19); lx += ctx.measureText(n).width + 28; });
}
const redraw = redrawer(draw);
function render() {
  const C = calc(), hide = lesson.answer !== 'show';
  if (!document.activeElement?.closest?.('#fp')) $('fp').innerHTML = `<tr><th>機能の種類（例）</th><th>やさしい</th><th>ふつう</th><th>むずかしい</th><th>FP</th></tr>${TYPES.map((t, i) => `<tr><td style="text-align:left"><b style="color:${COL[i]}">${t[0]}</b><br><small>${t[1]}</small></td>${[0, 1, 2].map((j) => `<td><input class="text mono" type="number" min="0" data-i="${i}" data-j="${j}" value="${state.c[i][j]}" aria-label="${t[0]} ${['やさしい', 'ふつう', 'むずかしい'][j]}"><br><small>×${t[2][j]}</small></td>`).join('')}<td class="mono" data-fp="${i}">${hide ? '？' : C.per[i]}</td></tr>`).join('')}`;
  else C.per.forEach((v, i) => { const c = document.querySelector(`[data-fp="${i}"]`); if (c) c.textContent = hide ? '？' : v; });
  $('vafR').value = state.vaf; $('vafV').textContent = state.vaf.toFixed(2); $('prodR').value = state.prod; $('prodV').textContent = `${state.prod} FP`;
  $('sU').textContent = hide ? '？' : `${C.U} FP`; $('sA').textContent = hide ? '？' : `${C.A.toFixed(1)} FP`; $('sE').textContent = hide ? '？' : `${C.E.toFixed(1)} 人月`;
  $('calc').innerHTML = hide ? '計算してから開こう。' : `未調整 FP ＝ ${TYPES.map((t, i) => state.c[i].map((n, j) => (n ? `${n}×${t[2][j]}` : '')).filter(Boolean).join('＋')).filter(Boolean).join(' ＋ ')} ＝ ${C.U}<br>調整後 FP ＝ ${C.U} × ${state.vaf.toFixed(2)} ＝ ${C.A.toFixed(1)}<br>工数 ＝ ${C.A.toFixed(1)} ÷ ${state.prod} ＝ ${C.E.toFixed(1)} 人月（${Math.ceil(C.E / 3)} 人なら約 ${(C.E / Math.max(1, Math.ceil(C.E / 3))).toFixed(1)} か月）`;
  redraw();
}
$('fp').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; state.c[Number(el.dataset.i)][Number(el.dataset.j)] = Math.max(0, Math.round(num(el.value) ?? 0)); render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; state.c = p[1].map((r) => r.slice()); state.vaf = p[2]; state.prod = p[3]; render(); });
$('vafR').addEventListener('input', (e) => { state.vaf = Number(e.target.value); render(); });
$('prodR').addEventListener('input', (e) => { state.prod = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('function-point', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { const p = PRE[v.pre]; state.c = p[1].map((r) => r.slice()); state.vaf = p[2]; state.prod = p[3]; $('preSel').value = v.pre; } if (num(v.vaf)) state.vaf = num(v.vaf); if (num(v.prod)) state.prod = num(v.prod); }
  render();
});

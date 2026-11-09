'use strict';

/*
 * 将来が読めないときの決め方。選択肢 × 状態の利得の表から、マクシミン・マクシマックス・ハーヴィッツ（楽観係数 α）・ミニマックス・リグレット・ラプラス（等確率の平均）・期待値（確率を指定、合計 1 に正規化）でそれぞれ選ばれる選択肢を本当に計算する。表の値は自由に変えられる。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer } = window.Plot;
const PRE = { fes: ['文化祭の出し物（売上の見こみ・万円）', ['晴れ', 'くもり', '雨'], [['屋台', 9, 5, 1], ['劇', 5, 5, 4], ['喫茶', 7, 6, 3]], [0.5, 0.3, 0.2]], invest: ['お金の使い道（1 年後の増え方・万円）', ['好景気', 'ふつう', '不景気'], [['株', 30, 5, -20], ['債券', 8, 6, 4], ['預金', 1, 1, 1]], [0.3, 0.5, 0.2]] };
const COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f'];
const state = { st: [], alts: [], p: [], al: 0.5 };
const lesson = { answer: 'show' };
const cv = $('cv');
function usePre(k) { const [, st, alts, p] = PRE[k]; state.st = st.slice(); state.alts = alts.map((a) => a.slice()); state.p = p.slice(); }
function decide() {
  const A = state.alts, n = state.st.length, val = (a) => a.slice(1, n + 1), argmax = (arr) => arr.indexOf(Math.max(...arr)), argmin = (arr) => arr.indexOf(Math.min(...arr));
  const mins = A.map((a) => Math.min(...val(a))), maxs = A.map((a) => Math.max(...val(a))), hur = A.map((a, i) => state.al * maxs[i] + (1 - state.al) * mins[i]);
  const best = Array.from({ length: n }, (_, j) => Math.max(...A.map((a) => a[j + 1]))), reg = A.map((a) => val(a).map((v, j) => best[j] - v)), maxReg = reg.map((r) => Math.max(...r));
  const ps = state.p.reduce((s, x) => s + x, 0) || 1, pn = state.p.map((x) => x / ps), ev = A.map((a) => val(a).reduce((s, v, j) => s + v * pn[j], 0)), lap = A.map((a) => val(a).reduce((s, v) => s + v, 0) / n);
  return { rules: [['マクシミン（一番悪い場合の中で一番よい）', argmax(mins), mins, '最悪'], ['マクシマックス（一番よい場合の中で一番よい）', argmax(maxs), maxs, '最良'], [`ハーヴィッツ（α ＝ ${state.al.toFixed(2)}）`, argmax(hur), hur, '値'], ['ミニマックス・リグレット（後悔を小さく）', argmin(maxReg), maxReg, '最大の後悔'], ['ラプラス（どれも同じ確率）', argmax(lap), lap, '平均'], ['期待値（確率を使う）', argmax(ev), ev, '期待値']], reg, best, pn };
}
function draw() {
  const { ctx, W, H } = canvas(cv), D = decide(), hide = lesson.answer !== 'show', rh = (H - 10) / D.rules.length;
  D.rules.forEach(([n, k], i) => { const y = 5 + i * rh; ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(n.replace(/（.*）/, ''), 6, y + rh / 2 + 4); const x0 = W * 0.42, bw = (W - x0 - 10) / state.alts.length; state.alts.forEach((a, j) => { const on = j === k && !hide; ctx.fillStyle = on ? COL[j % COL.length] : '#eef0f2'; ctx.fillRect(x0 + j * bw + 2, y + 3, bw - 4, rh - 6); ctx.fillStyle = on ? '#fff' : '#9aa5b1'; ctx.font = on ? '700 11px sans-serif' : '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(a[0], x0 + (j + 0.5) * bw, y + rh / 2 + 4); }); });
}
const redraw = redrawer(draw);
function render() {
  const D = decide(), hide = lesson.answer !== 'show', n = state.st.length;
  if (!document.activeElement?.closest?.('#pm')) { const mins = state.alts.map((a) => Math.min(...a.slice(1, n + 1))), maxs = state.alts.map((a) => Math.max(...a.slice(1, n + 1))); $('pm').innerHTML = `<tr><th>選択肢＼状態</th>${state.st.map((s) => `<th>${esc(s)}</th>`).join('')}<th></th></tr>${state.alts.map((a, i) => `<tr><td><input class="text" data-i="${i}" data-j="0" value="${esc(a[0])}" style="width:5em"></td>${a.slice(1, n + 1).map((v, j) => `<td class="${!hide && v === mins[i] ? 'min' : !hide && v === maxs[i] ? 'max' : ''}"><input class="text mono" type="number" data-i="${i}" data-j="${j + 1}" value="${v}"></td>`).join('')}<td><button class="btn" data-del="${i}" aria-label="消す" style="padding:0 6px">✕</button></td></tr>`).join('')}`; }
  if (!document.activeElement?.closest?.('#probs')) $('probs').innerHTML = state.st.map((s, j) => `<div class="slider"><span class="name">${esc(s)} の確率</span><input type="range" data-p="${j}" min="0" max="1" step="0.01" value="${state.p[j]}" aria-label="${esc(s)} の確率"><span class="val">${(D.pn[j] * 100).toFixed(0)}%</span></div>`).join('');
  else document.querySelectorAll('#probs .val').forEach((el, j) => { el.textContent = `${(D.pn[j] * 100).toFixed(0)}%`; });
  $('alR').value = state.al; $('alV').textContent = state.al.toFixed(2);
  $('res').innerHTML = `<tr><th>決め方</th><th>選ぶもの</th><th>決め手の値</th></tr>${D.rules.map(([nm, k, vals, lbl]) => `<tr><td>${nm.replace(/（(?!α).*）/, '')}</td><td style="color:${COL[k % COL.length]};font-weight:700">${hide ? '？' : esc(state.alts[k][0])}</td><td>${hide ? '？' : `${lbl} ${vals.map((v) => +v.toFixed(2)).join(' / ')}`}</td></tr>`).join('')}`;
  $('calc').innerHTML = hide ? 'それぞれの決め方で、どれを選ぶ？ 予想してから開こう。' : `後悔の表（その状態で一番よい ${D.best.join('・')} との差）：${state.alts.map((a, i) => `${esc(a[0])} ${D.reg[i].join('・')}`).join('、')}<br>期待値 ＝ Σ 値 × 確率（確率の合計を 100% に直して計算）`;
  redraw();
}
$('pm').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; const j = Number(el.dataset.j); state.alts[Number(el.dataset.i)][j] = j ? num(el.value) ?? 0 : el.value; render(); });
$('pm').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d && state.alts.length > 2) { state.alts.splice(Number(d.dataset.del), 1); render(); } });
$('addA').addEventListener('click', () => { if (state.alts.length < 5) { state.alts.push([`案${state.alts.length + 1}`, ...state.st.map(() => 5)]); render(); } });
$('probs').addEventListener('input', (e) => { const j = e.target.dataset.p; if (j === undefined) return; state.p[Number(j)] = Number(e.target.value); render(); });
$('alR').addEventListener('input', (e) => { state.al = Number(e.target.value); render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { usePre(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
usePre('fes'); render();
window.Steps.init('decision-criteria', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { usePre(v.pre); $('preSel').value = v.pre; } if (num(v.al) !== null) state.al = num(v.al); }
  render();
});

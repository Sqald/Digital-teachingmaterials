'use strict';

/*
 * プロセスのスケジューリング。来た時刻・実行時間・優先度のプロセスを、FCFS・SJF（横取りなし）・SRT（横取りあり）・ラウンドロビン・優先度順（横取りなし）で 1 単位時間ずつ本当にシミュレーションし、ガントチャート、各プロセスの終了時刻・ターンアラウンドタイム・待ち時間を計算する。
 */
const { $, canvas, seg, num, esc } = window.Kit;
const { redrawer } = window.Plot;
const COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f', '#5b6672', '#d4a017'];
const PRE = { exam: ['試験によく出る形', [['A', 0, 8, 2], ['B', 1, 4, 1], ['C', 2, 9, 3], ['D', 3, 5, 2]]], long: ['長い仕事が先頭', [['A', 0, 20, 2], ['B', 0, 2, 1], ['C', 0, 2, 1], ['D', 0, 2, 1]]], same: ['全部同時に来る', [['A', 0, 6, 3], ['B', 0, 3, 1], ['C', 0, 8, 2], ['D', 0, 3, 2]]] };
const state = { alg: 'fcfs', ps: PRE.exam[1].map((r) => r.slice()), q: 2 };
const lesson = { answer: 'show' };
const cv = $('cv');
function sim() {
  const P = state.ps.map(([n, a, b, pr], i) => ({ n, a, b, pr, rem: b, i, end: null })), gantt = []; let t = 0, cur = null, slice = 0, sw = 0; const queue = [];
  const arrive = (t) => P.filter((p) => p.a === t).sort((x, y) => x.i - y.i).forEach((p) => queue.push(p));
  arrive(0);
  while (P.some((p) => p.end === null) && t < 500) {
    if (cur && state.alg === 'rr' && slice >= state.q && queue.length) { queue.push(cur); cur = null; }
    if (cur && state.alg === 'srt') { const best = queue.reduce((b, p) => (!b || p.rem < b.rem ? p : b), null); if (best && best.rem < cur.rem) { queue.push(cur); queue.splice(queue.indexOf(best), 1); cur = best; slice = 0; sw++; } }
    if (!cur && queue.length) { let pick; if (state.alg === 'fcfs' || state.alg === 'rr') pick = queue[0]; if (state.alg === 'sjf') pick = queue.reduce((b, p) => (p.b < b.b ? p : b)); if (state.alg === 'srt') pick = queue.reduce((b, p) => (p.rem < b.rem ? p : b)); if (state.alg === 'prio') pick = queue.reduce((b, p) => (p.pr < b.pr ? p : b)); queue.splice(queue.indexOf(pick), 1); if (gantt.length && gantt[gantt.length - 1] !== null && gantt[gantt.length - 1] !== pick.i) sw++; cur = pick; slice = 0; }
    gantt.push(cur ? cur.i : null);
    if (cur) { cur.rem--; slice++; }
    t++; arrive(t);
    if (cur && cur.rem === 0) { cur.end = t; cur = null; }
  }
  P.forEach((p) => { p.ta = p.end - p.a; p.wait = p.ta - p.b; });
  return { P, gantt, sw };
}
let S = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', G = S.gantt, n = G.length, L = 10, R = W - 10, cw = (R - L) / Math.max(1, n), y = 24, h = 34;
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; const stepT = n > 40 ? 5 : n > 20 ? 2 : 1; for (let t = 0; t <= n; t += stepT) ctx.fillText(t, L + t * cw, y + h + 14);
  if (hide) { ctx.fillStyle = '#9aa5b1'; ctx.fillText('順番を予想してから開こう', W / 2, y + h / 2); return; }
  G.forEach((g, t) => { ctx.fillStyle = g === null ? '#e6e9ed' : COL[g % COL.length]; ctx.fillRect(L + t * cw, y, cw + 0.5, h); });
  let s = 0; for (let t = 1; t <= n; t++) if (t === n || G[t] !== G[s]) { if (G[s] !== null) { ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.fillText(S.P[G[s]].n, L + ((s + t) / 2) * cw, y + h / 2 + 4); } ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(L + t * cw, y); ctx.lineTo(L + t * cw, y + h); ctx.stroke(); s = t; }
  S.P.forEach((p, i) => { ctx.fillStyle = COL[i % COL.length]; ctx.beginPath(); ctx.moveTo(L + p.a * cw, y - 2); ctx.lineTo(L + p.a * cw - 4, y - 9); ctx.lineTo(L + p.a * cw + 4, y - 9); ctx.fill(); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('▼ は来た時刻', L, y + h + 30);
}
const redraw = redrawer(draw);
function render() {
  S = sim(); const hide = lesson.answer !== 'show', n = S.P.length, aw = S.P.reduce((a, p) => a + p.wait, 0) / n, at = S.P.reduce((a, p) => a + p.ta, 0) / n;
  if (!document.activeElement?.closest?.('#ps')) $('ps').innerHTML = `<tr><th>名前</th><th>来た時刻</th><th>実行時間</th><th>優先度<br><small>小さいほど先</small></th><th>終わり</th><th>ターンアラウンド</th><th>待ち</th><th></th></tr>${S.P.map((p, i) => `<tr><td style="color:${COL[i % COL.length]};font-weight:700">${esc(p.n)}</td>${[1, 2, 3].map((f) => `<td><input class="text mono" type="number" min="${f === 2 ? 1 : 0}" data-i="${i}" data-f="${f}" value="${state.ps[i][f]}"></td>`).join('')}<td>${hide ? '？' : p.end}</td><td>${hide ? '？' : p.ta}</td><td>${hide ? '？' : p.wait}</td><td><button class="btn" data-del="${i}" aria-label="消す">✕</button></td></tr>`).join('')}`;
  $('qR').value = state.q; $('qV').textContent = state.q;
  $('sW').textContent = hide ? '？' : aw.toFixed(2); $('sT').textContent = hide ? '？' : at.toFixed(2); $('sC').textContent = hide ? '？' : `${S.sw} 回`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `ターンアラウンド ＝ 終わり − 来た時刻：${S.P.map((p) => `${p.n} ${p.end}−${p.a}＝${p.ta}`).join('、')}<br>平均 ＝ (${S.P.map((p) => p.ta).join('＋')}) ÷ ${n} ＝ ${at.toFixed(2)}<br>待ち ＝ ターンアラウンド − 実行時間 → 平均 ${aw.toFixed(2)}`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
$('ps').addEventListener('change', (e) => { const el = e.target, i = Number(el.dataset.i), f = Number(el.dataset.f); if (Number.isNaN(i)) return; state.ps[i][f] = Math.max(f === 2 ? 1 : 0, Math.min(f === 2 ? 30 : 50, Math.round(num(el.value) ?? 0))); render(); });
$('ps').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d && state.ps.length > 1) { state.ps.splice(Number(d.dataset.del), 1); render(); } });
$('addBtn').addEventListener('click', () => { if (state.ps.length >= 7) return; const n = 'ABCDEFG'.split('').find((c) => !state.ps.some((p) => p[0] === c)); state.ps.push([n, state.ps.length, 3, 2]); render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { state.ps = PRE[e.target.value][1].map((r) => r.slice()); render(); });
$('qR').addEventListener('input', (e) => { state.q = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('process-scheduling', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.pre && PRE[v.pre]) { state.ps = PRE[v.pre][1].map((r) => r.slice()); $('preSel').value = v.pre; } if (num(v.q)) state.q = num(v.q); }
  render();
});

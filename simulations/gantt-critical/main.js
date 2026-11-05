'use strict';

/*
 * プロジェクト管理（情報Ⅱ (4)）。クリティカルパス法：前から最早開始日、後ろから最遅完了日を求め、余裕 0 の作業を強調する。
 */
const { $, canvas, range, esc, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const P = {
  fes: { deadline: 22, tasks: [['企画を決める', 3, []], ['係を分ける', 1, [0]], ['材料を買う', 2, [1]], ['看板を作る', 3, [2]], ['教室を飾る', 5, [2]], ['メニューの試作', 4, [1]], ['宣伝', 6, [0]], ['リハーサル', 2, [3, 4, 5]], ['本番', 1, [6, 7]]] },
  app: { deadline: 40, tasks: [['要件を決める', 5, []], ['画面の設計', 4, [0]], ['データの設計', 3, [0]], ['画面を作る', 8, [1]], ['サーバを作る', 10, [2]], ['つなげる', 4, [3, 4]], ['テスト', 6, [5]], ['説明書', 3, [1]], ['公開', 1, [6, 7]]] },
  own: { deadline: 14, tasks: [['調べる', 2, []], ['作る', 4, [0]], ['発表', 1, [1]]] },
};
const state = { id: 'fes', tasks: [], deadline: 22, crit: true, hits: [], base: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const load = (id) => { state.id = id; const p = P[id]; state.tasks = p.tasks.map(([n, d, pre]) => ({ n, d, pre: pre.slice() })); state.deadline = p.deadline; state.base = solve().total; $('pSel').value = id; };
function solve() {
  const t = state.tasks, n = t.length, es = new Array(n).fill(0), ef = new Array(n).fill(0), done = new Array(n).fill(false);
  for (let round = 0; round <= n; round++) t.forEach((x, i) => { const s = x.pre.reduce((m, p) => Math.max(m, ef[p] || 0), 0); es[i] = s; ef[i] = s + x.d; });
  const total = Math.max(0, ...ef), lf = new Array(n).fill(total), ls = new Array(n).fill(0);
  for (let round = 0; round <= n; round++) t.forEach((x, i) => { ls[i] = lf[i] - x.d; x.pre.forEach((p) => { lf[p] = Math.min(lf[p], ls[i]); }); });
  t.forEach((x, i) => { lf[i] = t.reduce((m, y, j) => (y.pre.includes(i) ? Math.min(m, ls[j]) : m), total); ls[i] = lf[i] - x.d; });
  return { es, ef, ls, lf, total, float: t.map((_, i) => ls[i] - es[i]) };
}
function draw() {
  const { ctx, W, H } = canvas(cv), s = solve(), n = state.tasks.length, L = 110, T = 24, B = 8, rh = (H - T - B) / Math.max(n, 1), maxD = Math.max(s.total, state.deadline) + 1, X = (d) => L + (d / maxD) * (W - L - 12); state.hits = [];
  ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; const st = window.Plot.niceStep(maxD, 12); for (let d = 0; d <= maxD; d += st) { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(X(d), T - 4); ctx.lineTo(X(d), H - B); ctx.stroke(); ctx.fillStyle = COLORS.soft; ctx.fillText(`${d}`, X(d), 12); }
  ctx.strokeStyle = COLORS.red; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(state.deadline), T - 4); ctx.lineTo(X(state.deadline), H - B); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; ctx.fillStyle = COLORS.red; ctx.fillText('しめきり', X(state.deadline), T - 6);
  const show = state.crit && lesson.answer === 'show';
  state.tasks.forEach((t, i) => {
    const y = T + i * rh, crit = s.float[i] === 0;
    ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(t.n.length > 8 ? `${t.n.slice(0, 7)}…` : t.n, L - 6, y + rh / 2);
    if (show && s.float[i] > 0) { ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(s.ef[i]), y + rh / 2); ctx.lineTo(X(s.lf[i]), y + rh / 2); ctx.stroke(); ctx.lineWidth = 1; }
    ctx.fillStyle = show && crit ? COLORS.red : COLORS.main; const bx = X(s.es[i]), bw = Math.max(2, X(s.ef[i]) - bx); ctx.fillRect(bx, y + rh * 0.18, bw, rh * 0.64);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; if (bw > 18) ctx.fillText(`${t.d}`, bx + bw / 2, y + rh / 2);
    t.pre.forEach((p) => { const yy = T + p * rh + rh * 0.82, xx = X(s.ef[p]); ctx.strokeStyle = 'rgba(31,41,51,.3)'; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, y + rh * 0.18); ctx.lineTo(Math.max(xx, bx), y + rh * 0.18); ctx.stroke(); ctx.setLineDash([]); });
  });
}
const redraw = redrawer(draw);
function renderTable() {
  $('tbl').innerHTML = `<tr><th>作業</th><th>日数</th><th>前の作業</th><th>余裕</th></tr>` + state.tasks.map((t, i) => `<tr><td>${esc(t.n)}</td><td><input class="text" type="number" min="0" max="60" value="${t.d}" data-i="${i}" style="width:3.8em;padding:2px 4px" aria-label="${esc(t.n)}の日数"></td><td><select multiple size="1" data-i="${i}" style="font-size:.8rem;max-width:7.5em" aria-label="${esc(t.n)}の前の作業">${state.tasks.map((o, j) => (j < i ? `<option value="${j}" ${t.pre.includes(j) ? 'selected' : ''}>${esc(o.n)}</option>` : '')).join('')}</select></td><td class="num" id="fl${i}"></td></tr>`).join('');
  $('tbl').querySelectorAll('input').forEach((el) => el.addEventListener('input', (e) => { state.tasks[Number(e.target.dataset.i)].d = Math.max(0, Math.min(60, Math.round(Number(e.target.value) || 0))); update(); }));
  $('tbl').querySelectorAll('select').forEach((el) => el.addEventListener('change', (e) => { state.tasks[Number(e.target.dataset.i)].pre = [...e.target.selectedOptions].map((o) => Number(o.value)); update(); }));
}
function update() {
  const s = solve(), hidden = lesson.answer !== 'show';
  $('dR').value = state.deadline; $('dV').textContent = `${state.deadline} 日`; $('critChk').checked = state.crit;
  state.tasks.forEach((_, i) => { const c = $(`fl${i}`); if (c) { c.textContent = hidden ? '？' : `${s.float[i]} 日`; c.className = `num ${!hidden && s.float[i] === 0 ? 'bad' : ''}`; } });
  hideable($('total'), `${s.total} 日`, hidden);
  const d = state.deadline - s.total; hideable($('diff'), d >= 0 ? `${d} 日 の余裕` : `${-d} 日 おくれる`, hidden); $('diff').className = `v ${d < 0 ? 'bad' : 'good'}`;
  const chain = state.tasks.map((t, i) => (s.float[i] === 0 ? t.n : null)).filter(Boolean); hideable($('path'), chain.join(' → '), hidden);
  const dt = s.total - state.base; $('msg').textContent = dt === 0 ? '日数を変えてみよう。どの作業を変えると全体が変わる？' : `もとの計画より ${Math.abs(dt)} 日 ${dt < 0 ? '短くなった' : '長くなった'}。`;
  redraw();
}
$('pSel').addEventListener('change', (e) => { load(e.target.value); renderTable(); update(); });
$('critChk').addEventListener('change', (e) => { state.crit = e.target.checked; update(); });
$('resetBtn').addEventListener('click', () => { load(state.id); renderTable(); update(); });
$('addBtn').addEventListener('click', () => { const n = $('newName').value.trim(); if (!n || state.tasks.length >= 14) return; state.tasks.push({ n, d: 2, pre: state.tasks.length ? [state.tasks.length - 1] : [] }); $('newName').value = ''; renderTable(); update(); });
range('dR', (v) => { state.deadline = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
load('fes'); renderTable(); update();
window.Steps.init('gantt-critical', (v, { entered }) => {
  if (entered) { if (v.p) load(v.p); if (num(v.deadline)) state.deadline = num(v.deadline); state.crit = v.crit !== 'off'; renderTable(); }
  lesson.answer = v.answer;
  update();
});

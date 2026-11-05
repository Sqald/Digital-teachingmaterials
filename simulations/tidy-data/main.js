'use strict';

/*
 * データの整形（情報Ⅱ (3)）。ワイド形式 → ロング形式 の変換を 1 マスずつ見せる。データは架空の図書の貸出数。
 */
const { $, canvas, chart, seg, esc, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const RAW = 'クラス,4月,5月,6月,7月\n1組,32,41,28,50\n2組,25,38,44,36\n3組,40,29,35,47';
const NEW = [61, 42, 55];
const state = { head: [], rows: [], k: 0, x: '月', c: 'クラス', agg: 'sum', idName: 'クラス', varName: '月', valName: '人数' };
const lesson = {};
const cv = $('cv');
const PAL = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third, '#c58a00', '#3aa6a6'];
function load(txt) { const L = txt.trim().split(/\r?\n/).map((l) => l.split(',').map((x) => x.trim())); state.head = L[0]; state.rows = L.slice(1).map((r) => [r[0], ...r.slice(1).map(Number)]); state.idName = state.head[0]; state.k = 0; state.x = state.varName; state.c = state.idName; }
const total = () => state.rows.length * (state.head.length - 1);
const longAll = () => { const out = []; state.rows.forEach((r) => state.head.slice(1).forEach((h, j) => out.push({ [state.idName]: r[0], [state.varName]: h, [state.valName]: r[j + 1] }))); return out; };
const pos = (k) => { const m = state.head.length - 1; return [Math.floor(k / m), k % m]; };
function render() {
  const [ci, cj] = pos(state.k);
  $('wide').innerHTML = `<tr>${state.head.map((h, j) => `<th style="${j && j - 1 === cj && state.k < total() ? 'background:#fbd7c3' : ''}">${esc(h)}</th>`).join('')}</tr>` + state.rows.map((r, i) => `<tr>${r.map((v, j) => { const idx = i * (state.head.length - 1) + j - 1, done = j > 0 && idx < state.k, cur = j > 0 && idx === state.k, id = j === 0 && i === ci && state.k < total(); return `<td style="${cur ? 'background:#fbd7c3;font-weight:700' : id ? 'background:#fbd7c3' : done ? 'color:#b0b8c0' : ''}">${esc(v)}</td>`; }).join('')}</tr>`).join('');
  const L = longAll();
  $('long').innerHTML = `<tr><th>${esc(state.idName)}</th><th>${esc(state.varName)}</th><th>${esc(state.valName)}</th></tr>` + L.slice(0, state.k).map((o, i) => `<tr class="${i === state.k - 1 ? 'on' : ''}"><td>${esc(o[state.idName])}</td><td>${esc(o[state.varName])}</td><td>${esc(o[state.valName])}</td></tr>`).join('');
  $('prog').textContent = `${state.k} / ${total()} マス`;
  $('wNote').textContent = `${state.rows.length} 行 × ${state.head.length} 列`; $('lNote').textContent = `${total()} 行 × 3 列`;
  const cols = [state.idName, state.varName], opt = (id, cur) => { $(id).innerHTML = cols.map((c) => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join(''); };
  opt('xSel', state.x); opt('cSel', state.c);
  if (document.activeElement !== $('csv')) $('csv').value = [state.head.join(','), ...state.rows.map((r) => r.join(','))].join('\n');
  const col = String.fromCharCode(65 + state.head.length - 1);
  $('formula').innerHTML = `${esc(state.head[state.head.length - 1])}の合計を求める式<br>ワイド：<span class="mono">=SUM(${col}2:${col}${state.rows.length + 1})</span>（新しい列ごとに式を作り直す）<br>ロング：<span class="mono">=SUMIF(月の列, "${esc(state.head[state.head.length - 1])}", 人数の列)</span>（どの月でも同じ式）`;
  redraw();
}
function draw() {
  const { ctx, W, H } = canvas(cv), L = longAll().slice(0, state.k);
  const xs = [...new Set(longAll().map((o) => o[state.x]))], cs = state.c === state.x ? ['全部'] : [...new Set(longAll().map((o) => o[state.c]))];
  const val = (x, c) => { const a = L.filter((o) => o[state.x] === x && (state.c === state.x || o[state.c] === c)).map((o) => o[state.valName]); if (!a.length) return 0; const s = a.reduce((p, q) => p + q, 0); return state.agg === 'sum' ? s : s / a.length; };
  let ym = 10; xs.forEach((x) => cs.forEach((c) => { ym = Math.max(ym, val(x, c)); }));
  const q = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, xs.length], xTicks: 1, xFmt: () => '', y: [0, ym * 1.15], yLabel: state.agg === 'sum' ? `${state.valName}の合計` : `${state.valName}の平均`, padL: 36, series: [] });
  const gw = (q.x1 - q.x0) / xs.length, bw = (gw * 0.8) / cs.length;
  xs.forEach((x, i) => { cs.forEach((c, j) => { const v = val(x, c), X = q.x0 + i * gw + gw * 0.1 + j * bw; ctx.fillStyle = PAL[j % PAL.length]; ctx.fillRect(X, q.Y(v), bw - 1, q.y0 - q.Y(v)); }); ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(x, q.x0 + (i + 0.5) * gw, q.y0 + 14); });
  ctx.textAlign = 'left'; ctx.font = `11px ${FONT}`; let lx = q.x1 - 60 * cs.length; cs.forEach((c, j) => { ctx.fillStyle = PAL[j % PAL.length]; ctx.fillRect(lx, 3, 10, 10); ctx.fillStyle = COLORS.ink; ctx.fillText(c, lx + 13, 12); lx += 60; });
}
const redraw = redrawer(draw);
$('stepBtn').addEventListener('click', () => { if (state.k < total()) state.k++; render(); });
$('allBtn').addEventListener('click', () => { state.k = total(); render(); });
$('resetBtn').addEventListener('click', () => { state.k = 0; render(); });
$('addBtn').addEventListener('click', () => { if (!state.head.includes('8月')) { state.head.push('8月'); state.rows.forEach((r, i) => r.push(NEW[i % NEW.length])); } state.k = total(); render(); });
$('xSel').addEventListener('change', (e) => { state.x = e.target.value; render(); });
$('cSel').addEventListener('change', (e) => { state.c = e.target.value; render(); });
seg('aggSeg', (v) => { state.agg = v; render(); });
$('loadBtn').addEventListener('click', () => { load($('csv').value); state.k = total(); render(); });
new ResizeObserver(redraw).observe(cv);
load(RAW); render();
window.Steps.init('tidy-data', (v, { entered }) => {
  if (entered) { if (v.start === 'wide') { load(RAW); state.k = 0; } if (v.start === 'long') { load(RAW); state.k = total(); } render(); }
});

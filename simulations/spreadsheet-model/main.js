'use strict';

/*
 * 表計算でモデル化（情報Ⅰ (3) モデル化とシミュレーション）
 * 預金：B(n+1) ＝ B(n) × (1 ＋ 年利) ＋ 積立（複利）。単利は C(n+1) ＝ C(n) ＋ 元金 × 年利 ＋ 積立。
 * 人口：B(n+1) ＝ B(n) ＋ ふえる割合 × B(n) × (1 − B(n) ÷ 上限)（ロジスティック）。
 * 表は 1 行目が見出し、2 行目が 0 年目。パラメータは F 列（F2〜F4）において、式からは $F$2 のように参照する。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const state = { model: 'bank', a: 100, r: 3, d: 0, p0: 10, g: 30, K: 500, N: 30, simple: false, sel: [3, 'B'] };
const lesson = { graph: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 30, ymin: 0, ymax: 300, xLabel: '年', yLabel: '', pad: { l: 44, r: 10, t: 12, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function series() {
  const out = [];
  if (state.model === 'bank') { let b = state.a, c = state.a; for (let n = 0; n <= state.N; n++) { out.push([n, b, c]); b = b * (1 + state.r / 100) + state.d; c = c + state.a * (state.r / 100) + state.d; } }
  else { let p = state.p0; for (let n = 0; n <= state.N; n++) { out.push([n, p]); p = p + (state.g / 100) * p * (1 - p / state.K); } }
  return out;
}
const PARAMS = () => (state.model === 'bank' ? [['年利', state.r / 100], ['積立', state.d], ['元金', state.a]] : [['ふえる割合', state.g / 100], ['上限', state.K], ['はじめ', state.p0]]);
function formulaOf(row, col) {
  if (row === 1) return col === 'A' ? '年' : col === 'B' ? (state.model === 'bank' ? '複利の残高' : '人口') : col === 'C' && state.model === 'bank' ? '単利の残高' : '';
  if (col === 'E') { const p = PARAMS()[row - 2]; return p ? p[0] : ''; }
  if (col === 'F') { const p = PARAMS()[row - 2]; return p ? String(p[1]) : ''; }
  if (row === 2) return col === 'A' ? '0' : col === 'B' || col === 'C' ? '=$F$4' : '';
  if (col === 'A') return `=A${row - 1}+1`;
  if (state.model === 'bank') { if (col === 'B') return `=B${row - 1}*(1+$F$2)+$F$3`; if (col === 'C') return `=C${row - 1}+$F$4*$F$2+$F$3`; }
  else if (col === 'B') return `=B${row - 1}+$F$2*B${row - 1}*(1-B${row - 1}/$F$3)`;
  return '';
}
function renderSheet() {
  const S = series(), cols = state.model === 'bank' ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['A', 'B', 'C', 'D', 'E', 'F'], hide = lesson.graph === 'hide';
  let html = `<tr><th></th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>`;
  for (let row = 1; row <= S.length + 1; row++) {
    html += `<tr><th>${row}</th>`;
    cols.forEach((col) => {
      let v = '', cls = '';
      if (row === 1 || col === 'E') { v = formulaOf(row, col); cls = 'lbl'; }
      else if (col === 'F') { const p = PARAMS()[row - 2]; v = p ? fmt(p[1], 3) : ''; cls = p ? 'param' : ''; }
      else { const s = S[row - 2]; if (s) { if (col === 'A') v = String(s[0]); else if (col === 'B') v = hide && row > 3 ? '？' : fmt(s[1], 2); else if (col === 'C' && state.model === 'bank') v = hide && row > 3 ? '？' : fmt(s[2], 2); } }
      const sel = state.sel[0] === row && state.sel[1] === col ? ' sel' : '';
      html += `<td class="${cls}${sel}" data-r="${row}" data-c="${col}">${v}</td>`;
    });
    html += '</tr>';
  }
  $('sheet').innerHTML = html;
  $('cellName').textContent = `${state.sel[1]}${state.sel[0]}`; $('formula').textContent = formulaOf(state.sel[0], state.sel[1]) || '（空）';
}
function draw() {
  const S = series(), ymax = Math.max(10, ...S.map((s) => Math.max(s[1], s[2] ?? 0))) * 1.1;
  plane.setView({ xmin: 0, xmax: state.N, ymin: 0, ymax }); plane.yLabel = state.model === 'bank' ? '万円' : '万人';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
  if (state.model === 'pop') plane.segment(0, state.K, state.N, state.K, { color: 'rgba(208,64,43,0.5)', dash: [6, 4], width: 1.5 });
  sketch.draw();
  if (lesson.graph !== 'hide') {
    plane.poly(S.map((s) => [s[0], s[1]]), { color: COLORS.main, width: 2.5 }); S.forEach((s) => plane.point(s[0], s[1], { color: COLORS.main, r: 2.5 }));
    if (state.model === 'bank' && state.simple) plane.poly(S.map((s) => [s[0], s[2]]), { color: COLORS.warm, width: 2, dash: [5, 4] });
  }
}
const redraw = redrawer(draw);
function update() {
  const m = state.model, S = series(), last = S[S.length - 1];
  document.querySelectorAll('#modelSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('bankCtl').hidden = m !== 'bank'; $('popCtl').hidden = m !== 'pop'; $('simpleWrap').hidden = m !== 'bank'; $('simpleChk').checked = state.simple;
  [['aR', 'a', '万円'], ['rR', 'r', '%'], ['dR', 'd', '万円'], ['pR', 'p0', '万人'], ['gR', 'g', '%'], ['kR', 'K', '万人'], ['nR', 'N', '年']].forEach(([id, k, u]) => { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = `${fmt(state[k], k === 'r' ? 1 : 0)}${u}`; });
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('calc').innerHTML = `${state.N} 年後：<b></b>`;
  hideable($('calc').querySelector('b'), m === 'bank' ? `複利 ${fmt(last[1], 2)} 万円${state.simple ? `、単利 ${fmt(last[2], 2)} 万円` : ''}` : `${fmt(last[1], 1)} 万人（上限 ${state.K} 万人の ${fmt((last[1] / state.K) * 100, 0)}%）`, lesson.graph === 'hide');
  renderSheet(); redraw();
}
$('sheet').addEventListener('click', (e) => { const td = e.target.closest('td'); if (!td) return; state.sel = [Number(td.dataset.r), td.dataset.c]; renderSheet(); });
document.querySelectorAll('#modelSeg button').forEach((b) => b.addEventListener('click', () => { state.model = b.dataset.m; sketch.clear(); update(); }));
[['aR', 'a'], ['rR', 'r'], ['dR', 'd'], ['pR', 'p0'], ['gR', 'g'], ['kR', 'K'], ['nR', 'N']].forEach(([id, k]) => $(id).addEventListener('input', (e) => { state[k] = k === 'N' ? Math.round(Number(e.target.value)) : Number(e.target.value); update(); }));
$('simpleChk').addEventListener('change', (e) => { state.simple = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('spreadsheet-model', (v, { entered }) => {
  if (entered) {
    if (['bank', 'pop'].includes(v.model)) { if (v.model !== state.model) sketch.clear(); state.model = v.model; }
    for (const [k, lo, hi] of [['r', 0, 10], ['d', 0, 20], ['g', 0, 100], ['K', 100, 1000], ['N', 5, 50]]) { const x = num(v[k]); if (x !== null) state[k] = Math.max(lo, Math.min(hi, x)); }
    if (typeof v.simple === 'boolean') state.simple = v.simple;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});

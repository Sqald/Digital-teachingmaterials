'use strict';

/*
 * 関係データベース（情報Ⅰ (4)）。架空の生徒・成績・部活の 3 つの表で、選択・射影・結合を行う。
 */
const { $, seg, esc, num } = window.Kit;
const T = {
  students: { name: '生徒', key: '生徒番号', cols: ['生徒番号', '名前', '組', '部活番号'], rows: [[1, 'あおい', 'A', 10], [2, 'けんた', 'B', 20], [3, 'さくら', 'A', 10], [4, 'だいち', 'C', 30], [5, 'はる', 'B', 20], [6, 'みく', 'C', 10], [7, 'ゆう', 'A', 30], [8, 'りん', 'B', null]] },
  scores: { name: '成績', key: '生徒番号', cols: ['生徒番号', '科目', '点数'], rows: [[1, '数学', 82], [1, '情報', 91], [2, '数学', 65], [2, '情報', 74], [3, '数学', 95], [3, '情報', 88], [4, '数学', 58], [5, '情報', 79], [6, '数学', 71], [6, '情報', 84], [7, '情報', 66]] },
  clubs: { name: '部活', key: '部活番号', cols: ['部活番号', '部活名', '活動場所'], rows: [[10, '吹奏楽部', '音楽室'], [20, 'サッカー部', 'グラウンド'], [30, '情報部', 'PC 室']] },
};
const JOIN = { 'students+clubs': '部活番号', 'clubs+students': '部活番号', 'students+scores': '生徒番号', 'scores+students': '生徒番号' };
const TASKS = [
  { q: 'A 組の生徒の行だけを取り出そう（選択）', src: 'students', cols: ['生徒番号', '名前', '組', '部活番号'], check: (r) => r.map((x) => x.生徒番号).sort().join() === '1,3,7' },
  { q: '全員の名前と組だけの表にしよう（射影）', src: 'students', exact: ['名前', '組'], check: (r) => r.length === 8 },
  { q: '点数が 90 点以上の行を取り出そう', src: 'scores', check: (r) => r.map((x) => x.点数).sort().join() === '91,95' },
  { q: '生徒の表と部活の表をつないで、生徒の名前と部活名を出そう（結合）', src: 'students', exact: ['名前', '部活名'], check: (r) => r.length === 7 },
  { q: 'サッカー部の生徒の名前だけを出そう（結合＋選択＋射影）', src: 'students', exact: ['名前'], check: (r) => r.map((x) => x.名前).sort().join() === 'けんた,はる' },
];
const state = { src: 'students', join: '', col: '', op: '=', val: '', show: null, task: 0 };
const lesson = {};
const toObj = (t) => t.rows.map((r) => Object.fromEntries(t.cols.map((c, i) => [c, r[i]])));
function result() {
  const t = T[state.src]; let rows = toObj(t), cols = t.cols.slice(), joinedKey = null;
  if (state.join) { const o = T[state.join], k = JOIN[`${state.src}+${state.join}`]; joinedKey = k; const oRows = toObj(o), add = o.cols.filter((c) => c !== k && !cols.includes(c)); rows = rows.flatMap((r) => oRows.filter((x) => x[k] === r[k]).map((x) => ({ ...r, ...x }))); cols = cols.concat(add); }
  let filtered = rows;
  if (state.col && state.val !== '') { const v = Number.isFinite(Number(state.val)) ? Number(state.val) : state.val.trim(); filtered = rows.filter((r) => { const x = r[state.col]; if (x === null || x === undefined) return false; switch (state.op) { case '=': return x === v; case '!=': return x !== v; case '>': return x > v; case '>=': return x >= v; case '<': return x < v; case '<=': return x <= v; default: return true; } }); }
  const show = state.show ? cols.filter((c) => state.show.has(c)) : cols;
  return { allCols: cols, cols: show, rows: filtered, all: rows };
}
const cell = (v) => (v === null || v === undefined ? '<span class="note">なし</span>' : esc(v));
function update() {
  const t = T[state.src], r = result();
  $('srcLabel').textContent = `もとの「${t.name}」の表（${t.rows.length} 行）。主キー：${t.key}`;
  const isKept = (row) => { if (state.join) return true; return r.rows.some((x) => t.cols.every((c, i) => x[c] === row[i])); };
  $('srcT').innerHTML = `<tr>${t.cols.map((c) => `<th style="${r.cols.includes(c) ? '' : 'color:#b0b8c0'}">${c === t.key ? '🔑 ' : ''}${c}</th>`).join('')}</tr>${t.rows.map((row) => `<tr class="${isKept(row) ? 'on' : 'off'}">${row.map((v) => `<td>${cell(v)}</td>`).join('')}</tr>`).join('')}`;
  $('resT').innerHTML = r.rows.length ? `<tr>${r.cols.map((c) => `<th>${c}</th>`).join('')}</tr>${r.rows.map((row) => `<tr>${r.cols.map((c) => `<td>${cell(row[c])}</td>`).join('')}</tr>`).join('')}` : '<tr><td>条件に合う行がありません</td></tr>';
  const parts = [];
  if (state.join) parts.push(`結合（${t.name} と ${T[state.join].name} を ${JOIN[`${state.src}+${state.join}`]} で）`);
  if (state.col && state.val !== '') parts.push(`選択（${state.col} ${state.op} ${state.val}）`);
  if (state.show) parts.push(`射影（${r.cols.join('・')}）`);
  $('words').textContent = `${t.name}の表 ${parts.length ? '→ ' + parts.join(' → ') : ''}　→ ${r.rows.length} 行 ${r.cols.length} 列`;
  const others = Object.keys(T).filter((k) => JOIN[`${state.src}+${k}`]);
  $('joinSel').innerHTML = `<option value="">つながない</option>${others.map((k) => `<option value="${k}" ${k === state.join ? 'selected' : ''}>${T[k].name}の表</option>`).join('')}`;
  $('joinNote').textContent = state.join ? `キー：${JOIN[`${state.src}+${state.join}`]}` : '';
  $('colSel').innerHTML = `<option value="">列を選ぶ</option>${r.allCols.map((c) => `<option ${c === state.col ? 'selected' : ''}>${c}</option>`).join('')}`;
  $('opSel').value = state.op; if (document.activeElement !== $('valIn')) $('valIn').value = state.val;
  const box = $('cols'); box.innerHTML = ''; r.allCols.forEach((c) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `<input type="checkbox" ${r.cols.includes(c) ? 'checked' : ''} aria-label="${c}">${c}`; l.querySelector('input').addEventListener('change', (e) => { const cur = new Set(result().cols); if (e.target.checked) cur.add(c); else cur.delete(c); state.show = cur.size === r.allCols.length ? null : cur; update(); }); box.append(l); });
}
function renderTask() { const k = TASKS[state.task % TASKS.length]; $('task').innerHTML = `<b>お題 ${state.task % TASKS.length + 1}：</b>${esc(k.q)}`; $('taskRes').textContent = ''; }
function clearOps() { state.join = ''; state.col = ''; state.val = ''; state.op = '='; state.show = null; }
const setSrc = seg('srcSeg', (v) => { state.src = v; clearOps(); update(); });
$('joinSel').addEventListener('change', (e) => { state.join = e.target.value; state.show = null; update(); });
$('colSel').addEventListener('change', (e) => { state.col = e.target.value; update(); });
$('opSel').addEventListener('change', (e) => { state.op = e.target.value; update(); });
$('valIn').addEventListener('input', (e) => { state.val = e.target.value; update(); });
$('clearBtn').addEventListener('click', () => { clearOps(); update(); });
$('checkBtn').addEventListener('click', () => { const k = TASKS[state.task % TASKS.length], r = result(); let ok = state.src === k.src; if (k.exact) ok = ok && k.exact.length === r.cols.length && k.exact.every((c) => r.cols.includes(c)); ok = ok && k.check(r.rows); $('taskRes').innerHTML = ok ? '<span class="pill ok">正解！</span>' : '<span class="pill warn">もう少し</span>'; });
$('nextBtn').addEventListener('click', () => { state.task++; clearOps(); state.src = TASKS[state.task % TASKS.length].src; setSrc(state.src); renderTask(); update(); });
renderTask(); update();
window.Steps.init('relational-db', (v, { entered }) => {
  if (entered) {
    if (v.src) { state.src = v.src; setSrc(v.src); }
    if (v.clear) clearOps();
    if (num(v.task)) { state.task = num(v.task) - 1; const k = TASKS[state.task % TASKS.length]; state.src = k.src; setSrc(k.src); clearOps(); renderTask(); }
  }
  update();
});

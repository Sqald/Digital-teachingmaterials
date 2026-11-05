'use strict';

/*
 * SQL でデータを取り出す（情報Ⅱ (3)）
 * 教材用の小さな SQL の処理系（SELECT・FROM・JOIN・WHERE・GROUP BY・HAVING・ORDER BY・LIMIT）。データはすべて架空で、画面の中だけで動く。
 */
const { $, seg, esc, num } = window.Kit;
const DB = {
  生徒: { cols: ['生徒番号', '名前', '組', '部活番号'], rows: [[1, 'あおい', 'A', 10], [2, 'けんた', 'B', 20], [3, 'さくら', 'A', 10], [4, 'だいち', 'C', 30], [5, 'はる', 'B', 20], [6, 'みく', 'C', 10], [7, 'ゆう', 'A', 30], [8, 'りん', 'B', null]] },
  成績: { cols: ['生徒番号', '科目', '点数'], rows: [[1, '数学', 82], [1, '情報', 91], [2, '数学', 65], [2, '情報', 74], [3, '数学', 95], [3, '情報', 88], [4, '数学', 58], [4, '情報', 96], [5, '数学', 70], [5, '情報', 79], [6, '数学', 71], [6, '情報', 84], [7, '数学', 60], [7, '情報', 66], [8, '数学', 90], [8, '情報', 77]] },
  部活: { cols: ['部活番号', '部活名', '場所'], rows: [[10, '吹奏楽部', '音楽室'], [20, 'サッカー部', 'グラウンド'], [30, '情報部', 'PC 室']] },
};
class SqlError extends Error {}
function tokenize(s) { const out = []; let i = 0; while (i < s.length) { const c = s[i]; if (/\s/.test(c)) { i++; continue; } if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw new SqlError("文字の閉じる ' がありません"); out.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; } if (/[0-9]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; out.push({ t: 'num', v: Number(s.slice(i, j)) }); i = j; continue; } const two = s.slice(i, i + 2); if (['<=', '>=', '<>', '!='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; } if ('=<>(),*.;+-/'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; } const m = s.slice(i).match(/^[A-Za-z_\u3040-\u30ff\u4e00-\u9fff][\w\u3040-\u30ff\u4e00-\u9fff]*/); if (!m) throw new SqlError(`「${c}」は使えません`); out.push({ t: 'id', v: m[0], u: m[0].toUpperCase() }); i += m[0].length; } return out; }
function parse(sql) {
  const T = tokenize(sql.normalize('NFKC').replace(/×/g, '*')); let p = 0;
  const kw = (k) => T[p] && T[p].t === 'id' && T[p].u === k, eatK = (k) => { if (!kw(k)) throw new SqlError(`${k} が必要です`); p++; }, isOp = (o) => T[p] && T[p].t === 'op' && T[p].v === o, eatO = (o) => { if (!isOp(o)) throw new SqlError(`「${o}」が必要です`); p++; };
  const KEY = ['FROM', 'WHERE', 'GROUP', 'ORDER', 'LIMIT', 'HAVING', 'JOIN', 'ON', 'BY', 'AND', 'OR', 'ASC', 'DESC', 'INNER', 'AS'];
  function ident() { const t = T[p]; if (!t || t.t !== 'id' || KEY.includes(t.u)) throw new SqlError(`列名や表名が必要です（${t ? t.v : '文の終わり'}）`); p++; return t.v; }
  function colRef() { let n = ident(); if (isOp('.')) { p++; n = `${n}.${ident()}`; } return { k: 'col', n }; }
  function primary() {
    const t = T[p]; if (!t) throw new SqlError('文が途中で終わっています');
    if (t.t === 'num' || t.t === 'str') { p++; return { k: 'lit', v: t.v }; }
    if (isOp('(')) { p++; const e = expr(); eatO(')'); return e; }
    if (t.t === 'id' && ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN'].includes(t.u) && T[p + 1] && T[p + 1].v === '(') { p += 2; let arg = null; if (isOp('*')) p++; else arg = expr(); eatO(')'); return { k: 'agg', f: t.u, arg, text: `${t.u}(${arg ? show(arg) : '*'})` }; }
    return colRef();
  }
  function mul() { let a = primary(); while (isOp('*') || isOp('/')) { const o = T[p++].v; a = { k: 'bin', o, a, b: primary() }; } return a; }
  function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = T[p++].v; a = { k: 'bin', o, a, b: mul() }; } return a; }
  function cmp() { const a = add(); if (T[p] && T[p].t === 'op' && ['=', '<', '>', '<=', '>=', '<>', '!='].includes(T[p].v)) { const o = T[p++].v; return { k: 'bin', o, a, b: add() }; } if (kw('LIKE')) { p++; return { k: 'bin', o: 'LIKE', a, b: add() }; } if (kw('IS')) { p++; let not = false; if (kw('NOT')) { not = true; p++; } eatK('NULL'); return { k: 'isnull', a, not }; } return a; }
  function and() { let a = cmp(); while (kw('AND')) { p++; a = { k: 'bin', o: 'AND', a, b: cmp() }; } return a; }
  function expr() { let a = and(); while (kw('OR')) { p++; a = { k: 'bin', o: 'OR', a, b: and() }; } return a; }
  eatK('SELECT');
  const cols = []; do { if (cols.length) p++; if (isOp('*')) { p++; cols.push({ star: true }); } else { const e = expr(); let as = null; if (kw('AS')) { p++; as = ident(); } cols.push({ e, as }); } } while (isOp(','));
  eatK('FROM'); const from = ident(); const joins = [];
  while (kw('JOIN') || kw('INNER')) { if (kw('INNER')) p++; eatK('JOIN'); const tb = ident(); eatK('ON'); joins.push({ tb, on: expr() }); }
  let where = null, group = null, having = null, order = null, limit = null;
  if (kw('WHERE')) { p++; where = expr(); }
  if (kw('GROUP')) { p++; eatK('BY'); group = [colRef()]; while (isOp(',')) { p++; group.push(colRef()); } }
  if (kw('HAVING')) { p++; having = expr(); }
  if (kw('ORDER')) { p++; eatK('BY'); order = []; do { if (order.length) p++; const e = expr(); let desc = false; if (kw('DESC')) { desc = true; p++; } else if (kw('ASC')) p++; order.push({ e, desc }); } while (isOp(',')); }
  if (kw('LIMIT')) { p++; limit = T[p++].v; }
  if (isOp(';')) p++;
  if (p < T.length) throw new SqlError(`「${T[p].v}」の前までしか読めません`);
  return { cols, from, joins, where, group, having, order, limit };
}
function show(e) { switch (e.k) { case 'col': return e.n; case 'lit': return typeof e.v === 'string' ? `'${e.v}'` : e.v; case 'agg': return e.text; case 'bin': return `${show(e.a)} ${e.o} ${show(e.b)}`; default: return ''; } }
function lookup(row, n) { if (n in row) return row[n]; const hits = Object.keys(row).filter((k) => k.endsWith(`.${n}`)); if (hits.length === 1) return row[hits[0]]; if (hits.length > 1) { const v = row[hits[0]]; if (hits.every((h) => row[h] === v)) return v; throw new SqlError(`列 ${n} はどの表のものか、表名.${n} と書いてください`); } throw new SqlError(`列 ${n} はありません`); }
function ev(e, row, grp) {
  switch (e.k) {
    case 'lit': return e.v; case 'col': return lookup(row, e.n);
    case 'agg': { if (!grp) throw new SqlError(`${e.f} はここでは使えません`); const v = e.arg ? grp.map((r) => ev(e.arg, r)).filter((x) => x !== null) : grp; if (e.f === 'COUNT') return v.length; if (!v.length) return null; if (e.f === 'SUM') return v.reduce((a, b) => a + b, 0); if (e.f === 'AVG') return v.reduce((a, b) => a + b, 0) / v.length; return e.f === 'MAX' ? Math.max(...v) : Math.min(...v); }
    case 'isnull': { const v = ev(e.a, row, grp); return e.not ? v !== null : v === null; }
    case 'bin': { const a = ev(e.a, row, grp); if (e.o === 'AND') return a && ev(e.b, row, grp); if (e.o === 'OR') return a || ev(e.b, row, grp); const b = ev(e.b, row, grp); switch (e.o) { case '=': return a === b; case '<>': case '!=': return a !== null && a !== b; case '<': return a !== null && a < b; case '>': return a !== null && a > b; case '<=': return a !== null && a <= b; case '>=': return a !== null && a >= b; case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case 'LIKE': return a !== null && new RegExp(`^${String(b).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`).test(String(a)); default: return null; } }
    default: return null;
  }
}
const hasAgg = (e) => e && (e.k === 'agg' || (e.k === 'bin' && (hasAgg(e.a) || hasAgg(e.b))));
function run(sql) {
  const q = parse(sql), load = (n) => { const t = DB[n]; if (!t) throw new SqlError(`表 ${n} はありません`); return t.rows.map((r) => Object.fromEntries(t.cols.map((c, i) => [`${n}.${c}`, r[i]]))); };
  // ORDER BY・HAVING で別名（AS）も使えるようにする
  const alias = {}; q.cols.forEach((c) => { if (c.as) alias[c.as] = c.e; });
  const sub = (e) => { if (!e) return e; if (e.k === 'col' && alias[e.n]) return alias[e.n]; if (e.k === 'bin') return { ...e, a: sub(e.a), b: sub(e.b) }; return e; };
  if (q.having) q.having = sub(q.having);
  if (q.order) q.order = q.order.map((k) => ({ ...k, e: sub(k.e) }));
  let rows = load(q.from), names = DB[q.from].cols.slice();
  for (const j of q.joins) { const o = load(j.tb), next = []; rows.forEach((a) => o.forEach((b) => { const m = { ...a, ...b }; if (ev(j.on, m)) next.push(m); })); rows = next; DB[j.tb].cols.forEach((c) => { if (!names.includes(c)) names.push(c); }); }
  if (q.where) rows = rows.filter((r) => ev(q.where, r));
  let outRows, outCols;
  const aggMode = q.group || q.cols.some((c) => c.e && hasAgg(c.e));
  const colName = (c) => c.as || show(c.e);
  if (aggMode) {
    const groups = new Map(); rows.forEach((r) => { const k = q.group ? JSON.stringify(q.group.map((g) => lookup(r, g.n))) : ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    if (!q.group && !groups.size) groups.set('', []);
    let gs = [...groups.values()]; if (q.having) gs = gs.filter((g) => ev(q.having, g[0] || {}, g));
    outCols = q.cols.map(colName); outRows = gs.map((g) => { const o = {}; q.cols.forEach((c) => { o[colName(c)] = ev(c.e, g[0] || {}, g); }); o.__g = g; return o; });
    if (q.order) outRows.sort((a, b) => { for (const k of q.order) { const x = ev(k.e, a.__g[0] || {}, a.__g), y = ev(k.e, b.__g[0] || {}, b.__g); if (x !== y) return (x < y ? -1 : 1) * (k.desc ? -1 : 1); } return 0; });
  } else {
    if (q.order) rows.sort((a, b) => { for (const k of q.order) { const x = ev(k.e, a), y = ev(k.e, b); if (x !== y) { if (x === null) return 1; if (y === null) return -1; return (x < y ? -1 : 1) * (k.desc ? -1 : 1); } } return 0; });
    outCols = q.cols.flatMap((c) => (c.star ? names : [colName(c)]));
    outRows = rows.map((r) => { const o = {}; q.cols.forEach((c) => { if (c.star) names.forEach((n) => { o[n] = lookup(r, n); }); else o[colName(c)] = ev(c.e, r); }); return o; });
  }
  if (q.limit !== null) outRows = outRows.slice(0, q.limit);
  return { cols: outCols, rows: outRows };
}
const TASKS = [
  { q: '生徒の名前と組を全員分出そう。', hint: 'SELECT 名前, 組 FROM 生徒', ans: 'SELECT 名前, 組 FROM 生徒' },
  { q: 'A 組の生徒の名前を出そう。', hint: "WHERE 組 = 'A'", ans: "SELECT 名前 FROM 生徒 WHERE 組 = 'A'" },
  { q: '成績を点数の大きい順に 3 行だけ出そう。', hint: 'ORDER BY 点数 DESC LIMIT 3', ans: 'SELECT * FROM 成績 ORDER BY 点数 DESC LIMIT 3' },
  { q: '科目ごとの平均点を出そう。', hint: 'SELECT 科目, AVG(点数) FROM 成績 GROUP BY 科目', ans: 'SELECT 科目, AVG(点数) FROM 成績 GROUP BY 科目' },
  { q: '生徒の名前と部活名を出そう（結合）。', hint: 'JOIN 部活 ON 生徒.部活番号 = 部活.部活番号', ans: 'SELECT 名前, 部活名 FROM 生徒 JOIN 部活 ON 生徒.部活番号 = 部活.部活番号' },
  { q: '部活ごとの人数を出そう。', hint: 'COUNT(*) と GROUP BY 部活名', ans: 'SELECT 部活名, COUNT(*) FROM 生徒 JOIN 部活 ON 生徒.部活番号 = 部活.部活番号 GROUP BY 部活名' },
  { q: '情報の点数が 80 点以上の生徒の名前と点数を出そう。', hint: "2 つの条件は AND でつなぐ", ans: "SELECT 名前, 点数 FROM 生徒 JOIN 成績 ON 生徒.生徒番号 = 成績.生徒番号 WHERE 科目 = '情報' AND 点数 >= 80" },
];
const state = { mode: 'block', sql: 'SELECT * FROM 生徒', task: 0, last: null };
const FMT = (v) => (v === null || v === undefined ? '<span class="note">NULL</span>' : esc(typeof v === 'number' ? Number(v.toFixed(2)) : v));
function exec() {
  try { const r = run(state.sql); state.last = r; $('msg').innerHTML = `<span class="pill ok">${r.rows.length} 行</span>`; $('res').innerHTML = `<tr>${r.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${r.rows.map((o) => `<tr>${r.cols.map((c) => `<td>${FMT(o[c])}</td>`).join('')}</tr>`).join('')}`; }
  catch (e) { state.last = null; $('msg').innerHTML = `<span class="pill warn">${esc(e.message)}</span>`; }
}
const allCols = () => { const f = $('bFrom').value, j = $('bJoin').value, c = DB[f].cols.slice(); if (j) DB[j].cols.forEach((x) => { if (!c.includes(x)) c.push(x); }); return c; };
const commonKey = (a, b) => DB[a].cols.find((c) => DB[b].cols.includes(c));
let colSel = new Set();
function fillBlocks(keep) {
  const f = $('bFrom').value;
  const joins = Object.keys(DB).filter((t) => t !== f && commonKey(f, t));
  const jv = $('bJoin').value; $('bJoin').innerHTML = `<option value="">なし</option>${joins.map((t) => `<option ${t === jv ? 'selected' : ''}>${t}</option>`).join('')}`;
  const cs = allCols(), opt = (id, first) => { const old = $(id).value; $(id).innerHTML = `<option value="">${first}</option>${cs.map((c) => `<option ${c === old ? 'selected' : ''}>${c}</option>`).join('')}`; };
  opt('bWcol', '条件なし'); opt('bGroup', 'なし'); opt('bAggCol', '＊（行の数）'); opt('bOrder', 'なし');
  const box = $('bCols'); box.innerHTML = ''; cs.forEach((c) => { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `<input type="checkbox" ${colSel.has(c) ? 'checked' : ''} aria-label="${c}">${c}`; l.querySelector('input').addEventListener('change', (e) => { if (e.target.checked) colSel.add(c); else colSel.delete(c); build(); }); box.append(l); });
}
const q2 = (c, f, j) => { if (!j) return c; const inF = DB[f].cols.includes(c), inJ = DB[j].cols.includes(c); return inF && inJ ? `${f}.${c}` : c; };
function build() {
  const f = $('bFrom').value, j = $('bJoin').value, cs = allCols(), sel = cs.filter((c) => colSel.has(c)).map((c) => q2(c, f, j)), agg = $('bAgg').value, g = $('bGroup').value;
  const items = sel.slice(); if (agg) { const ac = $('bAggCol').value; items.push(`${agg}(${ac ? q2(ac, f, j) : '*'})`); }
  let s = `SELECT ${items.length ? items.join(', ') : '*'}\nFROM ${f}`;
  if (j) { const k = commonKey(f, j); s += `\nJOIN ${j} ON ${f}.${k} = ${j}.${k}`; }
  const wc = $('bWcol').value, wv = $('bWval').value.trim();
  if (wc && wv !== '') s += `\nWHERE ${q2(wc, f, j)} ${$('bWop').value} ${/^[0-9.]+$/.test(wv) ? wv : `'${wv}'`}`;
  if (g) s += `\nGROUP BY ${q2(g, f, j)}`;
  const o = $('bOrder').value; if (o) s += `\nORDER BY ${q2(o, f, j)} ${$('bDir').value}`;
  state.sql = s; $('sql').value = s; exec();
}
function renderTask() { const t = TASKS[state.task % TASKS.length]; $('task').innerHTML = `<b>お題 ${state.task % TASKS.length + 1}：</b>${esc(t.q)}`; $('hint').textContent = ''; $('taskRes').textContent = ''; }
const same = (a, b) => { if (!a || a.rows.length !== b.rows.length || a.cols.length !== b.cols.length) return false; const sig = (r) => r.rows.map((o) => r.cols.map((c) => o[c]).map(String).sort().join('|')).sort().join('\n'); return sig(a) === sig(b); };
$('runBtn').addEventListener('click', () => { state.sql = $('sql').value; exec(); });
$('sql').addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { state.sql = $('sql').value; exec(); } });
const setMode = seg('modeSeg', (v) => { state.mode = v; $('blockBox').hidden = v !== 'block'; });
$('bFrom').innerHTML = Object.keys(DB).map((t) => `<option>${t}</option>`).join('');
for (const id of ['bFrom', 'bJoin']) $(id).addEventListener('change', () => { colSel = new Set(); fillBlocks(); build(); });
for (const id of ['bWcol', 'bWop', 'bGroup', 'bAgg', 'bAggCol', 'bOrder', 'bDir']) $(id).addEventListener('change', build);
$('bWval').addEventListener('input', build);
$('checkBtn').addEventListener('click', () => { state.sql = $('sql').value; exec(); const ok = same(state.last, run(TASKS[state.task % TASKS.length].ans)); $('taskRes').innerHTML = ok ? '<span class="pill ok">正解！</span>' : '<span class="pill warn">もう少し</span>'; });
$('nextBtn').addEventListener('click', () => { state.task++; renderTask(); });
$('hintBtn').addEventListener('click', () => { $('hint').textContent = TASKS[state.task % TASKS.length].hint; });
$('schema').innerHTML = Object.entries(DB).map(([t, d]) => `<button class="btn" data-t="${t}" style="justify-content:flex-start;font-size:.82rem;padding:4px 8px"><b>${t}</b>（${d.cols.join('・')}）</button>`).join('');
$('schema').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.sql = `SELECT * FROM ${b.dataset.t}`; $('sql').value = state.sql; exec(); });
fillBlocks(); $('sql').value = state.sql; exec(); renderTask();
window.Steps.init('sql-playground', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; setMode(v.mode); $('blockBox').hidden = v.mode !== 'block'; }
    if (v.sql) { state.sql = String(v.sql); $('sql').value = state.sql; exec(); }
    if (num(v.task)) { state.task = num(v.task) - 1; renderTask(); }
  }
});

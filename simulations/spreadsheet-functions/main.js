'use strict';

/*
 * 表計算の関数（情報Ⅰ (3)(4)）。教材用の小さな表計算。式を読みとって計算し、循環も見つける。eval は使わない。
 */
const { $, esc, num } = window.Kit;
const COLS = 'ABCDEFG', ROWS = 12;
const EX = {
  grade: { A1: '名前', B1: '国語', C1: '数学', D1: '合計', E1: '判定', A2: 'あおい', B2: 72, C2: 81, A3: 'けんた', B3: 55, C3: 64, A4: 'さくら', B4: 90, C4: 77, A5: 'だいち', B5: 41, C5: 52, A6: 'はる', B6: 68, C6: 95, A7: '平均' },
  shop: { A1: '商品', B1: '単価', C1: '個数', D1: '売上', F1: '商品', G1: '単価', F2: 'りんご', G2: 120, F3: 'みかん', G3: 80, F4: 'ぶどう', G4: 300, A2: 'りんご', C2: 5, A3: 'ぶどう', C3: 2, A4: 'みかん', C4: 10, A5: 'りんご', C5: 3, A6: '合計' },
  blank: {},
};
const TASKS = [
  { ex: 'grade', q: 'D2 に、あおいの合計を求める式を入れよう。', cell: 'D2', check: (g) => g('D2') === 153, hint: '=B2+C2 または =SUM(B2:C2)' },
  { ex: 'grade', q: 'D2 の式を「下へコピー」で D6 まで広げよう。', cell: 'D6', check: (g) => g('D6') === 163 && g('D3') === 119, hint: 'D2 を選んで「下へコピー」' },
  { ex: 'grade', q: 'B7 に国語の平均を求めよう。', cell: 'B7', check: (g) => Math.abs(g('B7') - 65.2) < 1e-6, hint: '=AVERAGE(B2:B6)' },
  { ex: 'grade', q: 'E2 に、合計が 120 以上なら「合格」、それ以外は「不合格」と出そう。', cell: 'E2', check: (g) => g('E2') === '合格', hint: '=IF(D2>=120,"合格","不合格")' },
  { ex: 'grade', q: 'G2 に、国語が 60 点以上の人の数を出そう。', cell: 'G2', check: (g) => g('G2') === 3, hint: '=COUNTIF(B2:B6,">=60")' },
  { ex: 'shop', q: 'B2 に、右の表から単価を引いてこよう（VLOOKUP）。', cell: 'B2', check: (g) => g('B2') === 120, hint: '=VLOOKUP(A2,$F$2:$G$4,2,FALSE)' },
  { ex: 'shop', q: 'D6 に、売上の合計を求めよう（先に単価と売上を入れる）。', cell: 'D6', check: (g) => g('D6') === 120 * 5 + 300 * 2 + 80 * 10 + 120 * 3, hint: '=SUM(D2:D5)' },
];
const state = { data: {}, sel: 'B2', task: 0 };
class FErr extends Error {}
function tok(s) { const o = []; let i = 0; while (i < s.length) { const c = s[i]; if (/\s/.test(c)) { i++; continue; } if (c === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw new FErr('" が閉じていない'); o.push({ t: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; } if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; o.push({ t: 'n', v: Number(s.slice(i, j)) }); i = j; continue; } const m = s.slice(i).match(/^\$?[A-Za-z]+\$?\d+/); if (m) { o.push({ t: 'c', v: m[0].toUpperCase().replace(/\$/g, '') }); i += m[0].length; continue; } const m2 = s.slice(i).match(/^[A-Za-z]+/); if (m2) { o.push({ t: 'f', v: m2[0].toUpperCase() }); i += m2[0].length; continue; } const two = s.slice(i, i + 2); if (['>=', '<=', '<>'].includes(two)) { o.push({ t: 'o', v: two }); i += 2; continue; } if ('+-*/()<>=,:^&'.includes(c)) { o.push({ t: 'o', v: c }); i++; continue; } throw new FErr(`「${c}」は使えない`); } return o; }
function evalF(src, get, stack) {
  const T = tok(src); let p = 0; const isO = (v) => T[p] && T[p].t === 'o' && T[p].v === v;
  const range = (a, b) => { const c0 = COLS.indexOf(a[0]), r0 = Number(a.slice(1)), c1 = COLS.indexOf(b[0]), r1 = Number(b.slice(1)), out = []; for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) { const row = []; for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) row.push(`${COLS[c]}${r}`); out.push(row); } return out; };
  function cmp() { let a = add(); while (T[p] && T[p].t === 'o' && ['=', '<', '>', '>=', '<=', '<>'].includes(T[p].v)) { const o = T[p++].v, b = add(); a = o === '=' ? a === b : o === '<>' ? a !== b : o === '<' ? a < b : o === '>' ? a > b : o === '>=' ? a >= b : a <= b; } return a; }
  function add() { let a = mul(); while (isO('+') || isO('-') || isO('&')) { const o = T[p++].v, b = mul(); a = o === '&' ? String(a ?? '') + String(b ?? '') : o === '+' ? nv(a) + nv(b) : nv(a) - nv(b); } return a; }
  function mul() { let a = un(); while (isO('*') || isO('/')) { const o = T[p++].v, b = un(); if (o === '/' && nv(b) === 0) throw new FErr('0 で割っている（#DIV/0!）'); a = o === '*' ? nv(a) * nv(b) : nv(a) / nv(b); } return a; }
  function un() { if (isO('-')) { p++; return -nv(un()); } return at(); }
  const nv = (v) => { if (v === '' || v === null || v === undefined) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const n = Number(v); if (Number.isNaN(n)) throw new FErr(`「${v}」は数ではない（#VALUE!）`); return n; };
  function args() { const list = []; p++; if (isO(')')) { p++; return list; } for (;;) { if (T[p] && T[p].t === 'c' && T[p + 1] && T[p + 1].v === ':') { const a = T[p].v; p += 2; const b = T[p].v; p++; list.push({ rng: range(a, b) }); } else list.push({ val: cmp() }); if (isO(',')) { p++; continue; } if (isO(')')) { p++; return list; } throw new FErr('かっこがおかしい'); } }
  const flat = (a) => a.flatMap((x) => (x.rng ? x.rng.flat().map((k) => get(k, stack)) : [x.val])), nums = (a) => flat(a).filter((v) => typeof v === 'number');
  const crit = (s) => { const m = String(s).match(/^(>=|<=|<>|>|<|=)?(.*)$/), op = m[1] || '=', v = m[2] === '' || Number.isNaN(Number(m[2])) ? m[2] : Number(m[2]); return (x) => { if (op === '=') return x === v; if (op === '<>') return x !== v; if (typeof x !== 'number') return false; return op === '>' ? x > v : op === '<' ? x < v : op === '>=' ? x >= v : x <= v; }; };
  function at() { const t = T[p]; if (!t) throw new FErr('式が途中で終わっている'); if (t.t === 'n' || t.t === 's') { p++; return t.v; } if (t.t === 'c') { p++; if (isO(':')) throw new FErr('範囲は関数の中で使う'); return get(t.v, stack); } if (isO('(')) { p++; const v = cmp(); if (!isO(')')) throw new FErr(') が足りない'); p++; return v; } if (t.t === 'f') { p++; if (t.v === 'TRUE') return true; if (t.v === 'FALSE') return false; if (!isO('(')) throw new FErr(`${t.v} の後に ( が必要`); const a = args(), N = nums(a); switch (t.v) { case 'SUM': return N.reduce((s, v) => s + v, 0); case 'AVERAGE': if (!N.length) throw new FErr('数がない（#DIV/0!）'); return N.reduce((s, v) => s + v, 0) / N.length; case 'MAX': return N.length ? Math.max(...N) : 0; case 'MIN': return N.length ? Math.min(...N) : 0; case 'COUNT': return N.length; case 'COUNTIF': { const c = crit(a[1].val); return a[0].rng.flat().map((k) => get(k, stack)).filter(c).length; } case 'IF': return a[0].val ? a[1].val : (a[2] ? a[2].val : false); case 'ROUND': { const k = 10 ** (a[1] ? a[1].val : 0); return Math.round(a[0].val * k) / k; } case 'RANK': { const v = a[0].val, vs = a[1].rng.flat().map((k) => get(k, stack)).filter((x) => typeof x === 'number'); return 1 + vs.filter((x) => x > v).length; } case 'VLOOKUP': { const key = a[0].val, tb = a[1].rng, col = a[2].val - 1; for (const row of tb) if (get(row[0], stack) === key) return get(row[col], stack); throw new FErr(`${key} が表にない（#N/A）`); } default: throw new FErr(`関数 ${t.v} はありません`); } } throw new FErr('式がおかしい'); }
  const v = cmp(); if (p < T.length) throw new FErr('式の終わりがおかしい'); return v;
}
const memo = new Map();
function val(k, stack = new Set()) { if (memo.has(k)) return memo.get(k); const raw = state.data[k]; if (raw === undefined || raw === '') return ''; if (typeof raw === 'string' && raw.startsWith('=')) { if (stack.has(k)) throw new FErr('自分を参照している（循環参照）'); stack.add(k); const v = evalF(raw.slice(1), val, stack); stack.delete(k); memo.set(k, v); return v; } const n = Number(raw); return raw !== '' && !Number.isNaN(n) && typeof raw !== 'boolean' ? n : raw; }
const safe = (k) => { try { return { v: val(k) }; } catch (e) { return { e: e.message }; } };
const fmtV = (v) => (typeof v === 'number' ? String(Number(v.toFixed(3))) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v);
function shift(f, dr) { return f.replace(/("[^"]*")|(\$?)([A-Za-z]+)(\$?)(\d+)/g, (m, str, c1, col, r1, row) => { if (str) return str; if (r1) return m; return `${c1}${col}${Number(row) + dr}`; }); }
function render() {
  memo.clear();
  let h = `<tr><th></th>${[...COLS].map((c) => `<th>${c}</th>`).join('')}</tr>`;
  for (let r = 1; r <= ROWS; r++) { h += `<tr><th>${r}</th>`; for (const c of COLS) { const k = `${c}${r}`, s = safe(k), isF = String(state.data[k] ?? '').startsWith('='); h += `<td data-k="${k}" class="${s.e ? 'bad' : ''}" style="cursor:cell;min-width:4.2em;${k === state.sel ? 'outline:2px solid #1f7ad1;outline-offset:-2px;' : ''}${isF && !s.e ? 'background:#f2f8ff;' : ''}">${s.e ? '#エラー' : esc(fmtV(s.v))}</td>`; } h += '</tr>'; }
  $('sheet').innerHTML = h;
  $('cellName').textContent = state.sel; if (document.activeElement !== $('fx')) $('fx').value = state.data[state.sel] ?? '';
  const s = safe(state.sel), raw = state.data[state.sel];
  $('explain').innerHTML = s.e ? `<span class="pill warn">エラー</span> ${esc(s.e)}` : typeof raw === 'string' && raw.startsWith('=') ? `<span class="mono">${esc(raw)}</span> の答え ＝ <b>${esc(fmtV(s.v))}</b>` : 'セルを押して、上の欄に数や式を入れよう。';
  const t = TASKS[state.task % TASKS.length]; $('task').innerHTML = `<b>お題 ${state.task % TASKS.length + 1}：</b>${esc(t.q)}`;
  let ok = false; try { ok = t.check((k) => val(k)); } catch { ok = false; } $('taskRes').innerHTML = ok ? '<span class="pill ok">できた！</span>' : '';
}
function load(k, keep) { state.data = { ...EX[k] }; $('exSel').value = k; state.sel = 'B2'; render(); }
$('sheet').addEventListener('click', (e) => { const td = e.target.closest('td[data-k]'); if (!td) return; const v = $('fx').value; if (document.activeElement === $('fx') && v.startsWith('=') && state.sel !== td.dataset.k) { $('fx').value = v + td.dataset.k; $('fx').focus(); return; } state.sel = td.dataset.k; render(); });
$('fx').addEventListener('input', (e) => { const v = e.target.value; if (v === '') delete state.data[state.sel]; else state.data[state.sel] = v; render(); });
$('fx').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const r = Number(state.sel.slice(1)); if (r < ROWS) state.sel = `${state.sel[0]}${r + 1}`; $('fx').blur(); render(); } });
$('fillBtn').addEventListener('click', () => { const v = state.data[state.sel]; if (!v) return; const c = state.sel[0], r0 = Number(state.sel.slice(1)); let last = r0; for (let r = r0 + 1; r <= ROWS; r++) { const left = COLS.indexOf(c) > 0 ? state.data[`${COLS[COLS.indexOf(c) - 1]}${r}`] : undefined; const a = state.data[`A${r}`]; if (a === undefined || a === '平均' || a === '合計' || left === undefined) break; last = r; } for (let r = r0 + 1; r <= last; r++) state.data[`${c}${r}`] = typeof v === 'string' && v.startsWith('=') ? shift(v, r - r0) : v; render(); });
$('exSel').addEventListener('change', (e) => load(e.target.value));
$('hintBtn').addEventListener('click', () => { $('hint').textContent = TASKS[state.task % TASKS.length].hint; });
$('nextBtn').addEventListener('click', () => { state.task++; $('hint').textContent = ''; const t = TASKS[state.task % TASKS.length]; if (t.ex !== $('exSel').value) load(t.ex); state.sel = t.cell; render(); });
load('grade');
window.Steps.init('spreadsheet-functions', (v, { entered }) => {
  if (entered) { if (v.ex) load(v.ex); if (num(v.task)) { state.task = num(v.task) - 1; const t = TASKS[state.task % TASKS.length]; if (t.ex !== $('exSel').value) load(t.ex); state.sel = t.cell; $('hint').textContent = ''; render(); } }
});

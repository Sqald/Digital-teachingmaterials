'use strict';

/*
 * 試験の擬似言語を動かす。基本情報技術者試験の擬似言語のおもな書き方（型つきの宣言・←・if/elseif/else・while・do-while・for（増やす・減らす）・return・配列 {…}（1 から数える）・要素数・× ÷ mod・＝ ≠ ≦ ≧・and/or/not・関数の呼び出しと再帰）を、自作の解析器で本当に実行する。1 行ごとに呼び出しの積み重なりと変数を記録して、もどれるようにする。÷ は整数型の変数に入れるときに切り捨てる。
 */
const { $, esc, num } = window.Kit;
const PRE = {
  sum: ['配列の合計（for）', `○整数型: sum(整数型の配列: a)
  整数型: i, s ← 0
  for (i を 1 から aの要素数 まで 1 ずつ増やす)
    s ← s + a[i]
  endfor
  return s`, 'sum({3, 1, 4, 1, 5})'],
  max: ['最大値（if）', `○整数型: maxOf(整数型の配列: a)
  整数型: i, m ← a[1]
  for (i を 2 から aの要素数 まで 1 ずつ増やす)
    if (a[i] > m)
      m ← a[i]
    endif
  endfor
  return m`, 'maxOf({4, 9, 2, 7})'],
  fact: ['階乗（再帰）', `○整数型: fact(整数型: n)
  if (n ≦ 1)
    return 1
  endif
  return n × fact(n − 1)`, 'fact(4)'],
  gcd: ['最大公約数（while・mod）', `○整数型: gcd(整数型: x, 整数型: y)
  整数型: r
  while (y ≠ 0)
    r ← x mod y
    x ← y
    y ← r
  endwhile
  return x`, 'gcd(48, 18)'],
  sort: ['バブルソート（二重の for）', `○整数型の配列: bubble(整数型の配列: a)
  整数型: i, j, t
  for (i を aの要素数 から 2 まで 1 ずつ減らす)
    for (j を 1 から i − 1 まで 1 ずつ増やす)
      if (a[j] > a[j + 1])
        t ← a[j]
        a[j] ← a[j + 1]
        a[j + 1] ← t
      endif
    endfor
  endfor
  return a`, 'bubble({5, 2, 4, 1})'],
  bin: ['2 進数のけたの数（do-while・÷）', `○整数型: digits(整数型: n)
  整数型: k ← 0
  do
    n ← n ÷ 2
    k ← k + 1
  while (n > 0)
  return k`, 'digits(13)'],
};
const state = { pre: 'fact', src: PRE.fact[1], call: PRE.fact[2], trace: [], k: 0, err: null, res: undefined };
const lesson = { answer: 'show' };
class Err extends Error { constructor(m, line) { super(m); this.line = line; } }
// ---- 式 ----
function lex(s, line) {
  s = s.replace(/(\S+?)の要素数/g, '要素数($1)').replace(/<=/g, '≦').replace(/>=/g, '≧').replace(/!=/g, '≠').replace(/≤/g, '≦').replace(/≥/g, '≧').replace(/\*/g, '×').replace(/\//g, '÷').replace(/[-－]/g, '−').replace(/＋/g, '+').replace(/＝/g, '=').replace(/[＜]/g, '<').replace(/[＞]/g, '>');
  const T = [], re = /\s*(?:(\d+\.\d+|\d+)|("[^"]*")|([A-Za-z_぀-ヿ一-鿿][\w぀-ヿ一-鿿]*)|(≦|≧|≠|[+−×÷=<>()\[\]{},]))/y; let i = 0;
  while (i < s.length) { re.lastIndex = i; const m = re.exec(s); if (!m || m[0].trim() === '' && re.lastIndex === i) { if (/^\s*$/.test(s.slice(i))) break; throw new Err(`「${s.slice(i).trim()[0]}」が読めない`, line); } i = re.lastIndex; if (m[1]) T.push({ t: 'num', v: Number(m[1]), real: m[1].includes('.') }); else if (m[2]) T.push({ t: 'str', v: m[2].slice(1, -1) }); else if (m[3]) T.push({ t: ['mod', 'and', 'or', 'not', 'true', 'false', '未定義'].includes(m[3]) ? m[3] : 'id', v: m[3] }); else if (m[4]) T.push({ t: m[4] }); if (/^\s*$/.test(s.slice(i))) break; }
  return T;
}
function parseExpr(s, line) {
  const T = lex(s, line); let p = 0; const peek = () => T[p] || { t: 'eof' }, eat = (t) => { if (peek().t !== t) throw new Err(`「${t}」がほしい所に「${peek().v ?? peek().t}」がある`, line); return T[p++]; };
  const bin = (next, ops) => () => { let a = next(); while (ops.includes(peek().t)) { const op = T[p++].t; a = { k: 'bin', op, a, b: next() }; } return a; };
  const primary = () => { const t = peek(); if (t.t === 'num') { p++; return { k: 'lit', v: t.v }; } if (t.t === 'str') { p++; return { k: 'lit', v: t.v }; } if (t.t === 'true' || t.t === 'false') { p++; return { k: 'lit', v: t.t === 'true' }; } if (t.t === '未定義') { p++; return { k: 'lit', v: undefined }; } if (t.t === '(') { p++; const e = or(); eat(')'); return e; } if (t.t === '{') { p++; const items = []; if (peek().t !== '}') { items.push(or()); while (peek().t === ',') { p++; items.push(or()); } } eat('}'); return { k: 'arr', items }; } if (t.t === 'id') { p++; if (peek().t === '(') { p++; const args = []; if (peek().t !== ')') { args.push(or()); while (peek().t === ',') { p++; args.push(or()); } } eat(')'); let e = { k: 'call', name: t.v, args }; while (peek().t === '[') { p++; e = { k: 'idx', a: e, i: or() }; eat(']'); } return e; } let e = { k: 'var', name: t.v }; while (peek().t === '[') { p++; e = { k: 'idx', a: e, i: or() }; eat(']'); } return e; } throw new Err(`式が読めない（「${t.v ?? t.t}」）`, line); };
  const unary = () => { if (peek().t === 'not') { p++; return { k: 'not', a: unary() }; } if (peek().t === '−') { p++; return { k: 'neg', a: unary() }; } if (peek().t === '+') { p++; return unary(); } return primary(); };
  const mul = bin(unary, ['×', '÷', 'mod']), add = bin(mul, ['+', '−']), rel = bin(add, ['=', '≠', '<', '>', '≦', '≧']), and = bin(rel, ['and']), or = bin(and, ['or']);
  const e = or(); if (p < T.length) throw new Err(`「${T[p].v ?? T[p].t}」がよけい`, line); return e;
}
// ---- 文 ----
const TYPE = /^((?:整数型|実数型|文字列型|論理型)(?:の配列)*)\s*[:：]\s*(.+)$/;
function splitTop(s) { const out = []; let d = 0, cur = ''; for (const c of s) { if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur); return out.map((x) => x.trim()); }
function parseProgram(src) {
  const lines = src.split('\n'), procs = {}, main = { body: [] }; let stack = [{ body: main.body, kind: 'top' }];
  const top = () => stack[stack.length - 1];
  lines.forEach((raw, idx) => {
    const ln = idx + 1, s = raw.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '').trim(); if (!s) return; let m;
    if ((m = s.match(/^○\s*(?:([^:：]+?)\s*[:：]\s*)?([^(（\s]+)\s*[(（](.*)[)）]$/))) { const params = m[3].trim() ? splitTop(m[3]).map((p) => { const q = p.match(TYPE); if (!q) throw new Err(`引数「${p}」の形がちがう`, ln); return { type: q[1], name: q[2].trim() }; }) : []; const pr = { name: m[2], ret: m[1] || null, params, body: [], line: ln }; procs[m[2]] = pr; stack = [{ body: pr.body, kind: 'proc' }]; return; }
    if ((m = s.match(/^if\s*\((.*)\)$/))) { const st = { k: 'if', line: ln, arms: [{ c: parseExpr(m[1], ln), body: [], line: ln }], else: null }; top().body.push(st); stack.push({ body: st.arms[0].body, kind: 'if', st }); return; }
    if ((m = s.match(/^elseif\s*\((.*)\)$/))) { const f = top(); if (f.kind !== 'if') throw new Err('elseif の前に if がない', ln); stack.pop(); const arm = { c: parseExpr(m[1], ln), body: [], line: ln }; f.st.arms.push(arm); stack.push({ body: arm.body, kind: 'if', st: f.st }); return; }
    if (s === 'else') { const f = top(); if (f.kind !== 'if') throw new Err('else の前に if がない', ln); stack.pop(); f.st.else = []; f.st.elseLine = ln; stack.push({ body: f.st.else, kind: 'if', st: f.st }); return; }
    if (s === 'endif') { if (top().kind !== 'if') throw new Err('endif に合う if がない', ln); stack.pop(); return; }
    if ((m = s.match(/^while\s*\((.*)\)$/))) { if (top().kind === 'do') { const f = stack.pop(); f.st.c = parseExpr(m[1], ln); f.st.endLine = ln; return; } const st = { k: 'while', line: ln, c: parseExpr(m[1], ln), body: [] }; top().body.push(st); stack.push({ body: st.body, kind: 'while' }); return; }
    if (s === 'endwhile') { if (top().kind !== 'while') throw new Err('endwhile に合う while がない', ln); stack.pop(); return; }
    if (s === 'do') { const st = { k: 'do', line: ln, body: [] }; top().body.push(st); stack.push({ body: st.body, kind: 'do', st }); return; }
    if ((m = s.match(/^for\s*\((.+)\)$/))) { const q = m[1].match(/^(\S+)\s*を\s*(.+?)\s*から\s*(.+?)\s*まで\s*(.+?)\s*ずつ(増やす|減らす)$/); if (!q) throw new Err('for の形は「i を 1 から n まで 1 ずつ増やす」', ln); const st = { k: 'for', line: ln, v: q[1], a: parseExpr(q[2], ln), b: parseExpr(q[3], ln), d: parseExpr(q[4], ln), dec: q[5] === '減らす', body: [] }; top().body.push(st); stack.push({ body: st.body, kind: 'for' }); return; }
    if (s === 'endfor') { if (top().kind !== 'for') throw new Err('endfor に合う for がない', ln); stack.pop(); return; }
    if ((m = s.match(/^return(?:\s+(.+))?$/))) { top().body.push({ k: 'ret', line: ln, e: m[1] ? parseExpr(m[1], ln) : null }); return; }
    if ((m = s.match(TYPE))) { splitTop(m[2]).forEach((d) => { const q = d.match(/^([^←\s]+)\s*(?:←\s*(.+))?$/); if (!q) throw new Err(`「${d}」の形がちがう`, ln); top().body.push({ k: 'decl', line: ln, type: m[1], name: q[1], e: q[2] ? parseExpr(q[2], ln) : null }); }); return; }
    if ((m = s.match(/^(.+?)\s*←\s*(.+)$/))) { top().body.push({ k: 'set', line: ln, lhs: parseExpr(m[1], ln), e: parseExpr(m[2], ln) }); return; }
    if (/^[^\s(]+\s*\(.*\)$/.test(s)) { top().body.push({ k: 'expr', line: ln, e: parseExpr(s, ln) }); return; }
    throw new Err('この行が読めない', ln);
  });
  if (stack.length > 1) throw new Err(`${stack[stack.length - 1].kind} が閉じていない`, lines.length);
  return { procs, main };
}
// ---- 実行 ----
class Ret { constructor(v) { this.v = v; } }
function run(prog, callSrc) {
  const trace = [], frames = [], LIMIT = 3000; let steps = 0;
  const snap = (line, msg) => { if (++steps > LIMIT) throw new Err(`${LIMIT} 行をこえたので止めた（くり返しが終わらない？）`, line); trace.push({ line, msg, frames: frames.map((f) => ({ name: f.name, vars: Object.fromEntries(Object.entries(f.vars).map(([k, v]) => [k, clone(v)])), types: { ...f.types } })) }); };
  const F = () => frames[frames.length - 1];
  const look = (name, line) => { if (!(name in F().vars)) throw new Err(`変数「${name}」が宣言されていない`, line); return F().vars[name]; };
  const ev = (e, line) => {
    switch (e.k) {
      case 'lit': return e.v;
      case 'arr': return e.items.map((x) => ev(x, line));
      case 'var': return look(e.name, line);
      case 'idx': { const a = ev(e.a, line), i = ev(e.i, line); if (!Array.isArray(a)) throw new Err('配列ではないものに [ ] を使った', line); if (!Number.isInteger(i) || i < 1 || i > a.length) throw new Err(`添字 ${i} が範囲（1〜${a.length}）の外`, line); return a[i - 1]; }
      case 'not': return !ev(e.a, line);
      case 'neg': return -ev(e.a, line);
      case 'call': { if (e.name === '要素数') { const a = ev(e.args[0], line); if (!Array.isArray(a)) throw new Err('要素数は配列に使う', line); return a.length; } return call(e.name, e.args.map((x) => ev(x, line)), line); }
      case 'bin': { const a = ev(e.a, line); if (e.op === 'and' && !a) return false; if (e.op === 'or' && a) return true; const b = ev(e.b, line); switch (e.op) { case '+': return a + b; case '−': return a - b; case '×': return a * b; case '÷': if (b === 0) throw new Err('0 で割った', line); return a / b; case 'mod': if (b === 0) throw new Err('0 で割った', line); return a - b * Math.trunc(a / b); case '=': return a === b; case '≠': return a !== b; case '<': return a < b; case '>': return a > b; case '≦': return a <= b; case '≧': return a >= b; case 'and': return !!b; case 'or': return !!b; } }
    }
    throw new Err('式が読めない', line);
  };
  const fit = (type, v) => (type === '整数型' && typeof v === 'number' ? Math.trunc(v) : v);
  const assign = (lhs, v, line) => { if (lhs.k === 'var') { look(lhs.name, line); F().vars[lhs.name] = fit(F().types[lhs.name], v); return; } if (lhs.k === 'idx') { const a = ev(lhs.a, line), i = ev(lhs.i, line); if (!Array.isArray(a)) throw new Err('配列ではない', line); if (!Number.isInteger(i) || i < 1 || i > a.length) throw new Err(`添字 ${i} が範囲（1〜${a.length}）の外`, line); a[i - 1] = typeof v === 'number' && lhs.a.k === 'var' && /^整数型/.test(F().types[lhs.a.name] || '') ? Math.trunc(v) : v; return; } throw new Err('← の左に入れられない', line); };
  const exec = (body) => { for (const st of body) execOne(st); };
  const execOne = (st) => {
    switch (st.k) {
      case 'decl': { F().types[st.name] = st.type; F().vars[st.name] = st.e ? fit(st.type, clone(ev(st.e, st.line))) : /配列/.test(st.type) ? [] : undefined; snap(st.line, `${st.name} を作った`); return; }
      case 'set': { const v = clone(ev(st.e, st.line)); assign(st.lhs, v, st.line); snap(st.line, `← で入れた`); return; }
      case 'expr': ev(st.e, st.line); snap(st.line, '呼び出した'); return;
      case 'ret': { const v = st.e ? ev(st.e, st.line) : undefined; snap(st.line, `${show(v)} を返す`); throw new Ret(v); }
      case 'if': { for (const arm of st.arms) { const c = ev(arm.c, arm.line); snap(arm.line, `条件は ${c ? '真' : '偽'}`); if (c) { exec(arm.body); return; } } if (st.else) { snap(st.elseLine, 'else へ'); exec(st.else); } return; }
      case 'while': { while (true) { const c = ev(st.c, st.line); snap(st.line, `条件は ${c ? '真 → くり返す' : '偽 → 終わり'}`); if (!c) return; exec(st.body); } }
      case 'do': { while (true) { snap(st.line, 'do'); exec(st.body); const c = ev(st.c, st.endLine); snap(st.endLine, `条件は ${c ? '真 → もう一度' : '偽 → 終わり'}`); if (!c) return; } }
      case 'for': { const a = ev(st.a, st.line), b = ev(st.b, st.line), d = ev(st.d, st.line); look(st.v, st.line); for (let i = a; st.dec ? i >= b : i <= b; i = st.dec ? i - d : i + d) { F().vars[st.v] = i; snap(st.line, `${st.v} ＝ ${i}`); exec(st.body); } snap(st.line, 'くり返し終わり'); return; }
    }
  };
  const call = (name, args, line) => { const pr = prog.procs[name]; if (!pr) throw new Err(`関数「${name}」がない`, line); if (args.length !== pr.params.length) throw new Err(`${name} の引数の数がちがう`, line); if (frames.length > 60) throw new Err('呼び出しが深すぎる', line); const fr = { name: `${name}(${args.map(show).join(', ')})`, vars: {}, types: {} }; pr.params.forEach((p, i) => { fr.types[p.name] = p.type; fr.vars[p.name] = fit(p.type, args[i]); }); frames.push(fr); snap(pr.line, `${name} を呼び出した`); let rv; try { exec(pr.body); } catch (e) { if (e instanceof Ret) rv = e.v; else throw e; } frames.pop(); if (frames.length) snap(line, `${name} から ${show(rv)} がもどった`); return rv; };
  frames.push({ name: 'はじめ', vars: {}, types: {} });
  exec(prog.main.body);
  let res; if (callSrc.trim()) res = ev(parseExpr(callSrc, 0), 0);
  frames.pop(); trace.push({ line: 0, msg: `終わり。結果 ${show(res)}`, frames: [] });
  return { trace, res };
}
const clone = (v) => (Array.isArray(v) ? v.map(clone) : v);
const show = (v) => (v === undefined ? '未定義' : Array.isArray(v) ? `{${v.map(show).join(', ')}}` : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(6))) : typeof v === 'boolean' ? (v ? 'true' : 'false') : `"${v}"`);
function build() { state.err = null; state.trace = []; state.res = undefined; try { const P = parseProgram(state.src), R = run(P, state.call); state.trace = R.trace; state.res = R.res; } catch (e) { if (!(e instanceof Err)) throw e; state.err = e; } state.k = Math.min(state.k, Math.max(0, state.trace.length - 1)); }
function render() {
  const hide = lesson.answer !== 'show', T = state.trace, k = Math.min(state.k, Math.max(0, T.length - 1)), cur = T[k], prev = T[k - 1], lines = state.src.split('\n');
  $('code').innerHTML = lines.map((l, i) => `<div class="${cur && cur.line === i + 1 ? 'now' : ''} ${state.err && state.err.line === i + 1 ? 'err' : ''}"><span class="ln">${i + 1}</span>${esc(l)}</div>`).join('');
  $('kR').max = Math.max(1, T.length - 1); $('kR').value = k; $('kV').textContent = `${k} ／ ${Math.max(0, T.length - 1)}`;
  if (document.activeElement !== $('callIn')) $('callIn').value = state.call; if (document.activeElement !== $('src')) $('src').value = state.src;
  if (state.err && !T.length) { $('frames').innerHTML = ''; $('sR').textContent = '—'; $('sN').textContent = '—'; $('calc').innerHTML = `<span class="pill warn">エラー</span> ${state.err.line ? `${state.err.line} 行目：` : ''}${esc(state.err.message)}`; return; }
  const fs = cur ? cur.frames : [];
  $('frames').innerHTML = fs.length ? fs.slice().reverse().map((f, n) => { const pf = prev && prev.frames[fs.length - 1 - n]; return `<div class="fr ${n === 0 ? 'top' : ''}"><span class="nm">${esc(f.name)}</span>　${Object.entries(f.vars).map(([nm, v]) => { const chg = pf && pf.name === f.name && show(pf.vars[nm]) !== show(v); return `<span class="${chg && !hide ? 'chg' : ''}">${esc(nm)} ＝ ${hide ? '？' : esc(show(v))}</span>`; }).join('　') || '（変数なし）'}</div>`; }).join('') : '（呼び出しなし）';
  const end = k === T.length - 1;
  $('sR').textContent = hide && !end ? '？' : end ? show(state.res) : '…'; $('sN').textContent = `${T.filter((t) => t.line).length} 行`;
  $('calc').innerHTML = state.err ? `<span class="pill warn">エラー</span> ${state.err.line} 行目：${esc(state.err.message)}（そこまでは実行した）` : cur ? `${cur.line ? `${cur.line} 行目：` : ''}${hide && !end ? '次はどうなる？' : esc(cur.msg)}` : '';
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; state.pre = e.target.value; state.src = p[1]; state.call = p[2]; state.k = 0; build(); render(); });
$('runBtn').addEventListener('click', () => { state.call = $('callIn').value; state.k = 0; build(); render(); });
$('callIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('runBtn').click(); });
$('srcBtn').addEventListener('click', () => { state.src = $('src').value; state.k = 0; build(); render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); render(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(state.trace.length - 1, state.k + 1); render(); });
$('endBtn').addEventListener('click', () => { state.k = state.trace.length - 1; render(); });
$('preSel').value = state.pre; build(); render();
window.Steps.init('fe-pseudocode', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.pre = v.pre; $('preSel').value = v.pre; state.src = PRE[v.pre][1]; state.call = PRE[v.pre][2]; } if (v.call) state.call = v.call; build(); state.k = v.at === 'end' ? state.trace.length - 1 : 0; }
  render();
});

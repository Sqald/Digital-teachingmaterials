'use strict';

/*
 * 共通テスト用プログラム表記（DNCL）を読みとって実行する（eval は使わない）
 *   DNCL.parse(src)        … 文の木（AST）を返す。まちがいは DNCL.Err（line つき）を投げる
 *   new DNCL.Session(src)  … 1 行ずつ実行する。step() で次の行まで進み、frames（変数）・output（表示）・line（次に実行する行）が読める
 *
 * 書ける文：
 *   x = 3 ／ Data = [1, 2, 3] ／ Data[0] = 5 ／ x = 1, y = 2 ／ x を 1 増やす
 *   表示する(x, "こんにちは")
 *   もし x < 3 ならば: … そうでなくもし … ならば: … そうでなければ:
 *   i を 1 から 10 まで 1 ずつ増やしながら,繰り返す:   （減らしながら も可）
 *   x < 10 の間,繰り返す:
 *   関数 f(a, b) を定義する: … 返す(a + b)
 *   Data のすべての要素に 0 を代入する
 * 式：+ - * / ÷（整数の商） %（余り） **（べき）、比較 == != > >= < <=、かつ または でない
 * 組みこみ関数：要素数(配列)、整数(x)、乱数()、乱数(a, b)、二進(x)、文字数(s)、最大(…)、最小(…)、切り捨て(x)、絶対値(x)、追加(配列, x)
 */
(function () {
  class Err extends Error { constructor(msg, line) { super(msg); this.line = line; } }

  // 全角をそろえる（文字列の "…" の中はそのまま）
  function normalize(line) {
    return line.split(/("[^"]*"|「[^」]*」)/).map((p, i) => (i % 2 ? p : p.normalize('NFKC').replace(/×/g, '*').replace(/，/g, ','))).join('');
  }

  function tokenize(s, line) {
    const out = []; let i = 0;
    const idStart = /[A-Za-z_゠-ヿ一-鿿]/, idCont = /[A-Za-z0-9_゠-ヿ一-鿿]/;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; out.push({ t: 'num', v: Number(s.slice(i, j)) }); i = j; continue; }
      if (c === '"' || c === '「') { const close = c === '"' ? '"' : '」', j = s.indexOf(close, i + 1); if (j < 0) throw new Err('文字列の閉じる " がありません', line); out.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      if (s.startsWith('かつ', i)) { out.push({ t: 'op', v: 'かつ' }); i += 2; continue; }
      if (s.startsWith('または', i)) { out.push({ t: 'op', v: 'または' }); i += 3; continue; }
      if (s.startsWith('でない', i)) { out.push({ t: 'op', v: 'でない' }); i += 3; continue; }
      if (idStart.test(c)) {
        // 「前へ」「ペンを上げる」のように途中にひらがなが入る名前も読む（「かつ」などの前で切る）
        const hira = /[ぁ-ゖ]/, stop = (k) => s.startsWith('かつ', k) || s.startsWith('または', k) || s.startsWith('でない', k);
        let j = i + 1;
        while (j < s.length && (idCont.test(s[j]) || (hira.test(s[j]) && !stop(j)))) j++;
        out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue;
      }
      const two = s.slice(i, i + 2);
      if (['==', '!=', '>=', '<=', '**'].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/÷%<>()[],='.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
      throw new Err(`「${c}」は使えません`, line);
    }
    return out;
  }

  function parseExpr(src, line) {
    const toks = tokenize(src, line); let p = 0;
    const peek = () => toks[p], isOp = (v) => toks[p] && toks[p].t === 'op' && toks[p].v === v;
    const eat = (v) => { if (!isOp(v)) throw new Err(`「${v}」が足りません`, line); p++; };
    function or() { let a = and(); while (isOp('または')) { p++; a = { k: 'bin', op: 'または', a, b: and() }; } return a; }
    function and() { let a = cmp(); while (isOp('かつ')) { p++; a = { k: 'bin', op: 'かつ', a, b: cmp() }; } return a; }
    function cmp() { let a = add(); while (peek() && peek().t === 'op' && ['==', '!=', '>', '>=', '<', '<='].includes(peek().v)) { const op = toks[p++].v; a = { k: 'bin', op, a, b: add() }; } if (isOp('でない')) { p++; a = { k: 'not', a }; } return a; }
    function add() { let a = mul(); while (isOp('+') || isOp('-')) { const op = toks[p++].v; a = { k: 'bin', op, a, b: mul() }; } return a; }
    function mul() { let a = pow(); while (isOp('*') || isOp('/') || isOp('÷') || isOp('%')) { const op = toks[p++].v; a = { k: 'bin', op, a, b: pow() }; } return a; }
    function pow() { const a = unary(); if (isOp('**')) { p++; return { k: 'bin', op: '**', a, b: pow() }; } return a; }
    function unary() { if (isOp('-')) { p++; return { k: 'neg', a: unary() }; } return post(); }
    function post() {
      let a = atom();
      while (isOp('[')) { p++; const i = or(); eat(']'); a = { k: 'idx', a, i }; }
      return a;
    }
    function atom() {
      const t = peek();
      if (!t) throw new Err('式が途中で終わっています', line);
      if (t.t === 'num' || t.t === 'str') { p++; return { k: 'lit', v: t.v }; }
      if (t.t === 'id') { p++; if (isOp('(')) { p++; const args = []; if (!isOp(')')) { args.push(or()); while (isOp(',')) { p++; args.push(or()); } } eat(')'); return { k: 'call', name: t.v, args }; } return { k: 'var', name: t.v }; }
      if (isOp('(')) { p++; const e = or(); eat(')'); return e; }
      if (isOp('[')) { p++; const items = []; if (!isOp(']')) { items.push(or()); while (isOp(',')) { p++; items.push(or()); } } eat(']'); return { k: 'arr', items }; }
      throw new Err(`「${t.v}」の位置がまちがっています`, line);
    }
    const e = or();
    if (p < toks.length) throw new Err(`「${toks[p].v}」の前で式が切れています`, line);
    return e;
  }

  // 文字列の外にある、かっこの外の文字で分ける
  function splitTop(s, ch) {
    const out = []; let d = 0, q = null, last = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"') { q = '"'; continue; }
      if (c === '「') { q = '」'; continue; }
      if ('([ '.includes(c) && c !== ' ') d++;
      if (')]'.includes(c)) d--;
      if (c === ch && d === 0) { out.push(s.slice(last, i)); last = i + 1; }
    }
    out.push(s.slice(last));
    return out;
  }
  function assignIndex(s) {
    let d = 0, q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"') { q = '"'; continue; }
      if (c === '「') { q = '」'; continue; }
      if ('(['.includes(c)) d++;
      if (')]'.includes(c)) d--;
      if (c === '=' && d === 0 && s[i + 1] !== '=' && !'=!<>'.includes(s[i - 1] || ' ')) return i;
    }
    return -1;
  }

  function parseStatement(text, line) {
    let m;
    if ((m = text.match(/^もし\s*(.+?)\s*ならば\s*:?$/))) return { k: 'if', cond: parseExpr(m[1], line), line, condText: m[1] };
    if ((m = text.match(/^そうでなくもし\s*(.+?)\s*ならば\s*:?$/))) return { k: 'elif', cond: parseExpr(m[1], line), line, condText: m[1] };
    if (/^そうでなければ\s*:?$/.test(text)) return { k: 'else', line };
    if ((m = text.match(/^([A-Za-z_゠-ヿ一-鿿][\w゠-ヿ一-鿿]*)\s*を\s*(.+?)\s*から\s*(.+?)\s*まで\s*(.+?)\s*ずつ\s*(増やし|減らし)ながら\s*[,、]?\s*繰り返す\s*:?$/))) return { k: 'for', name: m[1], from: parseExpr(m[2], line), to: parseExpr(m[3], line), step: parseExpr(m[4], line), down: m[5] === '減らし', line, text: `${m[1]} を ${m[2]} から ${m[3]} まで ${m[4]} ずつ${m[5]}ながら` };
    if ((m = text.match(/^(.+?)\s*の間\s*[,、]?\s*繰り返す\s*:?$/))) return { k: 'while', cond: parseExpr(m[1], line), line, condText: m[1] };
    if ((m = text.match(/^関数\s+([^\s(]+)\s*\((.*)\)\s*(を定義する)?\s*:?$/))) return { k: 'func', name: m[1], params: m[2].split(',').map((x) => x.trim()).filter(Boolean), line };
    if ((m = text.match(/^返す\s*\((.*)\)$/))) return { k: 'ret', value: m[1].trim() ? parseExpr(m[1], line) : null, line, text };
    if ((m = text.match(/^表示する\s*\((.*)\)$/))) return { k: 'print', args: splitTop(m[1], ',').map((a) => parseExpr(a, line)), line, text };
    if ((m = text.match(/^(.+?)\s*のすべての(?:要素|値)(?:に|を)\s*(.+?)\s*(?:を代入する|にする)$/))) return { k: 'fill', target: parseExpr(m[1], line), value: parseExpr(m[2], line), line, text };
    if ((m = text.match(/^(.+?)\s*を\s*(.+?)\s*(増やす|減らす)$/))) { const target = parseExpr(m[1], line); return { k: 'assign', list: [{ target, value: { k: 'bin', op: m[3] === '増やす' ? '+' : '-', a: target, b: parseExpr(m[2], line) } }], line, text }; }
    const parts = splitTop(text, ',');
    if (parts.every((x) => assignIndex(x) > 0)) {
      return { k: 'assign', list: parts.map((x) => { const i = assignIndex(x), target = parseExpr(x.slice(0, i), line); if (target.k !== 'var' && target.k !== 'idx') throw new Err('= の左には変数か配列の要素を書きます', line); return { target, value: parseExpr(x.slice(i + 1), line) }; }), line, text };
    }
    const e = parseExpr(text, line);
    if (e.k !== 'call') throw new Err(`この行の意味がわかりません：${text}`, line);
    return { k: 'expr', e, line, text };
  }

  function parse(src) {
    const rows = src.replace(/\t/g, '  ').split(/\r?\n/).map((raw, i) => {
      const noComment = raw.replace(/("[^"]*"|「[^」]*」)|[#＃].*$/g, (m, str) => str || '');
      const indent = raw.match(/^[ 　|｜⎿└]*/)[0].length;
      return { line: i + 1, indent, text: normalize(noComment.replace(/^[ 　|｜⎿└]*/, '').trim()) };
    }).filter((r) => r.text);
    let p = 0;
    function block(indent) {
      const out = [];
      while (p < rows.length) {
        const r = rows[p];
        if (r.indent < indent) break;
        if (r.indent > indent) throw new Err('字下げがずれています', r.line);
        const s = parseStatement(r.text, r.line);
        if (s.k === 'elif' || s.k === 'else') throw new Err('「もし」のない「そうでなければ」があります', r.line);
        p++;
        const hasBody = ['if', 'for', 'while', 'func'].includes(s.k);
        if (hasBody) {
          const next = rows[p];
          if (!next || next.indent <= indent) throw new Err('次の行を字下げして、中身を書きましょう', r.line);
          s.body = block(next.indent);
          if (s.k === 'if') {
            s.branches = [{ cond: s.cond, body: s.body, line: s.line, condText: s.condText }];
            while (p < rows.length && rows[p].indent === indent) {
              const q = parseStatement(rows[p].text, rows[p].line);
              if (q.k !== 'elif' && q.k !== 'else') break;
              p++;
              const nx = rows[p];
              if (!nx || nx.indent <= indent) throw new Err('次の行を字下げして、中身を書きましょう', q.line);
              const b = block(nx.indent);
              if (q.k === 'elif') s.branches.push({ cond: q.cond, body: b, line: q.line, condText: q.condText });
              else { s.elseBody = b; s.elseLine = q.line; break; }
            }
          }
        }
        out.push(s);
      }
      return out;
    }
    return block(rows.length ? rows[0].indent : 0);
  }

  // 表示用
  function show(v) {
    if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
    if (typeof v === 'number') { if (!Number.isFinite(v)) return String(v); const r = Number(v.toPrecision(12)); return String(r); }
    if (typeof v === 'boolean') return v ? '真' : '偽';
    if (v === undefined || v === null) return '（なし）';
    return String(v);
  }

  class Return { constructor(v) { this.v = v; } }

  class Session {
    constructor(src, opts = {}) {
      this.ast = parse(src);
      this.funcs = {};
      for (const s of this.ast) if (s.k === 'func') this.funcs[s.name] = s;
      this.frames = [{ name: 'メイン', vars: {}, line: null }];
      this.output = [];
      this.steps = 0;
      this.line = null;
      this.done = false;
      this.error = null;
      this.rand = opts.rand || Math.random;
      this.builtins = opts.builtins || null; // 教材ごとに足す関数（タートルの「前へ」など）
      this.gen = this.main();
      this.written = null; // 直前の 1 手で変わった変数名
      this.advance();
    }
    advance() {
      try {
        const r = this.gen.next();
        if (r.done) { this.done = true; this.line = null; } else this.line = r.value;
      } catch (e) {
        this.done = true;
        this.error = e instanceof Err ? e : new Err(e.message, this.line);
      }
    }
    step() { if (!this.done) { this.written = null; this.steps++; this.advance(); } return !this.done; }
    run(limit = 200000) { while (!this.done && this.steps < limit) this.step(); if (!this.done) { this.done = true; this.error = new Err(`${limit} 回進んでも終わりません（くり返しが止まらない？）`, this.line); } }
    get frame() { return this.frames[this.frames.length - 1]; }
    lookup(name, line) {
      if (Object.prototype.hasOwnProperty.call(this.frame.vars, name)) return this.frame.vars[name];
      if (Object.prototype.hasOwnProperty.call(this.frames[0].vars, name)) return this.frames[0].vars[name];
      throw new Err(`変数 ${name} にまだ値が入っていません`, line);
    }
    *main() { yield* this.block(this.ast.filter((s) => s.k !== 'func')); }
    *block(list) {
      for (const s of list) {
        if (s.k === 'func') continue;
        this.frame.line = s.line;
        yield s.line;
        const r = yield* this.exec(s);
        if (r instanceof Return) return r;
      }
      return null;
    }
    *exec(s) {
      const L = s.line;
      switch (s.k) {
        case 'assign':
          for (const a of s.list) {
            const v = yield* this.ev(a.value, L);
            if (a.target.k === 'var') { this.frame.vars[a.target.name] = Array.isArray(v) ? v : v; this.written = a.target.name; }
            else {
              const arr = yield* this.ev(a.target.a, L), i = yield* this.ev(a.target.i, L);
              if (!Array.isArray(arr)) throw new Err('配列ではないものに [ ] を使っています', L);
              if (!Number.isInteger(i) || i < 0 || i > arr.length + 1000) throw new Err(`添字 ${show(i)} は使えません`, L);
              while (arr.length <= i) arr.push(0);
              arr[i] = v;
              this.written = a.target.a.name;
            }
          }
          return null;
        case 'fill': { const arr = yield* this.ev(s.target, L), v = yield* this.ev(s.value, L); if (!Array.isArray(arr)) { if (s.target.k === 'var') { this.frame.vars[s.target.name] = new Array(100).fill(v); return null; } throw new Err('配列ではありません', L); } arr.fill(v); return null; }
        case 'print': { const vs = []; for (const a of s.args) vs.push(yield* this.ev(a, L)); this.output.push(vs.map(show).join('')); return null; }
        case 'expr': yield* this.ev(s.e, L); return null;
        case 'ret': { const v = s.value ? yield* this.ev(s.value, L) : null; return new Return(v); }
        case 'if': {
          for (const b of s.branches) {
            if (b !== s.branches[0]) { this.frame.line = b.line; yield b.line; }
            const c = yield* this.ev(b.cond, b.line);
            if (c) return yield* this.block(b.body);
          }
          if (s.elseBody) { this.frame.line = s.elseLine; yield s.elseLine; return yield* this.block(s.elseBody); }
          return null;
        }
        case 'while': {
          let guard = 0;
          for (;;) {
            const c = yield* this.ev(s.cond, L);
            if (!c) return null;
            const r = yield* this.block(s.body);
            if (r instanceof Return) return r;
            this.frame.line = L; yield L;
            if (++guard > 1e6) throw new Err('くり返しが止まりません', L);
          }
        }
        case 'for': {
          const from = yield* this.ev(s.from, L), to = yield* this.ev(s.to, L), st = yield* this.ev(s.step, L);
          if (!(st > 0)) throw new Err('ずつ の値は正の数にします', L);
          let x = from;
          this.frame.vars[s.name] = x; this.written = s.name;
          while (s.down ? x >= to : x <= to) {
            const r = yield* this.block(s.body);
            if (r instanceof Return) return r;
            this.frame.line = L; yield L;
            x = this.lookup(s.name, L) + (s.down ? -st : st);
            this.frame.vars[s.name] = x; this.written = s.name;
          }
          return null;
        }
        default: return null;
      }
    }
    *ev(e, L) {
      switch (e.k) {
        case 'lit': return e.v;
        case 'var': return this.lookup(e.name, L);
        case 'arr': { const out = []; for (const i of e.items) out.push(yield* this.ev(i, L)); return out; }
        case 'neg': return -(yield* this.ev(e.a, L));
        case 'not': return !(yield* this.ev(e.a, L));
        case 'idx': {
          const a = yield* this.ev(e.a, L), i = yield* this.ev(e.i, L);
          if (!Array.isArray(a) && typeof a !== 'string') throw new Err('配列ではないものに [ ] を使っています', L);
          if (!Number.isInteger(i) || i < 0 || i >= a.length) throw new Err(`添字 ${show(i)} は範囲の外です（要素数は ${a.length}。添字は 0 から ${a.length - 1} まで）`, L);
          return a[i];
        }
        case 'bin': {
          if (e.op === 'かつ') return (yield* this.ev(e.a, L)) && (yield* this.ev(e.b, L));
          if (e.op === 'または') return (yield* this.ev(e.a, L)) || (yield* this.ev(e.b, L));
          const a = yield* this.ev(e.a, L), b = yield* this.ev(e.b, L);
          switch (e.op) {
            case '+': if (typeof a === 'string' || typeof b === 'string') return show(a) + show(b); return a + b;
            case '-': return a - b;
            case '*': return a * b;
            case '/': if (b === 0) throw new Err('0 で割っています', L); return a / b;
            case '÷': if (b === 0) throw new Err('0 で割っています', L); return Math.floor(a / b);
            case '%': if (b === 0) throw new Err('0 で割っています', L); return ((a % b) + b) % b;
            case '**': return a ** b;
            case '==': return a === b;
            case '!=': return a !== b;
            case '>': return a > b;
            case '>=': return a >= b;
            case '<': return a < b;
            case '<=': return a <= b;
            default: throw new Err(`計算 ${e.op} がわかりません`, L);
          }
        }
        case 'call': return yield* this.call(e, L);
        default: throw new Err('式がわかりません', L);
      }
    }
    *call(e, L) {
      const args = [];
      for (const a of e.args) args.push(yield* this.ev(a, L));
      if (this.builtins && this.builtins[e.name]) return this.builtins[e.name](...args);
      const f = this.funcs[e.name];
      if (f) {
        if (args.length !== f.params.length) throw new Err(`関数 ${e.name} の引数は ${f.params.length} 個です（${args.length} 個わたした）`, L);
        if (this.frames.length > 200) throw new Err('関数の呼び出しが深くなりすぎました', L);
        const vars = {}; f.params.forEach((p, i) => { vars[p] = args[i]; });
        this.frames.push({ name: e.name, vars, line: f.line, args });
        const r = yield* this.block(f.body);
        const ret = r instanceof Return ? r.v : undefined;
        this.frames.pop();
        this.frame.line = L;
        yield L;
        return ret;
      }
      switch (e.name) {
        case '要素数': case '文字数': if (args[0] === undefined || args[0].length === undefined) throw new Err(`${e.name} には配列や文字列をわたします`, L); return args[0].length;
        case '整数': case '切り捨て': return Math.floor(args[0]);
        case '絶対値': return Math.abs(args[0]);
        case '乱数': return args.length === 2 ? args[0] + Math.floor(this.rand() * (args[1] - args[0] + 1)) : this.rand();
        case '二進': return (args[0] >>> 0).toString(2);
        case '最大': return Math.max(...(Array.isArray(args[0]) ? args[0] : args));
        case '最小': return Math.min(...(Array.isArray(args[0]) ? args[0] : args));
        case '追加': if (!Array.isArray(args[0])) throw new Err('追加 の 1 つ目は配列です', L); args[0].push(args[1]); return args[0];
        default: throw new Err(`関数 ${e.name} は定義されていません`, L);
      }
    }
  }

  window.DNCL = { parse, Session, Err, show };
})();

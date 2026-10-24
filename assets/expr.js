'use strict';

/*
 * 式を読みとって計算する共通部品（関数グラフ電卓・ニュートン法・数値積分などで使う）
 *
 *   const r = Expr.compile('2x^2 - 3sin(x) + a', ['x', 'a']);
 *   if (r.error) ... ; else r.fn({ x: 1, a: 2 })
 *
 * 書き方：＋ − × ÷ ^（べき）、かっこ、かけ算の省略（2x、3(x+1)、x sin x）、x² ³、√x・√(…)、|x|、
 *   関数 sin cos tan asin acos atan sqrt abs log（常用対数）ln exp floor ceil round sign、log_2(x)（底つき）
 *   定数 π（pi）・e。角は弧度法（ラジアン）。全角の文字や「・」「×」「÷」もそのまま使える。
 * eval は使わず、自分で式の木をつくってから計算する。
 */
(function () {
  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sqrt: Math.sqrt, abs: Math.abs, log: Math.log10, ln: Math.log, exp: Math.exp,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  };
  const CONSTS = { pi: Math.PI, 'π': Math.PI, e: Math.E };

  function normalize(src) {
    let s = String(src ?? '');
    s = s.replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4');
    s = s.normalize('NFKC');
    s = s.replace(/[×・]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-').replace(/\*\*/g, '^');
    s = s.replace(/^\s*y\s*=/i, '').replace(/^\s*f\s*\(\s*x\s*\)\s*=/i, '');
    return s.trim();
  }

  function tokenize(s, vars) {
    const out = [];
    let i = 0;
    const names = [...Object.keys(FUNCS), ...Object.keys(CONSTS), ...vars].sort((a, b) => b.length - a.length);
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) {
        const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
        if (!m) throw new Error(`数の書き方：${s.slice(i, i + 4)}`);
        // 2e のように e のあとに数がないときは、e を定数として読む
        let txt = m[0];
        if (/e/i.test(txt) && !/e[+-]?\d/i.test(txt)) txt = m[1];
        out.push({ t: 'num', v: Number(txt) });
        i += txt.length;
        continue;
      }
      if ('+-*/^(),|√'.includes(c)) { out.push({ t: c }); i++; continue; }
      if (c === '_') { out.push({ t: '_' }); i++; continue; }
      const rest = s.slice(i);
      const name = names.find((n) => rest.startsWith(n));
      if (name) {
        if (FUNCS[name]) out.push({ t: 'fn', v: name });
        else if (name in CONSTS && !vars.includes(name)) out.push({ t: 'num', v: CONSTS[name], name });
        else out.push({ t: 'var', v: name });
        i += name.length;
        continue;
      }
      throw new Error(`わからない文字：「${c}」`);
    }
    return out;
  }

  // 式の木：{k:'num',v} {k:'var',v} {k:'neg',a} {k:'op',o,a,b} {k:'fn',f,a,base}
  function parse(tokens) {
    let p = 0;
    let absDepth = 0;
    const peek = () => tokens[p];
    const take = (t) => {
      const k = tokens[p];
      if (!k || (t && k.t !== t)) throw new Error(t === ')' ? 'かっこが閉じていません' : '式が途中で終わっています');
      p++;
      return k;
    };
    const startsPrimary = (k) => k && (k.t === 'num' || k.t === 'var' || k.t === 'fn' || k.t === '(' || k.t === '√' || (k.t === '|' && absDepth === 0));

    function expr() {
      let a = term();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        const o = take().t;
        a = { k: 'op', o, a, b: term() };
      }
      return a;
    }
    function term() {
      let a = unary();
      for (;;) {
        const k = peek();
        if (k && (k.t === '*' || k.t === '/')) { take(); a = { k: 'op', o: k.t, a, b: unary() }; }
        else if (startsPrimary(k)) a = { k: 'op', o: '*', a, b: power() }; // かけ算の省略
        else break;
      }
      return a;
    }
    function unary() {
      if (peek() && peek().t === '-') { take(); return { k: 'neg', a: unary() }; }
      if (peek() && peek().t === '+') { take(); return unary(); }
      return power();
    }
    function power() {
      const a = primary();
      if (peek() && peek().t === '^') { take(); return { k: 'op', o: '^', a, b: unary() }; }
      return a;
    }
    function primary() {
      const k = peek();
      if (!k) throw new Error('式が途中で終わっています');
      if (k.t === 'num') { take(); return { k: 'num', v: k.v }; }
      if (k.t === 'var') { take(); return { k: 'var', v: k.v }; }
      if (k.t === '(') { take(); const a = expr(); take(')'); return a; }
      if (k.t === '|') { take(); absDepth++; const a = expr(); absDepth--; take('|'); return { k: 'fn', f: 'abs', a }; }
      if (k.t === '√') { take(); return { k: 'fn', f: 'sqrt', a: power() }; }
      if (k.t === 'fn') {
        take();
        let base = null;
        if (k.v === 'log' && peek() && peek().t === '_') { take(); base = primary(); }
        let exp = null;
        if (peek() && peek().t === '^') { take(); exp = unary(); } // sin^2 x
        let a;
        if (peek() && peek().t === '(') { take(); a = expr(); take(')'); }
        else a = power(); // sin x
        let node = { k: 'fn', f: k.v, a, base };
        if (exp) node = { k: 'op', o: '^', a: node, b: exp };
        return node;
      }
      throw new Error(k.t === ')' ? 'かっこの数が合いません' : `「${k.t}」の位置がおかしいです`);
    }
    const tree = expr();
    if (p < tokens.length) throw new Error(tokens[p].t === ')' ? 'かっこの数が合いません' : `「${tokens[p].t === 'num' ? tokens[p].v : tokens[p].v || tokens[p].t}」の前に記号が足りません`);
    return tree;
  }

  function build(n) {
    switch (n.k) {
      case 'num': { const v = n.v; return () => v; }
      case 'var': { const v = n.v; return (s) => s[v]; }
      case 'neg': { const a = build(n.a); return (s) => -a(s); }
      case 'fn': {
        const a = build(n.a);
        if (n.base) { const b = build(n.base); return (s) => Math.log(a(s)) / Math.log(b(s)); }
        const f = FUNCS[n.f];
        return (s) => f(a(s));
      }
      case 'op': {
        const a = build(n.a), b = build(n.b);
        if (n.o === '+') return (s) => a(s) + b(s);
        if (n.o === '-') return (s) => a(s) - b(s);
        if (n.o === '*') return (s) => a(s) * b(s);
        if (n.o === '/') return (s) => a(s) / b(s);
        return (s) => {
          const x = a(s), y = b(s);
          // 負の数の 1/3 乗など（奇数分母の分数のべき）も実数で
          if (x < 0 && !Number.isInteger(y)) {
            for (const d of [3, 5, 7]) {
              const nn = Math.round(y * d);
              if (Math.abs(y * d - nn) < 1e-9) return (nn % 2 ? -1 : 1) * Math.abs(x) ** y;
            }
          }
          return x ** y;
        };
      }
    }
    throw new Error('式を読めません');
  }

  function usedVars(n, set = new Set()) {
    if (!n) return set;
    if (n.k === 'var') set.add(n.v);
    for (const c of [n.a, n.b, n.base]) if (c) usedVars(c, set);
    return set;
  }

  function compile(src, vars = ['x']) {
    const text = normalize(src);
    if (!text) return { error: '式を入れてください', text };
    try {
      const tree = parse(tokenize(text, vars));
      const f = build(tree);
      const fn = (scope) => {
        const v = f(scope);
        return typeof v === 'number' ? v : NaN;
      };
      return { fn, text, tree, vars: usedVars(tree), error: null };
    } catch (e) {
      return { error: e.message, text };
    }
  }

  // 画面に見せる形（x^2 → x²、* → ×、ふつうのかけ算の省略はそのまま）
  function pretty(src) {
    return normalize(src)
      .replace(/\^2(?![0-9.])/g, '²').replace(/\^3(?![0-9.])/g, '³')
      .replace(/\*/g, '×').replace(/-/g, '−').replace(/pi/g, 'π').replace(/sqrt/g, '√');
  }

  window.Expr = { compile, pretty, normalize, FUNCS };
})();

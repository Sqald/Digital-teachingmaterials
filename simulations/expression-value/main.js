'use strict';

/*
 * 式の値（中1 A(2) 文字を用いた式）
 * 式の文字に数を代入して式の値を求める。代入した式（負の数はかっこつき、省いた × を元にもどす）→ 項ごとの値 → 答え、と順に見せる。
 * x の値を変えたときの表とグラフで、式の値の変わり方も見る。−x² と (−x)² のちがいなど、まちがえやすい例も入れてある。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const VARS = ['x', 'a', 'b'];
const EXAMPLES = [
  ['3x+2', '3x＋2'], ['-2x+5', '−2x＋5'], ['5-2x', '5−2x'], ['x^2', 'x²'], ['-x^2', '−x²'], ['(-x)^2', '(−x)²'],
  ['x^2-3x', 'x²−3x'], ['12/x', '12/x'], ['2a-3b', '2a−3b'], ['a^2+b^2', 'a²＋b²'], ['-a+4b', '−a＋4b'], ['(a+b)/2', '(a＋b)/2'],
];

const state = { src: '3x+2', v: { x: -2, a: 3, b: -1 } };
const lesson = { answer: 'show', exprLock: false, valLock: false };

// ---------- 代入した式をつくる ----------
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
const num = (x) => (x < 0 ? `(−${fmt(-x, 4)})` : fmt(x, 4));
const SUPD = (s) => s.split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? c).join('');
function render(n, vals, parentPrec = 0, mark = true) {
  let s, p;
  switch (n.k) {
    case 'num': s = fmt(n.v, 6); p = 9; break;
    case 'var': {
      if (!vals) { s = `<i>${n.v}</i>`; p = 9; break; }
      const v = vals[n.v];
      s = mark ? `<span class="vv">${num(v)}</span>` : num(v); p = 9; break;
    }
    case 'neg': s = `−${render(n.a, vals, PREC.neg, mark)}`; p = PREC.neg; break;
    case 'fn': s = n.f === 'abs' ? `|${render(n.a, vals, 0, mark)}|` : n.f === 'sqrt' ? `√(${render(n.a, vals, 0, mark)})` : `${n.f}(${render(n.a, vals, 0, mark)})`; p = 9; break;
    case 'op': {
      p = PREC[n.o];
      if (n.o === '^') {
        const e = n.b.k === 'num' && Number.isInteger(n.b.v) && n.b.v >= 0 ? SUPD(String(n.b.v)) : `^(${render(n.b, vals, 0, mark)})`;
        const base = render(n.a, vals, 5, mark);
        s = `${base}${e}`;
      } else if (n.o === '*') {
        // 代入しないときは「3x」のように × を省く
        const a = render(n.a, vals, p, mark), b = render(n.b, vals, p + 0.5, mark);
        const omit = !vals && (n.b.k === 'var' || n.b.k === 'op' && n.b.o === '^' && n.b.a.k === 'var' || n.b.k === 'fn') && n.a.k !== 'var' || (!vals && n.a.k === 'var' && n.b.k === 'var');
        s = omit ? `${a}${b}` : `${a} × ${b}`;
      } else if (n.o === '/') {
        s = `${render(n.a, vals, p, mark)} ÷ ${render(n.b, vals, p + 0.5, mark)}`;
      } else {
        const b = render(n.b, vals, p + (n.o === '-' ? 0.5 : 0), mark);
        s = `${render(n.a, vals, p, mark)} ${n.o === '+' ? '＋' : '−'} ${b}`;
      }
      break;
    }
    default: s = '?'; p = 9;
  }
  return p < parentPrec ? `(${s})` : s;
}
// いちばん外側の ＋・− で項に分ける
function terms(n, sign = 1, out = []) {
  if (n.k === 'op' && (n.o === '+' || n.o === '-')) { terms(n.a, sign, out); terms(n.b, n.o === '-' ? -sign : sign, out); }
  else out.push({ n, sign });
  return out;
}
function evalTree(n, s) {
  switch (n.k) {
    case 'num': return n.v;
    case 'var': return s[n.v];
    case 'neg': return -evalTree(n.a, s);
    case 'fn': return n.base ? Math.log(evalTree(n.a, s)) / Math.log(evalTree(n.base, s)) : Expr.FUNCS[n.f](evalTree(n.a, s));
    case 'op': {
      const a = evalTree(n.a, s), b = evalTree(n.b, s);
      return n.o === '+' ? a + b : n.o === '-' ? a - b : n.o === '*' ? a * b : n.o === '/' ? a / b : a ** b;
    }
  }
  return NaN;
}

// ---------- グラフ ----------
const plane = new Plane($('plane'), { equal: false, xmin: -5, xmax: 5, ymin: -10, ymax: 10, xStep: 1, pad: { l: 36, r: 12, t: 12, b: 24 } });
let comp = null;
function draw() {
  plane.begin();
  if (!comp || comp.error || !comp.vars.has('x')) { plane.grid(); plane.axes(); return; }
  const f = (x) => comp.fn({ ...state.v, x });
  const xs = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  const ys = xs.map(f).filter(Number.isFinite);
  const ym = Math.max(5, ...ys.map(Math.abs), Math.abs(f(state.v.x)) || 0) * 1.15;
  plane.setView({ xmin: -5.5, xmax: 5.5, ymin: -ym, ymax: ym, yStep: null });
  plane.begin(); plane.grid(); plane.axes();
  const hidden = lesson.answer !== 'show';
  if (!hidden) plane.func(f, { color: 'rgba(31,122,209,0.35)', width: 2 });
  for (const x of xs) { const y = f(x); if (Number.isFinite(y) && !hidden) plane.point(x, y, { r: 4, color: COLORS.main }); }
  const y0 = f(state.v.x);
  if (Number.isFinite(y0) && Math.abs(state.v.x) <= 5.5) plane.point(state.v.x, hidden ? 0 : y0, { r: 7, color: COLORS.red, label: hidden ? `x ＝ ${fmt(state.v.x, 2)}` : `(${fmt(state.v.x, 2)}, ${fmt(y0, 3)})` });
}
const redraw = redrawer(draw);

// ---------- 表示 ----------
function update() {
  const hidden = lesson.answer !== 'show';
  if (document.activeElement !== $('eIn')) $('eIn').value = state.src;
  $('eIn').disabled = lesson.exprLock; $('exSel').disabled = lesson.exprLock;
  comp = Expr.compile(state.src, VARS);
  $('err').textContent = comp.error ? `読めません：${comp.error}` : '';
  const used = comp.error ? new Set() : comp.vars;
  for (const k of VARS) {
    $(`row-${k}`).hidden = !used.has(k);
    $(`${k}R`).value = state.v[k];
    $(`${k}R`).disabled = lesson.valLock;
    $(`${k}V`).textContent = fmt(state.v[k], 2);
  }
  if (comp.error) { $('chain').innerHTML = ''; $('table').innerHTML = ''; redraw(); return; }
  const vals = state.v;
  const given = [...used].map((k) => `<i>${k}</i> ＝ ${fmt(vals[k], 4).replace('-', '−')}`).join('、');
  const ts = terms(comp.tree);
  const termVals = ts.map((t) => t.sign * evalTree(t.n, vals));
  const total = evalTree(comp.tree, vals);
  const mid = ts.length > 1 ? termVals.map((v, i) => (i === 0 ? fmt(v, 4).replace('-', '−') : `${v < 0 ? '−' : '＋'} ${fmt(Math.abs(v), 4)}`)).join(' ') : '';
  $('chain').innerHTML = `<span class="k">式</span>${render(comp.tree, null)}`
    + `<span class="k">${given} を代入する（× を元にもどし、負の数にはかっこ）</span>${render(comp.tree, vals)}`
    + (mid ? `<span class="k">項ごとに計算する</span><span class="m"></span>` : '')
    + '<span class="k">式の値</span><b class="ans"></b>';
  if (mid) hideable($('chain').querySelector('.m'), `＝ ${mid}`, hidden);
  hideable($('chain').querySelector('.ans'), Number.isFinite(total) ? `＝ ${fmt(total, 4).replace('-', '−')}` : '（計算できません：0 でわっている など）', hidden);
  // 表
  $('tblLabel').hidden = !used.has('x');
  $('graphStage').hidden = !used.has('x');
  if (used.has('x')) {
    const xs = [-3, -2, -1, 0, 1, 2, 3];
    $('table').innerHTML = `<tr><th>x</th>${xs.map((x) => `<td>${fmt(x, 2)}</td>`).join('')}</tr><tr><th>値</th>${xs.map(() => '<td class="y"></td>').join('')}</tr>`;
    [...$('table').querySelectorAll('td.y')].forEach((td, i) => { const y = comp.fn({ ...vals, x: xs[i] }); hideable(td, Number.isFinite(y) ? fmt(y, 3) : '×', hidden); });
  } else $('table').innerHTML = '';
  redraw();
}

for (const [src, label] of EXAMPLES) { const o = document.createElement('option'); o.value = src; o.textContent = label; $('exSel').append(o); }
$('exSel').addEventListener('change', (e) => { if (e.target.value) { state.src = e.target.value; e.target.value = ''; update(); } });
$('eIn').addEventListener('input', (e) => { state.src = e.target.value; update(); });
for (const k of VARS) $(`${k}R`).addEventListener('input', (e) => { state.v[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('expression-value', (v, { entered }) => {
  if (entered) {
    if (v.expr) state.src = v.expr;
    for (const k of VARS) { const n = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(n)) state.v[k] = Math.max(-10, Math.min(10, n)); }
  }
  lesson.exprLock = !!v.exprLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  update();
});

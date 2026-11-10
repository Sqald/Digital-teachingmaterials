'use strict';

/*
 * 型と型変換。左右の値と型・演算子から、
 *   JavaScript：本当にその型の値を作って演算子で計算し、結果と typeof を出す（eval は使わない）。
 *   Python：言語のきまりを再現する（bool は int の仲間、str ＋ int は TypeError、str × int はくり返し、/ は小数、=== はない など）。
 * 「入力らんの値はいつも文字列」では、2 つの入力らんの値を、そのまま足す場合と Number() してから足す場合をくらべる。
 */
const { $, seg, esc } = window.Kit;
const PRE = [['"1"', 'str', '+', '1', 'num'], ['"3"', 'str', '*', '"4"', 'str'], ['"5"', 'str', '-', '2', 'num'], ['"abc"', 'str', '*', '2', 'num'], ['true', 'bool', '+', 'true', 'bool'], ['1', 'num', '==', '"1"', 'str'], ['1', 'num', '===', '"1"', 'str'], ['"10"', 'str', '<', '"9"', 'str'], ['7', 'num', '/', '2', 'num'], ['-7', 'num', '%', '3', 'num']];
const state = { a: '1', at: 'str', op: '+', b: '1', bt: 'num', fix: false };
const lesson = { answer: 'show' };
const strip = (s) => String(s).trim().replace(/^["']|["']$/g, '');
function make(text, t) { if (t === 'num') return Number(strip(text)); if (t === 'bool') return /^(true|1|はい|True)$/i.test(strip(text)); return strip(text); }
const showJS = (v) => (typeof v === 'string' ? `"${v}"` : String(v));
const showPy = (v) => (typeof v === 'string' ? `'${v}'` : typeof v === 'boolean' ? (v ? 'True' : 'False') : Number.isInteger(v) ? String(v) : String(v));
function js(a, op, b) {
  let r;
  switch (op) { case '+': r = a + b; break; case '-': r = a - b; break; case '*': r = a * b; break; case '/': r = a / b; break; case '%': r = a % b; break; case '==': r = a == b; break; case '===': r = a === b; break; default: r = a < b; } // eslint-disable-line eqeqeq
  const ta = typeof a, tb = typeof b; let why = '';
  if (op === '+' && (ta === 'string' || tb === 'string')) why = '片方が文字列なので、もう片方も文字列に変えてつなげた';
  else if (['-', '*', '/', '%', '<'].includes(op) && (ta !== 'number' || tb !== 'number') && !(op === '<' && ta === 'string' && tb === 'string')) why = Number.isNaN(r) ? '数値に変えようとしたが、数にならないので NaN（数ではない）' : '文字列や真偽値を数値に変えて計算した（true は 1、false は 0）';
  else if (op === '<' && ta === 'string' && tb === 'string') why = '文字列どうしは辞書の順（1 文字目から）でくらべる。"1" は "9" より前';
  else if (op === '==') why = ta === tb ? '同じ型どうしでくらべた' : '型をそろえてからくらべた';
  else if (op === '===') why = ta === tb ? '型も値もくらべた' : '型がちがうので、すぐ false';
  else if (op === '/') why = 'JavaScript の数は全部小数なので、割り算は小数になる';
  else if (op === '%') why = '余りの符号は、割られる数と同じになる';
  return { r, type: typeof r, why };
}
function py(a, op, b) {
  const isNum = (v) => typeof v === 'number' || typeof v === 'boolean', n = (v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v), ta = typeof a, tb = typeof b, tn = { number: 'int/float', string: 'str', boolean: 'bool' };
  const err = (m) => ({ err: `TypeError`, why: m });
  if (op === '===') return { err: 'SyntaxError', why: 'Python には === がない（== だけ）' };
  if (op === '==') { if (isNum(a) && isNum(b)) return { r: n(a) === n(b), why: 'bool は int の仲間なので True == 1 は True' }; return { r: ta === tb && a === b, why: ta === tb ? '同じ型どうしでくらべた' : '型がちがうと等しくない（自動で変えない）' }; }
  if (isNum(a) && isNum(b)) {
    const x = n(a), y = n(b);
    if (op === '+') return { r: x + y, why: typeof a === 'boolean' || typeof b === 'boolean' ? 'True は 1、False は 0 として計算' : '数どうしの計算' };
    if (op === '-') return { r: x - y, why: '数どうしの計算' }; if (op === '*') return { r: x * y, why: '数どうしの計算' };
    if (op === '/') return y === 0 ? { err: 'ZeroDivisionError', why: '0 では割れない' } : { r: x / y, float: true, why: '/ はいつも小数（整数の割り算は //）' };
    if (op === '%') return y === 0 ? { err: 'ZeroDivisionError', why: '0 では割れない' } : { r: ((x % y) + y) % y, why: '余りの符号は、割る数と同じ（JavaScript とちがう）' };
    return { r: x < y, why: '数どうしの大小' };
  }
  if (ta === 'string' && tb === 'string') { if (op === '+') return { r: a + b, why: '文字列どうしはつなげる' }; if (op === '<') return { r: a < b, why: '文字列どうしは辞書の順でくらべる' }; return err(`文字列どうしで ${op} はできない`); }
  if (op === '*' && (ta === 'string' || tb === 'string')) { const s = ta === 'string' ? a : b, k = n(ta === 'string' ? b : a); if (Number.isInteger(k)) return { r: k > 0 ? s.repeat(k) : '', why: '文字列 × 整数 は、その回数くり返す' }; return err('文字列に小数はかけられない'); }
  return err(`${tn[ta]} と ${tn[tb]} の ${op} はできない（自動で型を変えない）`);
}
function render() {
  const hide = lesson.answer !== 'show', a = make(state.a, state.at), b = make(state.b, state.bt), J = js(a, state.op, b), P = py(a, state.op, b);
  $('aIn').value = state.a; $('bIn').value = state.b; $('opSel').value = state.op;
  $('code').textContent = `${showJS(a)} ${state.op} ${showJS(b)}`;
  $('jsOut').textContent = hide ? '？' : `${showJS(J.r)}`; $('jsWhy').textContent = hide ? '予想してから開こう。' : `型：${J.type}。${J.why}`;
  $('pyOut').innerHTML = hide ? '？' : P.err ? `<span class="err">${P.err}</span>` : esc(P.float && Number.isInteger(P.r) ? `${P.r}.0` : showPy(P.r)); $('pyWhy').textContent = hide ? '' : P.why;
  const s1 = $('s1').value, s2 = $('s2').value, raw = s1 + s2, fixed = Number(s1) + Number(s2);
  $('fixBtn').setAttribute('aria-pressed', String(state.fix));
  $('app').innerHTML = state.fix ? `Number("${esc(s1)}") ＋ Number("${esc(s2)}") ＝ <b>${esc(String(fixed))}</b>${Number.isNaN(fixed) ? '（数にならない文字があるので NaN）' : ''}` : `"${esc(s1)}" ＋ "${esc(s2)}" ＝ <b>"${esc(raw)}"</b>（文字列のままつながった）`;
}
const setA = seg('aSeg', (v) => { state.at = v; render(); });
const setB = seg('bSeg', (v) => { state.bt = v; render(); });
$('aIn').addEventListener('input', (e) => { state.a = e.target.value; render(); });
$('bIn').addEventListener('input', (e) => { state.b = e.target.value; render(); });
$('opSel').addEventListener('change', (e) => { state.op = e.target.value; render(); });
['s1', 's2'].forEach((id) => $(id).addEventListener('input', render));
$('fixBtn').addEventListener('click', () => { state.fix = !state.fix; render(); });
$('pre').innerHTML = PRE.map((p, i) => `<button class="btn" data-i="${i}">${esc(`${p[0]} ${p[2]} ${p[3]}`)}</button>`).join('');
function usePre(i) { const [a, at, op, b, bt] = PRE[i]; Object.assign(state, { a, at, op, b, bt }); setA(at); setB(bt); render(); }
$('pre').addEventListener('click', (e) => { const btn = e.target.closest('button'); if (btn) usePre(Number(btn.dataset.i)); });
render();
window.Steps.init('type-coercion', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.pre !== '' && v.pre !== undefined && PRE[Number(v.pre)]) usePre(Number(v.pre));
    if (v.fix === 'on' || v.fix === 'off') state.fix = v.fix === 'on';
  }
  render();
});

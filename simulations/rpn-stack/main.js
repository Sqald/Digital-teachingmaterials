'use strict';

/*
 * 逆ポーランド記法とスタック。ふつうの式を字句に分け、操車場アルゴリズム（優先順位：^ ＞ × ÷ ＞ ＋ −、^ は右から）で逆ポーランド記法に変換し、スタックで計算する。変換と計算の 1 手ごとのスタックを全部記録して見せる。
 */
const { $, num } = window.Kit;
const PRE = ['3 + 4 * 2', '(3 + 4) * 2', '10 - 4 - 3', '2 ^ 3 ^ 2', '(1 + 2) * (3 + 4) / 7', '8 / (3 - 1) ^ 2'];
const P = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }, SHOW = { '*': '×', '/': '÷', '-': '−', '+': '＋', '^': '^' };
const state = { ex: '3 + 4 * 2', k: 0, steps: [], err: '', rpn: [], val: null, depth: 0 };
const lesson = { answer: 'show' };
const sh = (t) => SHOW[t] || t;
function lex(s) { const T = []; const re = /\s*(\d+(?:\.\d+)?|[-+*/^()×÷−])/y; s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−ー]/g, '-').trim(); let i = 0; while (i < s.length) { re.lastIndex = i; const m = re.exec(s); if (!m) throw new Error(`「${s.slice(i).trim()[0]}」は使えない文字`); T.push(m[1]); i = re.lastIndex; while (s[i] === ' ') i++; } return T; }
function build() {
  state.steps = []; state.err = ''; state.rpn = []; state.val = null; state.depth = 0;
  let T; try { T = lex(state.ex); } catch (e) { state.err = e.message; return; }
  const out = [], ops = [], S = state.steps;
  S.push({ ph: 0, i: -1, ops: [], out: [], act: 'ふつうの式を左から読んで、逆ポーランド記法に変換する。' });
  let prev = null;
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (/^\d/.test(t)) { out.push(t); S.push({ ph: 0, i, ops: [...ops], out: [...out], act: `数 ${t} → そのまま出力へ` }); }
    else if (t === '(') { ops.push(t); S.push({ ph: 0, i, ops: [...ops], out: [...out], act: '「(」→ スタックに積む' }); }
    else if (t === ')') { const moved = []; while (ops.length && ops[ops.length - 1] !== '(') { const o = ops.pop(); out.push(o); moved.push(sh(o)); } if (!ops.length) { state.err = 'かっこの数が合わない'; return; } ops.pop(); S.push({ ph: 0, i, ops: [...ops], out: [...out], act: `「)」→ 「(」まで出力へ移す${moved.length ? `（${moved.join(' ')}）` : ''}、「(」は捨てる` }); }
    else {
      if (prev === null || (!/^\d/.test(prev) && prev !== ')')) { state.err = `「${sh(t)}」の前に数がない（マイナスの数は 0 − 5 のように書こう）`; return; }
      const moved = []; while (ops.length && ops[ops.length - 1] !== '(' && (P[ops[ops.length - 1]] > P[t] || (P[ops[ops.length - 1]] === P[t] && t !== '^'))) { const o = ops.pop(); out.push(o); moved.push(sh(o)); }
      ops.push(t); S.push({ ph: 0, i, ops: [...ops], out: [...out], act: `演算子 ${sh(t)} → ${moved.length ? `先に計算する ${moved.join(' ')} を出力へ移してから、` : ''}スタックに積む` });
    }
    prev = t;
  }
  if (prev !== null && !/^\d/.test(prev) && prev !== ')') { state.err = '式が演算子で終わっている'; return; }
  while (ops.length) { const o = ops.pop(); if (o === '(') { state.err = 'かっこの数が合わない'; return; } out.push(o); S.push({ ph: 0, i: T.length, ops: [...ops], out: [...out], act: `式の終わり → 残りの ${sh(o)} を出力へ` }); }
  state.rpn = out; state.toks = T;
  const st = []; S.push({ ph: 1, i: -1, st: [], act: '逆ポーランド記法を左から読んで、スタックで計算する。' });
  out.forEach((t, i) => {
    if (/^\d/.test(t)) { st.push(Number(t)); S.push({ ph: 1, i, st: [...st], act: `数 ${t} → 積む` }); }
    else { const b = st.pop(), a = st.pop(), v = t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : t === '/' ? a / b : a ** b; st.push(v); S.push({ ph: 1, i, st: [...st], act: `${sh(t)} → 上の 2 つ ${fmt(a)} と ${fmt(b)} を取り出し、${fmt(a)} ${sh(t)} ${fmt(b)} ＝ ${fmt(v)} を積む` }); }
    state.depth = Math.max(state.depth, st.length);
  });
  state.val = st[0];
}
const fmt = (v) => (Number.isInteger(v) ? String(v) : Number(v.toPrecision(10)).toString());
function render() {
  const hide = lesson.answer !== 'show';
  if (document.activeElement !== $('exIn')) $('exIn').value = state.ex;
  if (state.err) { $('act').innerHTML = `<span class="pill warn">エラー</span> ${state.err}`; $('stk').innerHTML = ''; $('toks').innerHTML = ''; $('phase').textContent = ''; $('sR').textContent = '—'; $('sV').textContent = '—'; $('sD').textContent = '—'; $('calc').textContent = ''; return; }
  const S = state.steps, k = Math.min(state.k, S.length - 1), s = S[k];
  $('kR').max = S.length - 1; $('kR').value = k; $('kV').textContent = `${k} ／ ${S.length - 1}`;
  $('phase').textContent = s.ph === 0 ? '① 変換：ふつうの式（中置記法）→ 逆ポーランド記法' : '② 計算：スタックで計算する';
  const list = s.ph === 0 ? state.toks : state.rpn;
  $('toks').innerHTML = list.map((t, i) => `<span class="${i < s.i ? 'done' : i === s.i ? 'now' : ''}">${sh(t)}</span>`).join('');
  const it = (arr, isOp, newTop) => arr.map((t, i) => `<div class="it ${isOp ? 'op' : ''} ${newTop && i === arr.length - 1 ? 'new' : ''}">${typeof t === 'number' ? fmt(t) : sh(t)}</div>`).join('');
  $('stk').innerHTML = s.ph === 0 ? `<div class="col">${it(s.ops, true, true)}<div class="nm">演算子のスタック</div></div><div class="col" style="flex-direction:row;flex-wrap:wrap;gap:4px;max-width:60%;align-items:center">${hide && k < S.findIndex((x) => x.ph === 1) - 1 ? '' : s.out.map((t) => `<div class="it ${P[t] ? 'op' : ''}">${sh(t)}</div>`).join('')}<div class="nm" style="width:100%">出力</div></div>` : `<div class="col">${it(s.st, false, true)}<div class="nm">数のスタック</div></div>`;
  $('act').innerHTML = s.act;
  $('sR').textContent = hide ? '？' : state.rpn.map(sh).join(' '); $('sV').textContent = hide ? '？' : fmt(state.val); $('sD').textContent = hide ? '？' : `${state.depth} 個`;
  let chk = null; try { chk = Function(`return (${state.ex.replace(/×/g, '*').replace(/÷/g, '/').replace(/[−ー]/g, '-').replace(/\^/g, '**')})`)(); } catch (e) { chk = null; }
  $('calc').innerHTML = hide ? '変換の結果と答えを予想してから開こう。' : `逆ポーランド記法：${state.rpn.map(sh).join(' ')}<br>答え：${fmt(state.val)}${chk !== null ? `（ふつうの計算 ${fmt(chk)} と${Math.abs(chk - state.val) < 1e-9 ? '同じ' : 'ちがう！'}）` : ''}<br>変換 ${S.findIndex((x) => x.ph === 1) - 1} 手、計算 ${S.length - S.findIndex((x) => x.ph === 1) - 1} 手`;
}
function go(ex) { state.ex = ex; state.k = 0; build(); render(); }
$('goBtn').addEventListener('click', () => go($('exIn').value));
$('exIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') go($('exIn').value); });
$('pre').innerHTML = PRE.map((p) => `<button class="btn mono" data-x="${p}">${p.replace(/\*/g, '×').replace(/\//g, '÷')}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) go(b.dataset.x); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); render(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(state.steps.length - 1, state.k + 1); render(); });
$('endBtn').addEventListener('click', () => { state.k = state.steps.length - 1; render(); });
build(); render();
window.Steps.init('rpn-stack', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ex) { state.ex = v.ex; build(); } state.k = v.at === 'end' ? state.steps.length - 1 : v.at === 'calc' ? Math.max(0, state.steps.findIndex((x) => x.ph === 1)) : 0; }
  render();
});

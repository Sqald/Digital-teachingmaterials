'use strict';

/*
 * ビット演算とマスク。8 ビットの A とマスク B（またはずらす数）に AND・OR・XOR・NOT・シフトを本当に計算し、ビットの筆算で示す。課題の答えになっているかを、0〜255（文字の課題は小文字 a〜z）の全部の A で確かめる。
 */
const { $, seg, num } = window.Kit;
const TASKS = [
  ['自由に使う', null, null],
  ['下の 4 ビットだけ残す（上の 4 ビットは 0 に）', (a) => a & 15, null],
  ['一番上のビットを 1 にする（ほかはそのまま）', (a) => a | 128, null],
  ['下の 4 ビットを反転する', (a) => a ^ 15, null],
  ['英字の小文字を大文字にする（a → A）', (a) => a - 32, [97, 122]],
  ['4 倍にする（あふれたビットは捨てる）', (a) => (a << 2) & 255, null],
  ['16 で割った商を求める', (a) => a >> 4, null],
  ['ちょうど 2 番目のビット（4 の位）が 1 か調べる（結果が 0 でなければ 1）', (a) => (a & 4 ? 1 : 0), null, (r) => (r ? 1 : 0)],
];
const state = { a: 0b10110110, b: 0b00001111, op: 'and', sh: 1, task: 0 };
const lesson = { answer: 'show' };
const calc = (a, op = state.op, b = state.b, sh = state.sh) => (op === 'and' ? a & b : op === 'or' ? a | b : op === 'xor' ? a ^ b : op === 'not' ? ~a & 255 : op === 'shl' ? (a << sh) & 255 : a >> sh);
const bin = (v) => v.toString(2).padStart(8, '0');
const g4 = (s) => `${s.slice(0, 4)} ${s.slice(4)}`;
const bits = (v, id, click, chg = 0) => { $(id).innerHTML = [...bin(v)].map((c, i) => `${i === 4 ? '<span class="gap"></span>' : ''}<button ${click ? `data-${click}="${7 - i}"` : 'tabindex="-1"'} class="${c === '1' ? 'on' : ''} ${(chg >> (7 - i)) & 1 ? 'chg' : ''}" aria-label="${7 - i} 番目のビット ${c}">${c}</button>`).join(''); };
function check() {
  const T = TASKS[state.task]; if (!T[1]) return null; const [lo, hi] = T[2] || [0, 255], post = T[3] || ((r) => r); let bad = null;
  for (let a = lo; a <= hi; a++) if (post(calc(a)) !== T[1](a)) { bad = a; break; }
  return { one: (!T[2] || (state.a >= lo && state.a <= hi)) ? post(calc(state.a)) === T[1](state.a) : null, all: bad === null, bad, want: T[1](state.a) };
}
function render() {
  const hide = lesson.answer !== 'show', r = calc(state.a), sh = state.op === 'shl' || state.op === 'shr', ch = r ^ state.a;
  bits(state.a, 'aBits', 'a'); bits(state.b, 'bBits', 'b'); bits(r, 'rBits', null, hide ? 0 : ch);
  if (hide) $('rBits').querySelectorAll('button').forEach((b) => { b.textContent = '?'; b.className = ''; });
  const ch8 = (v) => (v >= 32 && v < 127 ? `「${String.fromCharCode(v)}」` : '');
  $('aDec').textContent = `＝ ${state.a}（16 進 ${state.a.toString(16).toUpperCase().padStart(2, '0')}）${ch8(state.a)}`; $('bDec').textContent = `＝ ${state.b}（16 進 ${state.b.toString(16).toUpperCase().padStart(2, '0')}）`; $('rDec').textContent = hide ? '＝ ？' : `＝ ${r}（16 進 ${r.toString(16).toUpperCase().padStart(2, '0')}）${ch8(r)}`;
  $('bRow').style.display = sh || state.op === 'not' ? 'none' : ''; $('shRow').style.display = sh ? '' : 'none';
  $('shR').value = state.sh; $('shV').textContent = state.sh; $('aR').value = state.a; $('aV').textContent = state.a;
  const T = TASKS[state.task]; $('task').innerHTML = T[1] ? `<b>課題：</b>${T[0]}${T[2] ? '（A は a〜z の文字コード 97〜122）' : ''}<br><span class="note">演算を選び、マスクのビット（またはずらす数）を押して作ろう</span>` : '演算を選び、ビットを押して試そう。';
  const C = check();
  $('sOne').textContent = !C || C.one === null ? '—' : hide ? '？' : C.one ? '○' : '×'; $('sAll').textContent = !C ? '—' : hide ? '？' : C.all ? '○ 全部正しい' : `× A＝${C.bad} でちがう`;
  $('sAll').className = `v ${!C || hide ? '' : C.all ? 'good' : 'bad'}`; $('sOne').className = `v ${!C || hide || C.one === null ? '' : C.one ? 'good' : 'bad'}`;
  const sym = { and: 'AND', or: 'OR', xor: 'XOR', not: 'NOT', shl: `≪ ${state.sh}`, shr: `≫ ${state.sh}` }[state.op];
  $('calc').innerHTML = hide ? '予想してから開こう。' : `${state.op === 'not' ? '' : `　${g4(bin(state.a))}<br>`}${state.op === 'not' ? 'NOT ' + g4(bin(state.a)) : sh ? `${sym}（${state.op === 'shl' ? `× ${2 ** state.sh}、あふれたビットは捨てる` : `÷ ${2 ** state.sh} の商`}）` : `${sym.padEnd(3)} ${g4(bin(state.b))}`}<br>＝ ${g4(bin(r))}　（${r}）${C ? `<br>課題の答え（この A）：${C.want}` : ''}${state.op === 'xor' ? `<br>もう一度同じ B で XOR → ${calc(r)}（もとにもどる）` : ''}`;
}
$('aBits').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { state.a ^= 1 << Number(b.dataset.a); render(); } });
$('bBits').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) { state.b ^= 1 << Number(b.dataset.b); render(); } });
const setOp = seg('opSeg', (v) => { state.op = v; render(); });
$('shR').addEventListener('input', (e) => { state.sh = Math.round(Number(e.target.value)); render(); });
$('aR').addEventListener('input', (e) => { state.a = Math.round(Number(e.target.value)); render(); });
$('taskSel').innerHTML = TASKS.map(([n], i) => `<option value="${i}">${i ? `課題 ${i}：` : ''}${n}</option>`).join('');
$('taskSel').addEventListener('change', (e) => { state.task = Number(e.target.value); if (TASKS[state.task][2]) state.a = 'h'.charCodeAt(0); render(); });
render();
window.Steps.init('bit-mask', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.task) !== null) { state.task = Math.max(0, Math.min(TASKS.length - 1, Math.round(num(v.task)))); $('taskSel').value = state.task; if (TASKS[state.task][2]) state.a = 104; } if (v.op) { state.op = v.op; setOp(v.op); } if (num(v.b) !== null) state.b = num(v.b) & 255; if (num(v.a) !== null) state.a = num(v.a) & 255; if (num(v.sh) !== null) state.sh = num(v.sh); }
  render();
});

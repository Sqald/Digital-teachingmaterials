'use strict';

/*
 * 数当てカードマジック（2 進数）。カード k には (n >> k) & 1 が 1 の数をのせる。選んだカードの最初の数（2 のべき）の合計で当てる。
 */
const { $, seg, rng, num } = window.Kit;
const state = { mode: 'guess', n: 5, sel: new Set(), secret: null, k: 21, revealed: false };
const lesson = { answer: 'show' };
const max = () => 2 ** state.n - 1;
const onCard = (c) => Array.from({ length: max() }, (_, i) => i + 1).filter((x) => (x >> c) & 1);
function render() {
  const hide = lesson.answer !== 'show', M = max();
  if (state.k > M) state.k = M;
  const showFirst = state.revealed && !hide;
  $('instr').innerHTML = state.mode === 'guess' ? `1〜${M} の数を 1 つ心の中で決めよう。その数がのっているカードを全部押して選び、「当てて！」を押そう。` : `お客さん（コンピュータ）が決めた数がのっているカードが光っている。数を当てよう！`;
  const mark = state.mode === 'magic' && state.secret ? state.secret : null;
  $('cards').innerHTML = Array.from({ length: state.n }, (_, c) => { const list = onCard(c), sel = state.mode === 'guess' ? state.sel.has(c) : mark !== null && (mark >> c) & 1; return `<button class="mcard ${sel ? 'sel' : ''}" data-c="${c}" aria-pressed="${!!sel}"><div class="head"><span>カード ${String.fromCharCode(65 + c)}</span><span>${sel ? '✓ ある' : ''}</span></div><div class="nums">${list.map((x, i) => `<span class="${i === 0 && showFirst ? 'first' : ''} ${state.mode === 'guess' && state.revealed && x === state.guessed ? 'me' : ''}">${x}</span>`).join('')}</div></button>`; }).join('');
  $('guessRow').hidden = state.mode !== 'guess'; $('magicRow').hidden = state.mode !== 'magic';
  $('kR').max = M; $('kR').value = state.k; $('kV').textContent = state.k;
  const bits = Array.from({ length: state.n }, (_, c) => (state.k >> (state.n - 1 - c)) & 1);
  $('bin').innerHTML = hide ? '<tr><td>種明かしは、予想してから開こう。</td></tr>' : `<tr>${Array.from({ length: state.n }, (_, c) => `<th>カード ${String.fromCharCode(65 + state.n - 1 - c)}<br>${2 ** (state.n - 1 - c)}</th>`).join('')}</tr><tr>${bits.map((b) => `<td class="${b ? 'one' : ''}">${b}</td>`).join('')}</tr>`;
  $('calc').innerHTML = hide ? '' : `${state.k} を 2 進数で書くと <b>${state.k.toString(2).padStart(state.n, '0')}</b><br>1 のけた：${bits.map((b, c) => (b ? 2 ** (state.n - 1 - c) : null)).filter((x) => x !== null).join(' ＋ ')} ＝ ${state.k}<br>→ 1 のけたのカードだけに ${state.k} がのっている`;
}
function guess() {
  const v = [...state.sel].reduce((a, c) => a + 2 ** c, 0); state.revealed = true; state.guessed = v;
  const hide = lesson.answer !== 'show', parts = [...state.sel].sort((a, b) => a - b).map((c) => 2 ** c);
  $('result').innerHTML = v ? `あなたが思いうかべた数は… <span class="big">${v}</span>${hide ? '' : `<br>選んだカードの左上の数を足した：${parts.join(' ＋ ')} ＝ ${v}`}` : 'カードを 1 枚も選んでいない。0 は使わない約束。';
  render();
}
let R = rng(Date.now() % 9973);
$('cards').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b || state.mode !== 'guess') return; const c = Number(b.dataset.c); if (state.sel.has(c)) state.sel.delete(c); else state.sel.add(c); state.revealed = false; $('result').textContent = ''; render(); });
$('goBtn').addEventListener('click', guess);
$('resetBtn').addEventListener('click', () => { state.sel.clear(); state.revealed = false; $('result').textContent = ''; render(); });
$('newBtn').addEventListener('click', () => { state.secret = 1 + R.int(max()); $('ansIn').value = ''; $('result').textContent = 'カードを見て、数を計算しよう。'; render(); });
$('ansBtn').addEventListener('click', () => { if (!state.secret) return; const a = Number($('ansIn').value); $('result').innerHTML = a === state.secret ? `<span class="pill ok">正解！</span> ${state.secret}。あなたもマジシャン！` : `<span class="pill warn">ちがう</span> 光っているカードの左上の数を足してみよう。`; });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.revealed = false; $('result').textContent = ''; if (v === 'magic' && !state.secret) state.secret = 1 + R.int(max()); render(); });
const setN = seg('nSeg', (v) => { state.n = Number(v); state.sel.clear(); state.revealed = false; state.secret = state.mode === 'magic' ? 1 + R.int(max()) : null; $('result').textContent = ''; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
render();
window.Steps.init('binary-cards', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.n) { state.n = Number(v.n); setN(v.n); }
    if (v.mode) { state.mode = v.mode; setMode(v.mode); if (v.mode === 'magic') state.secret = 1 + R.int(max()); }
    if (num(v.k)) state.k = Math.max(1, Math.round(num(v.k)));
    state.sel.clear(); state.revealed = false; $('result').textContent = '';
  }
  $('binPanel').hidden = !!v.binHide;
  render();
});

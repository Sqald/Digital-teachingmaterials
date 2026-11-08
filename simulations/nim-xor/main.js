'use strict';

/*
 * 石取りゲームの必勝法（ニム）。各山の石の数の XOR（ニム和）を本当に計算し、コンピュータは相手に XOR＝0 を渡す手を選ぶ。0 の局面では 1 個だけ取って様子を見る。
 */
const { $, seg, rng, num } = window.Kit;
const state = { piles: [3, 4, 5], start: [3, 4, 5], first: 'human', hist: [], turn: 'human', over: false, hint: false, last: null, score: { w: 0, l: 0 } };
const lesson = { answer: 'show' };
const xorAll = (p) => p.reduce((a, b) => a ^ b, 0);
const wins = (p) => { const s = xorAll(p); return s ? p.map((n, i) => [i, n - (n ^ s)]).filter(([i, k]) => (p[i] ^ s) < p[i]) : []; };
function cpu() {
  const p = state.piles, w = wins(p);
  let i, k;
  if (w.length) [i, k] = w[0]; else { i = p.findIndex((n) => n === Math.max(...p)); k = 1; }
  state.hist.push({ piles: p.slice(), turn: 'cpu' });
  p[i] -= k; state.last = { i, k, who: 'cpu', from: p[i] };
  if (xorAll(p) === 0 && p.every((n) => n === 0)) end('cpu'); else state.turn = 'human';
}
function end(who) { state.over = true; state.turn = null; if (who === 'human') state.score.w++; else state.score.l++; }
function take(i, k) {
  if (state.over || state.turn !== 'human' || k <= 0 || k > state.piles[i]) return;
  state.hist.push({ piles: state.piles.slice(), turn: 'human' });
  state.piles[i] -= k; state.last = { i, k, who: 'human', from: state.piles[i] };
  if (state.piles.every((n) => n === 0)) end('human'); else { state.turn = 'cpu'; cpu(); }
  render();
}
function render() {
  const hide = lesson.answer !== 'show', p = state.piles, s = xorAll(p), W = wins(p), bits = Math.max(1, ...state.start.map((n) => n.toString(2).length));
  const hintSet = new Set(state.hint && state.turn === 'human' ? W.map(([i, k]) => `${i}-${p[i] - k}`) : []);
  $('piles').innerHTML = p.map((n, i) => `<div class="pile"><span class="lab">山 ${i + 1}（${n}）</span>${Array.from({ length: state.start[i] }, (_, j) => j < n ? `<button class="stone ${hintSet.has(`${i}-${j}`) ? 'pre' : ''}" data-i="${i}" data-j="${j}" aria-label="山 ${i + 1} の ${j + 1} 個目から右を全部取る"></button>` : `<span class="stone ${state.last && state.last.who === 'cpu' && state.last.i === i && j < state.last.from + state.last.k ? 'cpu' : 'gone'}"></span>`).join('')}</div>`).join('');
  $('msg').innerHTML = state.over ? (state.last.who === 'human' ? '<span class="pill ok">あなたの勝ち！</span> 最後の石を取った。' : '<span class="pill warn">コンピュータの勝ち</span> どこで負けが決まった？') : state.last ? `${state.last.who === 'cpu' ? `コンピュータが山 ${state.last.i + 1} から ${state.last.k} 個取った（うすい赤）。` : ''}あなたの番。石を押すと、その石から右を全部取る。` : 'あなたの番。石を押すと、その石から右を全部取る。';
  // 2 進数の表
  const rows = p.map((n, i) => `<tr><td>山 ${i + 1}</td><td>${n}</td>${n.toString(2).padStart(bits, '0').split('').map((b) => `<td class="${b === '1' ? 'one' : ''}">${b}</td>`).join('')}</tr>`).join('');
  const cnt = Array.from({ length: bits }, (_, b) => p.filter((n) => (n >> (bits - 1 - b)) & 1).length);
  $('bt').innerHTML = `<tr><th></th><th>個</th>${Array.from({ length: bits }, (_, b) => `<th>${2 ** (bits - 1 - b)}</th>`).join('')}</tr>${rows}<tr class="sum"><td>1 の数</td><td></td>${cnt.map((c) => `<td class="${hide ? '' : c % 2 ? 'odd' : ''}">${hide ? '？' : c}</td>`).join('')}</tr><tr><td>XOR</td><td>${hide ? '？' : s}</td>${s.toString(2).padStart(bits, '0').split('').map((b) => `<td>${hide ? '？' : b}</td>`).join('')}</tr>`;
  $('calc').innerHTML = hide ? '1 の数が偶数か奇数か、予想してから開こう。' : `XOR ＝ ${p.join(' ⊕ ')} ＝ <b>${s}</b><br>${s === 0 ? '全部のけたで 1 の数が偶数 → 今の番の人は<b>負けの局面</b>' : `奇数のけたがある → 勝てる手がある：<br>${W.map(([i, k]) => `山 ${i + 1} を ${p[i]} → ${p[i] ^ s} 個にする（${k} 個取る。${p[i]} ⊕ ${s} ＝ ${p[i] ^ s}）`).join('<br>')}`}`;
  $('hintC').checked = state.hint;
  $('sW').textContent = `${state.score.w} 勝`; $('sL').textContent = `${state.score.l} 勝`;
}
function start(piles) {
  state.start = piles.slice(); state.piles = piles.slice(); state.hist = []; state.over = false; state.last = null; state.turn = 'human';
  $('pIn').value = piles.join(' ');
  if (state.first === 'cpu') { state.turn = 'cpu'; cpu(); }
  render();
}
const parse = (s) => s.trim().split(/[\s,、]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0).map((n) => Math.min(15, n)).slice(0, 5);
$('piles').addEventListener('click', (e) => { const b = e.target.closest('button.stone'); if (!b) return; const i = Number(b.dataset.i), j = Number(b.dataset.j); take(i, state.piles[i] - j); });
$('newBtn').addEventListener('click', () => { const p = parse($('pIn').value); if (p.length >= 2) start(p); else $('msg').textContent = '山は 2 つ以上、1〜15 個で書こう（例：3 4 5）'; });
let R = rng(7);
$('rndBtn').addEventListener('click', () => start(Array.from({ length: 3 + R.int(2) }, () => 1 + R.int(9))));
const setFirst = seg('firstSeg', (v) => { state.first = v; start(state.start); });
$('undoBtn').addEventListener('click', () => { let h = state.hist.pop(); while (h && h.turn !== 'human') h = state.hist.pop(); if (!h) return; state.piles = h.piles; state.over = false; state.turn = 'human'; state.last = null; render(); });
$('hintC').addEventListener('change', (e) => { state.hint = e.target.checked; render(); });
start([3, 4, 5]);
window.Steps.init('nim-xor', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.hint) state.hint = v.hint === 'on';
    if (v.first) { state.first = v.first; setFirst(v.first); }
    const p = v.piles ? parse(v.piles) : []; start(p.length >= 2 ? p : state.start);
  }
  $('binPanel').hidden = !!v.binHide;
  $('hintC').disabled = !!v.hintLock;
  render();
});

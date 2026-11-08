'use strict';

/*
 * 負けない三目並べ（ミニマックス法）。本当に再帰で全部の手を読み、調べた局面の数を数える。読む深さを制限すると、その先は「わからない（0 点）」とする。
 */
const { $, num, seg } = window.Kit;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const state = { b: Array(9).fill(0), hist: [], first: 'human', depth: 9, ab: false, ev: false, nodes: 0, score: { w: 0, d: 0, l: 0 }, done: false, lastCpu: null };
const lesson = { answer: 'show' };
const HUMAN = 1, CPU = 2;
function winner(b) { for (const L of LINES) { const [a, c, d] = L; if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], L }; } return b.includes(0) ? null : { p: 0 }; }
let count = 0;
// p の番から見た点（勝ち＝10−手数、負け＝手数−10、引き分けとわからない＝0）
function mm(b, p, depth, limit, ab, al, be) {
  count++;
  const w = winner(b);
  if (w) return w.p === 0 ? 0 : w.p === p ? 10 - depth : depth - 10;
  if (depth >= limit) return 0;
  let best = -99;
  for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = p; const v = -mm(b, 3 - p, depth + 1, limit, ab, -be, -al); b[i] = 0; if (v > best) best = v; if (ab) { if (v > al) al = v; if (al >= be) break; } }
  return best;
}
// 空いている全部のマスの点（置く人 p から見て）
function evalMoves(b, p, limit, ab) {
  count = 0; const out = [];
  for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = p; out.push([i, -mm(b, 3 - p, 1, limit, ab, -99, 99) || 0]); b[i] = 0; }
  return { out, n: count };
}
function cpuMove() {
  const { out, n } = evalMoves(state.b, CPU, state.depth, state.ab);
  state.nodes = n;
  const best = Math.max(...out.map((x) => x[1])), cand = out.filter((x) => x[1] === best);
  const pick = cand[0][0];
  state.b[pick] = CPU; state.lastCpu = { pick, best, list: out };
}
function finish() {
  const w = winner(state.b);
  if (w && !state.done) { state.done = true; if (w.p === HUMAN) state.score.w++; else if (w.p === CPU) state.score.l++; else state.score.d++; }
}
function play(i) {
  if (state.done || state.b[i]) return;
  state.hist.push(state.b.slice()); state.b[i] = HUMAN; finish();
  if (!state.done) { cpuMove(); finish(); }
  render();
}
const label = (v) => (v > 0 ? ['w', '勝てる'] : v < 0 ? ['l', '負ける'] : ['d', '引き分け']);
function render() {
  const hide = lesson.answer !== 'show', w = winner(state.b);
  let ev = null;
  if (state.ev && !state.done && !hide) { const save = count; ev = Object.fromEntries(evalMoves(state.b, HUMAN, 9, true).out); count = save; }
  $('board').innerHTML = state.b.map((v, i) => `<button data-i="${i}" class="${v === HUMAN ? 'x' : v === CPU ? 'o' : ''} ${w && w.L && w.L.includes(i) ? 'win' : ''}" ${v || state.done ? 'disabled' : ''} aria-label="${Math.floor(i / 3) + 1} 行 ${i % 3 + 1} 列${v === HUMAN ? '（×）' : v === CPU ? '（○）' : ''}">${v === HUMAN ? '×' : v === CPU ? '○' : ''}${ev && ev[i] !== undefined ? `<span class="ev ${label(ev[i])[0]}">${label(ev[i])[1]}</span>` : ''}</button>`).join('');
  $('msg').innerHTML = w ? (w.p === HUMAN ? '<span class="pill ok">あなたの勝ち！</span> コンピュータの読みが足りなかった。' : w.p === CPU ? '<span class="pill warn">コンピュータの勝ち</span> どこで負けが決まった？' : '引き分け。おたがい最善だと必ずこうなる。') : 'あなたは ×。マスを押して置こう。';
  $('dR').value = state.depth; $('dV').textContent = `${state.depth} 手`;
  $('dNote').textContent = state.depth >= 9 ? '最後まで全部読む。' : `${state.depth} 手先までしか読まない。その先は「わからない」とする。`;
  $('abC').checked = state.ab; $('evC').checked = state.ev;
  $('sN').textContent = state.nodes ? state.nodes.toLocaleString() : '—';
  $('sScore').textContent = `${state.score.w} 勝 ${state.score.l} 敗 ${state.score.d} 分`;
  const L = state.lastCpu;
  $('calc').innerHTML = !L ? 'コンピュータが打つと、各マスの点が出る。' : hide ? 'コンピュータの読みは、予想してから開こう。' : `コンピュータが考えた点（○ から見て）<br>${L.list.map(([i, v]) => `${Math.floor(i / 3) + 1}行${i % 3 + 1}列：${v > 0 ? '+' : ''}${v}`).join('　')}<br>→ 一番大きい ${L.best > 0 ? '+' : ''}${L.best} 点の ${Math.floor(L.pick / 3) + 1} 行 ${L.pick % 3 + 1} 列に置いた<br><span class="note">勝ち＝ 10 − 手数、負け＝ 手数 − 10。早く勝てるほど高い。</span>`;
}
function reset() { state.b = Array(9).fill(0); state.hist = []; state.done = false; state.nodes = 0; state.lastCpu = null; if (state.first === 'cpu') cpuMove(); render(); }
$('board').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) play(Number(b.dataset.i)); });
const setFirst = seg('firstSeg', (v) => { state.first = v; reset(); });
$('newBtn').addEventListener('click', reset);
$('undoBtn').addEventListener('click', () => { if (!state.hist.length) return; state.b = state.hist.pop(); state.done = false; state.lastCpu = null; render(); });
$('dR').addEventListener('input', (e) => { state.depth = Math.round(Number(e.target.value)); render(); });
$('abC').addEventListener('change', (e) => { state.ab = e.target.checked; render(); });
$('evC').addEventListener('change', (e) => { state.ev = e.target.checked; render(); });
reset();
window.Steps.init('minimax-tictactoe', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (num(v.depth)) state.depth = Math.max(1, Math.min(9, Math.round(num(v.depth))));
    if (v.ab) state.ab = v.ab === 'on';
    if (v.ev) state.ev = v.ev === 'on';
    if (v.first) { state.first = v.first; setFirst(v.first); }
    reset();
  }
  $('dR').disabled = !!v.depthLock;
  render();
});

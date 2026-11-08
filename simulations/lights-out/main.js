'use strict';

/*
 * ライツアウトを解く（GF(2) の連立方程式）。押す場所を未知数にした n²×n² の行列を、XOR のガウスの消去法で本当に解く。自由な変数があるときは全部の組み合わせを試して押す回数が最少の解を選ぶ。
 */
const { $, seg, rng, num } = window.Kit;
const state = { n: 5, on: [], hist: [], moves: 0, hint: false, edit: false, seed: 1 };
const lesson = { answer: 'show' };
const nb = (i, n) => { const r = Math.floor(i / n), c = i % n, out = [i]; if (r) out.push(i - n); if (r < n - 1) out.push(i + n); if (c) out.push(i - 1); if (c < n - 1) out.push(i + 1); return out; };
function solve(on, n) {
  const N = n * n, A = Array.from({ length: N }, (_, i) => { const row = new Uint8Array(N + 1); for (let j = 0; j < N; j++) if (nb(j, n).includes(i)) row[j] = 1; row[N] = on[i]; return row; });
  const piv = []; let r = 0;
  for (let c = 0; c < N && r < N; c++) { let p = -1; for (let k = r; k < N; k++) if (A[k][c]) { p = k; break; } if (p < 0) continue; [A[r], A[p]] = [A[p], A[r]]; for (let k = 0; k < N; k++) if (k !== r && A[k][c]) for (let j = c; j <= N; j++) A[k][j] ^= A[r][j]; piv.push(c); r++; }
  for (let k = r; k < N; k++) if (A[k][N]) return { ok: false, rank: r };
  const free = []; for (let c = 0; c < N; c++) if (!piv.includes(c)) free.push(c);
  let best = null;
  for (let m = 0; m < 1 << Math.min(free.length, 12); m++) {
    const x = new Uint8Array(N); free.forEach((c, k) => { x[c] = (m >> k) & 1; });
    piv.forEach((c, k) => { let v = A[k][N]; for (let j = c + 1; j < N; j++) if (A[k][j]) v ^= x[j]; x[c] = v; });
    const w = x.reduce((a, b) => a + b, 0); if (!best || w < best.w) best = { x, w };
  }
  return { ok: true, x: best.x, w: best.w, rank: r, free: free.length };
}
function newPuzzle() { const R = rng(state.seed++), N = state.n * state.n; state.on = Array(N).fill(0); for (let k = 0; k < N; k++) if (R() < 0.4) nb(k, state.n).forEach((j) => { state.on[j] ^= 1; }); if (!state.on.some((v) => v)) nb(Math.floor(N / 2), state.n).forEach((j) => { state.on[j] ^= 1; }); state.hist = []; state.moves = 0; render(); }
function press(i) { state.hist.push(state.on.slice()); if (state.edit) state.on[i] ^= 1; else { nb(i, state.n).forEach((j) => { state.on[j] ^= 1; }); state.moves++; } render(); }
function render() {
  const hide = lesson.answer !== 'show', n = state.n, S = solve(state.on, n), lit = state.on.reduce((a, b) => a + b, 0);
  $('grid').style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  $('grid').innerHTML = state.on.map((v, i) => `<button class="${v ? 'on' : ''} ${state.hint && !hide && S.ok && S.x[i] ? 'hint' : ''}" data-i="${i}" aria-label="${Math.floor(i / n) + 1} 行 ${i % n + 1} 列（${v ? 'ついている' : '消えている'}）"><span class="n">${i + 1}</span></button>`).join('');
  $('sOn').textContent = `${lit} 個`; $('sMoves').textContent = `${state.moves} 回`;
  $('sMin').textContent = hide ? '？' : S.ok ? `${S.w} 回` : '解なし';
  $('msg').innerHTML = !lit ? '<span class="pill ok">全部消えた！</span>' : state.edit ? '問題を作っている。マスを押すとそのライトだけ切りかわる。' : 'マスを押して、ライトを全部消そう。';
  $('calc').innerHTML = hide ? '解き方は、予想してから開こう。' : `未知数：各マスを押すか（1）押さないか（0）… ${n * n} 個<br>式：各ライトについて「自分と上下左右の押した数の XOR ＝ 今のライト」… ${n * n} 本<br>XOR の消去法で、本当に使える式の数（階数）＝ ${S.rank}${S.ok ? `<br>答えの数 ＝ 2<sup>${n * n - S.rank}</sup> ＝ ${2 ** (n * n - S.rank)} 通り。一番少ないのは ${S.w} 回<br>押す場所：${[...S.x].map((v, i) => (v ? i + 1 : null)).filter(Boolean).join('・') || 'なし'}` : '<br>どの組み合わせで押しても消せない並べ方'}`;
  $('hintC').checked = state.hint; $('editC').checked = state.edit;
}
$('grid').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) press(Number(b.dataset.i)); });
const setN = seg('nSeg', (v) => { state.n = Number(v); newPuzzle(); });
$('newBtn').addEventListener('click', newPuzzle);
$('undoBtn').addEventListener('click', () => { if (!state.hist.length) return; state.on = state.hist.pop(); if (!state.edit) state.moves = Math.max(0, state.moves - 1); render(); });
$('hintC').addEventListener('change', (e) => { state.hint = e.target.checked; render(); });
$('editC').addEventListener('change', (e) => { state.edit = e.target.checked; render(); });
newPuzzle();
window.Steps.init('lights-out', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.n) { state.n = Number(v.n); setN(v.n); }
    if (v.board) { const cells = String(v.board).split(/[ ,、]+/).map(Number).filter((x) => x >= 1 && x <= state.n * state.n); state.on = Array(state.n * state.n).fill(0); cells.forEach((c) => { state.on[c - 1] = 1; }); state.hist = []; state.moves = 0; } else if (v.n) newPuzzle();
    if (v.hint) state.hint = v.hint === 'on';
  }
  $('hintC').disabled = !!v.hintLock;
  render();
});

'use strict';

/*
 * エラトステネスのふるいと素数（中1 A(1) 素数）
 * 1〜N を並べ、2・3・5・7 … の倍数を順に消していくと、残った数が素数になる。
 * 先に「素数だと思う数」を押して予想しておき、ふるった結果とくらべることもできる。
 */

const { hideable } = window.Plot;
const $ = (id) => document.getElementById(id);
const XCOL = { 2: '#d0402b', 3: '#e2703a', 5: '#8a4fd1', 7: '#23885b', 11: '#1f7ad1', 13: '#b88a00' };

const state = { N: 100, cols: 10, mode: 'sieve', out: new Map(), primes: [], p: 1, guess: new Set(), twin: false, playing: false };
const lesson = { answer: 'show', nLock: false };

const isPrime = (n) => { if (n < 2) return false; for (let p = 2; p * p <= n; p++) if (n % p === 0) return false; return true; };
function reset() { state.out = new Map([[1, 0]]); state.primes = []; state.p = 1; state.playing = false; }
const finished = () => state.p * state.p > state.N && state.p > 1;
function nextP() { let q = state.p + 1; while (q <= state.N && state.out.has(q)) q++; return q; }

function step() {
  if (finished()) return;
  const q = nextP();
  if (q > state.N) { state.p = q; return; }
  state.p = q;
  state.primes.push(q);
  for (let m = q * q; m <= state.N; m += q) if (!state.out.has(m)) state.out.set(m, q);
  if (q * q > state.N) {
    // 残りはすべて素数
    for (let n = q + 1; n <= state.N; n++) if (!state.out.has(n)) state.primes.push(n);
  }
}

function render() {
  const hidden = lesson.answer !== 'show';
  const g = $('grid');
  g.style.gridTemplateColumns = `repeat(${state.cols}, minmax(0, 1fr))`;
  g.style.maxWidth = `${state.cols * Math.max(30, Math.min(52, 1400 / Math.sqrt(state.N * 2)))}px`;
  if (g.children.length !== state.N) {
    g.innerHTML = '';
    for (let n = 1; n <= state.N; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.addEventListener('click', () => {
        if (state.mode !== 'guess' || n === 1) return;
        if (state.guess.has(n)) state.guess.delete(n); else state.guess.add(n);
        render();
      });
      g.append(b);
    }
  }
  const fin = finished();
  const primeSet = new Set(state.primes);
  [...g.children].forEach((b, i) => {
    const n = i + 1;
    const out = state.out.has(n);
    b.className = '';
    if (out) { b.classList.add('out'); b.style.setProperty('--xc', XCOL[state.out.get(n)] || '#5b6672'); }
    if (primeSet.has(n)) b.classList.add('prime');
    if (n === state.p && !fin) b.classList.add('cur');
    if (state.guess.has(n)) b.classList.add('guess');
    if (fin && state.guess.has(n) && !isPrime(n)) b.classList.add('ng');
    if (state.twin && fin && isPrime(n) && (isPrime(n + 2) && n + 2 <= state.N || isPrime(n - 2))) b.classList.add('twin');
  });
  // 状態
  let st;
  if (state.p === 1) st = 'まず 1 を消す（1 は素数ではない）。「次の素数の倍数を消す」で 2 の倍数から。';
  else if (!fin) st = `いま：${state.p} を残して、${state.p} の倍数（${state.p}² ＝ ${state.p * state.p} から）を消した。次は ${nextP() <= state.N ? nextP() : '—'}。`;
  else st = `${state.p}² ＝ ${state.p * state.p} が ${state.N} をこえたので、残った数はすべて素数です。`;
  $('status').textContent = st;
  if (state.mode === 'guess' && fin) {
    const right = [...state.guess].filter(isPrime).length, wrong = state.guess.size - right;
    const total = Array.from({ length: state.N }, (_, i) => i + 1).filter(isPrime).length;
    $('status').textContent += `　予想：${state.guess.size} 個押して、正しい ${right} 個・まちがい ${wrong} 個（素数は全部で ${total} 個）`;
  }
  $('count').innerHTML = `1〜${state.N} の素数の個数：<b></b>`;
  const total = Array.from({ length: state.N }, (_, i) => i + 1).filter(isPrime).length;
  hideable($('count').querySelector('b'), fin ? `${total} 個` : `${state.primes.length} 個（ふるい中）`, hidden && !fin);
  $('plist').textContent = state.primes.join('、');
  $('stepBtn').disabled = fin;
  $('allBtn').disabled = fin;
  $('nRange').value = state.N; $('nRange').disabled = lesson.nLock;
  $('nVal').textContent = state.N;
  $('cRange').value = state.cols; $('cVal').textContent = state.cols;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  $('twinChk').checked = state.twin;
}

let timer = null;
$('stepBtn').addEventListener('click', () => { if (state.p === 1) { state.out.set(1, 0); } step(); render(); });
$('allBtn').addEventListener('click', () => {
  clearInterval(timer);
  timer = setInterval(() => { step(); render(); if (finished()) clearInterval(timer); }, 450);
});
$('resetBtn').addEventListener('click', () => { clearInterval(timer); reset(); render(); });
$('nRange').addEventListener('input', (e) => { clearInterval(timer); state.N = Number(e.target.value); state.guess = new Set([...state.guess].filter((n) => n <= state.N)); reset(); render(); });
$('cRange').addEventListener('input', (e) => { state.cols = Number(e.target.value); render(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; render(); }));
$('twinChk').addEventListener('change', (e) => { state.twin = e.target.checked; render(); });
reset();
render();

// ---------- 授業の流れ ----------
window.Steps.init('sieve-primes', (v, { entered }) => {
  if (entered) {
    clearInterval(timer);
    const N = Number(v.N);
    if (v.N !== null && v.N !== '' && Number.isFinite(N)) state.N = Math.min(400, Math.max(20, Math.round(N)));
    const c = Number(v.cols);
    if (v.cols !== null && v.cols !== '' && Number.isFinite(c)) state.cols = Math.min(12, Math.max(5, Math.round(c)));
    if (v.mode) state.mode = v.mode;
    if (v.mode === 'guess') state.guess = new Set();
    reset();
    if (v.auto) { while (!finished()) step(); }
  }
  lesson.nLock = !!v.nLock;
  lesson.answer = v.answer;
  render();
});

'use strict';

/*
 * メンデルの遺伝の法則（中3 理2-(5) 遺伝の規則性と遺伝子）
 * エンドウの種子の形を決める遺伝子：丸（A、顕性）としわ（a、潜性）。親の遺伝子の組み合わせから、
 * 生殖細胞には遺伝子が1つずつ分かれて入り（分離の法則）、子の組み合わせはかけ合わせの表（4 マス）で決まる。
 * 丸の純系（AA）× しわの純系（aa）→ 子はすべて Aa（丸）→ 子どうし（Aa × Aa）→ 孫は 丸：しわ ＝ 3：1。
 * たくさんの種子をつくる実験では、数が多いほど理論の比に近づく（メンデルの実験では 5474：1850）。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p1: 'AA', p2: 'aa', n: 100, res: null, guess: null };
const lesson = { answer: 'show', lock: false };
const sortG = (g) => (g[0] === 'a' && g[1] === 'A' ? 'Aa' : g);
const round = (g) => g.includes('A');
function cells() { const out = []; for (const x of state.p1) for (const y of state.p2) out.push(sortG(x + y)); return out; }
function ratio() { const r = cells().filter(round).length; return `${r === 4 ? '1:0' : r === 3 ? '3:1' : r === 2 ? '1:1' : r === 0 ? '0:1' : `${r}:${4 - r}`}`; }
function cross() {
  const res = { AA: 0, Aa: 0, aa: 0 };
  for (let i = 0; i < state.n; i++) { const g = sortG(state.p1[Math.random() < 0.5 ? 0 : 1] + state.p2[Math.random() < 0.5 ? 0 : 1]); res[g]++; }
  state.res = res;
}
const cv = $('bars'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.clearRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textBaseline = 'middle';
  if (!state.res) { c.fillStyle = '#5b6672'; c.textAlign = 'center'; c.fillText('「かけ合わせる」を押すと、できた種子の数をグラフにします', W / 2, H / 2); return; }
  const R = state.res.AA + state.res.Aa, Wr = state.res.aa, tot = R + Wr;
  const rows = [['丸', R, '#d9c34a'], ['しわ', Wr, '#a8932a']];
  rows.forEach(([n, v, col], i) => {
    const y = H * (0.3 + i * 0.36), bw = (W - 140) * (v / tot);
    c.fillStyle = col; c.fillRect(70, y - 18, bw, 36);
    c.fillStyle = '#1f2933'; c.textAlign = 'right'; c.fillText(n, 60, y); c.textAlign = 'left'; c.fillText(`${v} 個（${fmt((v / tot) * 100, 1)}%）`, 76 + bw, y);
  });
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  for (const [id, k] of [['p1Seg', 'p1'], ['p2Seg', 'p2']]) document.querySelectorAll(`#${id} button`).forEach((b) => { b.classList.toggle('active', b.dataset.g === state[k]); b.disabled = lesson.lock && b.dataset.g !== state[k]; });
  const desc = (g) => `${g}（${round(g) ? '丸' : 'しわ'}${g === 'Aa' ? '・純系でない' : '・純系'}）`;
  $('parents').textContent = `${desc(state.p1)} × ${desc(state.p2)}`;
  const C = cells();
  $('pun').innerHTML = `<tr><th></th><th>${state.p2[0]}</th><th>${state.p2[1]}</th></tr><tr><th>${state.p1[0]}</th><td></td><td></td></tr><tr><th>${state.p1[1]}</th><td></td><td></td></tr>`;
  $('pun').querySelectorAll('td').forEach((td, i) => hideable(td, `${C[i]}<br><small>${round(C[i]) ? '丸' : 'しわ'}</small>`, hidden));
  $('nR').value = state.n; $('nV').textContent = `${state.n}`;
  if (state.res) {
    const R = state.res.AA + state.res.Aa, Wr = state.res.aa;
    $('count').innerHTML = `丸 ${R} 個、しわ ${Wr} 個<br>丸 ÷ しわ ＝ ${Wr ? fmt(R / Wr, 2) : '—'}<br><small>AA ${state.res.AA}・Aa ${state.res.Aa}・aa ${state.res.aa}</small>`;
  } else $('count').textContent = '種子の数を決めて、かけ合わせよう。';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === ratio() ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === ratio() ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), `理論の比 丸：しわ ＝ ${ratio().replace(':', '：')}。生殖細胞には、対になっている遺伝子が1つずつ分かれて入る（分離の法則）。A があると丸（顕性）、aa のときだけしわ（潜性）`, hidden);
  $('info').querySelector('b').style.fontSize = '0.92rem';
  $('f1Btn').disabled = !state.res || lesson.lock;
  draw();
}
for (const [id, k] of [['p1Seg', 'p1'], ['p2Seg', 'p2']]) document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener('click', () => { state[k] = b.dataset.g; state.res = null; state.guess = null; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { cross(); update(); });
$('f1Btn').addEventListener('click', () => {
  // 子の中から1つ選んで自家受粉（子どうし）。AA×aa の子なら Aa×Aa
  const kids = cells();
  const g = kids[Math.floor(Math.random() * 4)];
  state.p1 = g; state.p2 = g; state.res = null; state.guess = null; update();
});
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('mendel', (v, { entered }) => {
  if (entered) {
    if (v.cross) { const [a, b] = v.cross.split('x'); state.p1 = a; state.p2 = b; }
    state.res = null; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

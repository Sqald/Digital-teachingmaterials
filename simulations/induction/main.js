'use strict';

/*
 * 数学的帰納法（数B (1) 数列）
 * ドミノ 20 枚。「1 枚目がたおれる」「k 枚目がたおれると次もたおれる（ある 1 か所だけすき間を空けられる）」の 2 つを切りかえて、全部たおれるかを見せる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const M = 20, GAP = 12;
const PROOF = [
  '[1] n ＝ 1 のとき　左辺 ＝ 1、右辺 ＝ 1 × 2 ÷ 2 ＝ 1 なので成り立つ。',
  '[2] n ＝ k のとき成り立つ、つまり 1 ＋ 2 ＋ … ＋ k ＝ k(k ＋ 1)/2 と仮定する。',
  'n ＝ k ＋ 1 のとき　左辺 ＝ 1 ＋ 2 ＋ … ＋ k ＋ (k ＋ 1) ＝ k(k ＋ 1)/2 ＋ (k ＋ 1)',
  '＝ (k ＋ 1)(k ＋ 2)/2 ＝ (k ＋ 1){(k ＋ 1) ＋ 1}/2 となり、n ＝ k ＋ 1 のときも成り立つ。',
  '[1][2] より、すべての自然数 n で成り立つ。',
];
const state = { first: true, chain: true, t: -1, n: 5, k: 0 };
const lesson = { answer: 'show', lock: false };
function fallen(i) {
  // i 枚目（1 から）がたおれた度合い（0〜1）
  if (state.t < 0 || !state.first) return 0;
  const limit = state.chain ? M : GAP;
  if (i > limit) return 0;
  return Math.max(0, Math.min(1, state.t - (i - 1) * 0.35));
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, base = H * 0.8, sp = (W - 40) / M, dh = Math.min(H * 0.6, sp * 2.2), dw = Math.max(4, sp * 0.22);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#c9b48a'; ctx.fillRect(0, base, W, 6);
  for (let i = 1; i <= M; i++) {
    const x = 20 + (i - 0.5) * sp + (!state.chain && i > GAP ? sp * 0.8 : 0), f = fallen(i), ang = f * Math.min(1.3, Math.atan2(sp, dh) + 0.95);
    ctx.save(); ctx.translate(x + dw / 2, base); ctx.rotate(ang);
    ctx.fillStyle = i <= state.n ? '#1f7ad1' : '#8a97a8'; ctx.fillRect(-dw, -dh, dw, dh);
    ctx.restore();
    ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(i), x, base + 18);
  }
  if (!state.chain) { ctx.fillStyle = '#d0402b'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText('すき間（k → k＋1 が言えない）', 20 + GAP * sp + sp * 0.4, base - dh - 8); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.n;
  $('firstChk').checked = state.first; $('chainChk').checked = state.chain;
  $('firstChk').disabled = $('chainChk').disabled = lesson.lock;
  $('nR').value = n; $('nV').textContent = n;
  $('proof').innerHTML = PROOF.map((p, i) => `<li class="${i < state.k ? 'on' : ''}${i === state.k - 1 ? ' cur' : ''}">${i < state.k ? p : '……'}</li>`).join('');
  $('nextBtn').disabled = state.k >= PROOF.length;
  const sum = (n * (n + 1)) / 2;
  $('calc').innerHTML = `n ＝ ${n}：左辺 1 ＋ … ＋ ${n} ＝ ${sum}<br>右辺 ${n} × ${n + 1} ÷ 2 ＝ <b></b><br>すべてのドミノがたおれる？：<span></span>`;
  hideable($('calc').querySelector('b'), String(sum), hidden);
  hideable($('calc').querySelector('span'), state.first && state.chain ? 'たおれる（[1][2] がそろっている）' : !state.first ? 'たおれない（[1] がない）' : `${GAP} 枚目までしかたおれない（[2] がない）`, hidden);
  redraw();
}
let raf = 0, last = 0;
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt * 4; draw(); if (state.t < M * 0.35 + 1.5) raf = requestAnimationFrame(tick); }
$('pushBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.t = 0; last = performance.now(); raf = requestAnimationFrame(tick); });
$('resetBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.t = -1; update(); });
$('firstChk').addEventListener('change', (e) => { state.first = e.target.checked; state.t = -1; update(); });
$('chainChk').addEventListener('change', (e) => { state.chain = e.target.checked; state.t = -1; update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(PROOF.length, state.k + 1); update(); });
$('allBtn').addEventListener('click', () => { state.k = PROOF.length; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('induction', (v, { entered }) => {
  if (entered) { state.t = -1; state.k = v.proof === 'all' ? PROOF.length : 0; if (v.first !== undefined) state.first = !!v.first; if (v.chain !== undefined) state.chain = !!v.chain; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

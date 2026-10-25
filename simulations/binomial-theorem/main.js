'use strict';

/*
 * 二項定理と係数（数Ⅱ (1) 式と証明）
 * (a ＋ b)ⁿ の aⁿ⁻ᵏbᵏ の係数 ＝ nCk（n 個のかっこから b を選ぶ k 個の選び方）。
 * 計算機：(px ＋ q)ⁿ の xᵏ の係数 ＝ nCk pᵏ qⁿ⁻ᵏ。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 5, pick: [], k: 2, p: 2, q: -3, ck: 2 };
const lesson = { answer: 'show', lock: false };
const C = (n, r) => { if (r < 0 || r > n) return 0; let v = 1; for (let i = 1; i <= r; i++) v = (v * (n - r + i)) / i; return Math.round(v); };
const sup = (e) => (e === 0 ? '' : e === 1 ? '' : `<sup>${e}</sup>`);
function term(k, n) { const a = n - k, parts = []; if (a) parts.push(`a${sup(a)}`); if (k) parts.push(`b${sup(k)}`); return parts.join('') || '1'; }
function draw() {
  const c = $('pas'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, rows = 11, dy = H / (rows + 0.5), dx = Math.min(W / 12, dy * 1.4);
  x.clearRect(0, 0, W, H);
  for (let n = 0; n < rows; n++) for (let k = 0; k <= n; k++) {
    const cx = W / 2 + (k - n / 2) * dx, cy = dy * (n + 0.7), on = n === state.n, cur = on && k === state.k;
    x.fillStyle = cur ? '#e2703a' : on ? '#cfe2f6' : '#f4f6f8'; x.beginPath(); x.arc(cx, cy, Math.min(dx, dy) * 0.45, 0, Math.PI * 2); x.fill();
    x.fillStyle = cur ? '#fff' : '#1f2933'; x.font = `${on ? '700 ' : ''}${Math.min(13, dx * 0.32)}px ${Plot.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(C(n, k)), cx, cy + 1);
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.n;
  if (state.pick.length !== n) state.pick = Array.from({ length: n }, (_, i) => i < state.k);
  if (state.k > n) state.k = n;
  for (const [id, k] of [['nR', 'n'], ['pR', 'p'], ['qR', 'q'], ['kR', 'ck']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = state[k]; }
  $('nR').disabled = lesson.lock; $('kR').max = n; if (state.ck > n) state.ck = n;
  $('factors').innerHTML = state.pick.map((b, i) => `<button type="button" data-i="${i}">(<span class="${b ? '' : 'on'}">a</span> ＋ <span class="${b ? 'on' : ''}">b</span>)</button>`).join('');
  $('factors').querySelectorAll('button').forEach((bt) => bt.addEventListener('click', () => { const i = Number(bt.dataset.i); state.pick[i] = !state.pick[i]; state.k = state.pick.filter(Boolean).length; update(); }));
  $('expand').innerHTML = `(a ＋ b)${sup(n) || (n === 1 ? '' : '')} ＝ ` + Array.from({ length: n + 1 }, (_, k) => `<span class="t${k === state.k ? ' cur' : ''}" data-k="${k}">${hidden && k === state.k ? '？' : C(n, k) === 1 ? '' : C(n, k)}${term(k, n)}</span>`).join(' ＋ ');
  $('expand').querySelectorAll('.t').forEach((t) => t.addEventListener('click', () => { state.k = Number(t.dataset.k); state.pick = Array.from({ length: n }, (_, i) => i < state.k); update(); }));
  const k = state.ck, coef = C(n, k) * state.p ** k * state.q ** (n - k);
  $('calc').innerHTML = `選んだ項 a${sup(n - state.k)}b${sup(state.k)}：b を ${state.k} 個えらぶ → <sub>${n}</sub>C<sub>${state.k}</sub> ＝ <b></b> 通り<br>係数の和：2<sup>${n}</sup> ＝ ${2 ** n}<hr>(${state.p}x ${state.q >= 0 ? '＋' : '−'} ${Math.abs(state.q)})<sup>${n}</sup> の x<sup>${k}</sup> の係数<br><sub>${n}</sub>C<sub>${k}</sub> × (${state.p})<sup>${k}</sup> × (${state.q})<sup>${n - k}</sup> ＝ <span></span>`;
  hideable($('calc').querySelector('b'), String(C(n, state.k)), hidden);
  hideable($('calc').querySelector('span'), `${C(n, k)} × ${state.p ** k} × ${state.q ** (n - k)} ＝ ${coef}`, hidden);
  redraw();
}
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); state.pick = []; update(); });
for (const [id, k] of [['pR', 'p'], ['qR', 'q'], ['kR', 'ck']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('binomial-theorem', (v, { entered }) => {
  if (entered) { const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) { state.n = Math.max(0, Math.min(10, Math.round(n))); state.pick = []; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

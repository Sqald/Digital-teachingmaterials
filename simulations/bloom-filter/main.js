'use strict';

/*
 * 「たぶんある」を速く調べる（ブルームフィルタ）。FNV-1a を種で変えた k 個のハッシュで、m ビットの表に言葉を本当に登録・調べる。偽陽性の確率を理論の式と、登録していない 1,000 語での実験の両方で出す。サイト名は架空（.example）。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const BAD = Array.from({ length: 20 }, (_, i) => `free-prize-${i + 1}.example`);
const state = { m: 128, k: 3, items: [], q: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
function h(s, seed) { let x = (2166136261 ^ Math.imul(seed, 16777619)) >>> 0; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995) >>> 0; x ^= x >>> 15; return x >>> 0; }
const pos = (s) => Array.from({ length: state.k }, (_, i) => h(s, i + 1) % state.m);
function table() { const b = new Uint8Array(state.m); state.items.forEach((s) => pos(s).forEach((p) => { b[p] = 1; })); return b; }
const theory = (n) => (1 - Math.exp((-state.k * n) / state.m)) ** state.k;
function measured(b) { let fp = 0; for (let i = 0; i < 1000; i++) if (pos(`test-word-${i}.example`).every((p) => b[p])) fp++; return fp / 1000; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 40, Rr = W - 10, T = 10, B = H - 22, X = (n) => L + (n / 60) * (Rr - L), Y = (p) => B - p * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(Rr, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('100%', L - 3, Y(1) + 4); ctx.fillText('0%', L - 3, B); ctx.textAlign = 'center'; [0, 20, 40, 60].forEach((n) => ctx.fillText(n, X(n), H - 8)); ctx.fillText('登録した数', (L + Rr) / 2, H - 0);
  if (!hide) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let n = 0; n <= 60; n++) { if (n) ctx.lineTo(X(n), Y(theory(n))); else ctx.moveTo(X(0), Y(0)); } ctx.stroke(); ctx.lineWidth = 1; }
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(state.items.length), Y(theory(state.items.length)), 5, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', b = table(), qp = state.q ? pos(state.q) : [];
  $('mR').value = state.m; $('mV').textContent = state.m; $('kR').value = state.k; $('kV').textContent = state.k;
  $('bits').innerHTML = Array.from(b).map((v, i) => `<span class="${v ? 'on' : ''} ${qp.includes(i) ? 'hit' : ''}">${i}</span>`).join('');
  const n = state.items.length, fp = measured(b);
  $('sN').textContent = `${n} 個`; $('sT').textContent = hide ? '？' : `${(theory(n) * 100).toFixed(1)}%`; $('sM').textContent = hide ? '？' : `${(fp * 100).toFixed(1)}%`;
  if (state.q) { const all = qp.every((p) => b[p]), real = state.items.includes(state.q); $('qOut').innerHTML = `「${esc(state.q)}」→ 番号 ${qp.join('・')}<br>${hide ? '？' : all ? `<span class="pill warn">たぶんある</span>${real ? '（本当に登録してある）' : '（じつは登録していない！ 偽陽性）'}` : '<span class="pill ok">絶対にない</span> 0 のビットがある'}`; } else $('qOut').textContent = '言葉を入れて「調べる」。';
  $('calc').innerHTML = hide ? '予想してから開こう。' : `理論の確率 ＝ (1 − e<sup>−k×n÷m</sup>)<sup>k</sup> ＝ (1 − e<sup>−${state.k}×${n}÷${state.m}</sup>)<sup>${state.k}</sup> ＝ ${(theory(n) * 100).toFixed(2)}%<br>表の大きさ：${state.m} ビット ＝ ${state.m / 8} バイト（リストをそのまま持つと ${state.items.reduce((a, s) => a + s.length, 0)} バイト）`;
  redraw();
}
$('addBtn').addEventListener('click', () => { const s = $('addIn').value.trim(); if (s && !state.items.includes(s)) state.items.push(s); $('addIn').value = ''; render(); });
$('fillBtn').addEventListener('click', () => { BAD.forEach((s) => { if (!state.items.includes(s)) state.items.push(s); }); render(); });
$('clrBtn').addEventListener('click', () => { state.items = []; render(); });
$('qBtn').addEventListener('click', () => { state.q = $('qIn').value.trim(); render(); });
$('mR').addEventListener('input', (e) => { state.m = Math.round(Number(e.target.value)); render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('bloom-filter', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.m)) state.m = num(v.m); if (num(v.k)) state.k = num(v.k); if (v.fill === 'on') { state.items = BAD.slice(); } if (v.fill === 'off') state.items = []; }
  render();
});

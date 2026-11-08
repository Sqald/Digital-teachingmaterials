'use strict';

/*
 * 傷があっても再生できる（インターリーブ）。4 ビットずつハミング(7,4) 符号にし、D 個の符号語を行に並べて列の順に送る（ブロックインターリーブ）。連続した L ビットを反転させ、もとの順にもどしてシンドロームで本当に 1 ビット訂正する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { tx: 'HELLO, WORLD!', D: 1, pos: 30, len: 6 };
const lesson = { answer: 'show' };
const cv = $('cv');
// ハミング(7,4)：位置 1〜7、検査ビットは 1, 2, 4 番
function enc(d) { const [d1, d2, d3, d4] = d, p1 = d1 ^ d2 ^ d4, p2 = d1 ^ d3 ^ d4, p4 = d2 ^ d3 ^ d4; return [p1, p2, d1, p4, d2, d3, d4]; }
function dec(c) { const s = (c[0] ^ c[2] ^ c[4] ^ c[6]) | ((c[1] ^ c[2] ^ c[5] ^ c[6]) << 1) | ((c[3] ^ c[4] ^ c[5] ^ c[6]) << 2), x = c.slice(); if (s) x[s - 1] ^= 1; return { d: [x[2], x[4], x[5], x[6]], s }; }
function run() {
  const bytes = [...new TextEncoder().encode(state.tx)].filter((b) => b < 128), nib = []; bytes.forEach((b) => { nib.push([(b >> 7) & 1, (b >> 6) & 1, (b >> 5) & 1, (b >> 4) & 1], [(b >> 3) & 1, (b >> 2) & 1, (b >> 1) & 1, b & 1]); });
  const D = state.D; while (nib.length % D) nib.push([0, 0, 0, 0]);
  const cw = nib.map(enc), order = []; // order[k] = [符号語の番号, その中の位置]
  for (let b = 0; b < cw.length; b += D) for (let j = 0; j < 7; j++) for (let r = 0; r < D; r++) order.push([b + r, j]);
  const sent = order.map(([w, j]) => cw[w][j]), N = sent.length, hit = new Set(); for (let k = state.pos; k < Math.min(N, state.pos + state.len); k++) hit.add(k);
  const rcw = cw.map((c) => c.slice()); order.forEach(([w, j], k) => { if (hit.has(k)) rcw[w][j] ^= 1; });
  const errs = cw.map((c, w) => c.reduce((a, b, j) => a + (b !== rcw[w][j] ? 1 : 0), 0));
  const fixed = rcw.map(dec).map((x) => x.d), raw = rcw.map((c) => [c[2], c[4], c[5], c[6]]);
  const toB = (ns) => bytes.map((_, i) => [...ns[2 * i], ...ns[2 * i + 1]].reduce((a, b) => a * 2 + b, 0));
  return { bytes, cw, order, N, hit, errs, rawB: toB(raw), fixB: toB(fixed) };
}
const COLS = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad', '#c0392b', '#16a085', '#d35400', '#2c3e50'];
function draw() {
  const { ctx, W, H } = canvas(cv), R = run(), per = Math.min(56, Math.ceil(R.N / 4)), rows = Math.ceil(R.N / per), cw = (W - 16) / per, ch = Math.min(26, (H - 30) / Math.max(1, rows));
  ctx.font = `${Math.min(11, cw * 0.7)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  R.order.forEach(([w, j], k) => { const x = 8 + (k % per) * cw, y = 6 + Math.floor(k / per) * ch, bad = R.errs[w] >= 2; ctx.fillStyle = COLS[w % COLS.length]; ctx.globalAlpha = 0.25 + (j >= 0 ? 0.35 : 0); ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1); ctx.globalAlpha = 1; if (R.hit.has(k)) { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2); ctx.lineWidth = 1; } ctx.fillStyle = COLORS.ink; ctx.fillText(R.cw[w][j], x + cw / 2, y + ch / 2); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '11px sans-serif'; ctx.fillText(`送る順に ${R.N} ビット。同じ色＝同じ 7 ビットのまとまり（${R.cw.length} 個）`, 8, 8 + rows * ch);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = run(), show = (bs) => bs.map((b, i) => { const c = b >= 32 && b < 127 ? String.fromCharCode(b) : '□'; return b === R.bytes[i] ? Kit.esc(c) : `<span class="bad">${Kit.esc(c)}</span>`; }).join('');
  $('pR').max = Math.max(0, R.N - 1); if (state.pos > R.N - 1) state.pos = Math.max(0, R.N - 1); $('pR').value = state.pos; $('pV').textContent = state.pos; $('lR').value = state.len; $('lV').textContent = `${state.len}`;
  $('raw').innerHTML = show(R.rawB); $('fix').innerHTML = hide ? '？' : show(R.fixB);
  const one = R.errs.filter((e) => e === 1).length, many = R.errs.filter((e) => e >= 2).length;
  $('sOk').textContent = hide ? '？' : `${one} 個`; $('sBad').textContent = hide ? '？' : `${many} 個`; $('sBad').className = `v ${hide ? '' : many ? 'bad' : 'good'}`;
  $('calc').innerHTML = `7 ビットのまとまりは 1 ビットまでなら直せる<br>傷の長さ ${state.len} ビット、混ぜる数 ${state.D}<br>${state.D === 1 ? `混ぜないと、傷は となり合う ${Math.ceil(state.len / 7) + 1} 個くらいのまとまりに集中する` : `混ぜると、となりのビットは ${state.D} 個のちがうまとまりのもの<br>傷が ${state.D} ビット以下なら、どのまとまりも 1 ビットしかこわれない`}${hide ? '' : `<br>2 ビット以上こわれたまとまり：${many} 個`}`;
  redraw();
}
const Kit = window.Kit;
$('txIn').addEventListener('input', (e) => { state.tx = e.target.value.slice(0, 30) || ' '; render(); });
const setD = seg('dSeg', (v) => { state.D = Number(v); render(); });
$('pR').addEventListener('input', (e) => { state.pos = Math.round(Number(e.target.value)); render(); });
$('lR').addEventListener('input', (e) => { state.len = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
$('txIn').value = state.tx;
render();
window.Steps.init('interleave-burst', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.D) { state.D = Number(v.D); setD(v.D); } if (num(v.len) !== null) state.len = num(v.len); if (num(v.pos) !== null) state.pos = num(v.pos); }
  render();
});

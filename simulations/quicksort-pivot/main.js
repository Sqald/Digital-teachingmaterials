'use strict';

/*
 * クイックソートと基準値。基準値の選び方（先頭・真ん中・3 つの中央値・ランダム）とデータ（ばらばら・小さい順・大きい順・同じ数が多い）を選び、ロムート式の分割で本当に並べかえて比べた回数を数え、分割の木（段ごとの区間）を記録して描く。n log₂ n と n(n−1)/2 とくらべる。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { pv: 'first', data: 'rand', n: 32, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function makeData() { const R = rng(state.seed * 97 + state.n), n = state.n; let a = Array.from({ length: n }, (_, i) => i + 1); if (state.data === 'rand') a = R.shuffle(a); if (state.data === 'rev') a.reverse(); if (state.data === 'few') a = Array.from({ length: n }, () => 1 + R.int(3)); return a; }
function sort(a0) {
  const a = [...a0], R = rng(state.seed + 5), segs = []; let cmp = 0, maxD = 0;
  const choose = (lo, hi) => { if (state.pv === 'first') return lo; if (state.pv === 'mid') return (lo + hi) >> 1; if (state.pv === 'rand') return lo + R.int(hi - lo + 1); const m = (lo + hi) >> 1, c = [[a[lo], lo], [a[m], m], [a[hi], hi]].sort((x, y) => x[0] - y[0]); cmp += 3; return c[1][1]; };
  // 深い再帰でもこわれないように、自前のスタックで回す
  const st = [[0, a.length - 1, 0]]; const run = () => { while (st.length) { const [lo, hi, d] = st.pop(); if (lo > hi) continue; maxD = Math.max(maxD, d + 1); if (lo === hi) { segs.push({ lo, hi, d, p: lo }); continue; } const pi = choose(lo, hi); [a[pi], a[hi]] = [a[hi], a[pi]]; const pv = a[hi]; let s = lo; for (let i = lo; i < hi; i++) { cmp++; if (a[i] < pv) { [a[i], a[s]] = [a[s], a[i]]; s++; } } [a[s], a[hi]] = [a[hi], a[s]]; segs.push({ lo, hi, d, p: s }); st.push([s + 1, hi, d + 1]); st.push([lo, s - 1, d + 1]); } }; run();
  return { a, cmp, maxD, segs, ok: a.every((v, i) => !i || a[i - 1] <= v) };
}
let RES = null, DATA = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', n = state.n, D = Math.max(RES.maxD, 1), rowH = Math.min(26, (H - 50) / Math.max(D, Math.ceil(Math.log2(n)) + 1)), X = (i) => 10 + (i / n) * (W - 20), top = 54;
  const mx = Math.max(...DATA); for (let i = 0; i < n; i++) { const h = (DATA[i] / mx) * 26; ctx.fillStyle = '#9aa5b1'; ctx.fillRect(X(i) + 0.5, top - 6 - h, Math.max(1, X(1) - X(0) - 1), h); }
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('はじめのデータ', 10, 10);
  if (hide) { ctx.fillStyle = '#9aa5b1'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('分け方の木は？ 予想してから開こう', W / 2, H / 2); return; }
  RES.segs.forEach((s) => { const y = top + s.d * rowH; if (y > H - 4) return; ctx.fillStyle = 'rgba(31,122,209,0.18)'; ctx.fillRect(X(s.lo), y, X(s.hi + 1) - X(s.lo) - 1, rowH - 3); ctx.fillStyle = COLORS.warm; ctx.fillRect(X(s.p), y, Math.max(2, X(s.p + 1) - X(s.p) - 1), rowH - 3); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; for (let d = 0; d < D && top + d * rowH < H - 4; d += Math.max(1, Math.ceil(D / 12))) ctx.fillText(`${d + 1} 段`, W - 4, top + d * rowH + rowH * 0.7);
  const ideal = Math.ceil(Math.log2(n + 1)); ctx.strokeStyle = '#23885b'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(0, top + ideal * rowH); ctx.lineTo(W, top + ideal * rowH); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#23885b'; ctx.textAlign = 'left'; ctx.fillText(`半分ずつなら ${ideal} 段`, 10, top + ideal * rowH + 12);
}
const redraw = redrawer(draw);
function render() {
  DATA = makeData(); RES = sort(DATA); const hide = lesson.answer !== 'show', n = state.n, nl = n * Math.log2(n), worst = (n * (n - 1)) / 2;
  $('nR').value = n; $('nV').textContent = n;
  $('sC').textContent = hide ? '？' : `${RES.cmp.toLocaleString()} 回`; $('sD').textContent = hide ? '？' : `${RES.maxD} 段`; $('sC').className = `v ${hide ? '' : RES.cmp > worst * 0.6 ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '比べる回数を予想してから開こう。' : `n log₂ n ＝ ${n} × ${Math.log2(n).toFixed(2)} ≒ ${Math.round(nl).toLocaleString()}（速いときの目安）<br>n(n−1)÷2 ＝ ${worst.toLocaleString()}（一番おそいとき）<br>今回は ${RES.cmp.toLocaleString()} 回 → 目安の ${(RES.cmp / nl).toFixed(2)} 倍${RES.ok ? '' : '<br>並べかえ失敗'}`;
  redraw();
}
const setPv = seg('pvSeg', (v) => { state.pv = v; render(); });
const setData = seg('dataSeg', (v) => { state.data = v; render(); });
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('quicksort-pivot', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pv) { state.pv = v.pv; setPv(v.pv); } if (v.data) { state.data = v.data; setData(v.data); } if (num(v.n)) state.n = Math.max(8, Math.min(200, Math.round(num(v.n)))); }
  render();
});

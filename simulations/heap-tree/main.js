'use strict';

/*
 * ヒープとヒープソート（最大ヒープ）。配列 1 つで、入れる（上へ移動）・取り出す（下へ移動）・ボトムアップのヒープ作成・ヒープソートを本当に行い、比べる・入れかえるたびの配列を全部記録して、木と配列で同時に見せる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { a: [9, 7, 8, 2, 5, 6, 3], n: 7, hist: [], k: 0, seed: 2 };
const lesson = { answer: 'show' };
const cv = $('cv');
function rec(H, a, n, hi, msg, c, w) { H.push({ a: [...a], n, hi, msg, c, w }); }
function siftUp(H, a, n, i, cnt) { while (i > 0) { const p = (i - 1) >> 1; cnt.c++; rec(H, a, n, [i, p], `${a[i]} と親の ${a[p]} を比べる`, cnt.c, cnt.w); if (a[i] <= a[p]) { rec(H, a, n, [i], `親のほうが大きいので止まる`, cnt.c, cnt.w); return; } [a[i], a[p]] = [a[p], a[i]]; cnt.w++; rec(H, a, n, [p], `入れかえて上へ`, cnt.c, cnt.w); i = p; } rec(H, a, n, [0], '根に着いた', cnt.c, cnt.w); }
function siftDown(H, a, n, i, cnt) { while (true) { const l = 2 * i + 1, r = l + 1; if (l >= n) { rec(H, a, n, [i], '子がないので止まる', cnt.c, cnt.w); return; } let m = l; if (r < n) { cnt.c++; rec(H, a, n, [l, r], `子の ${a[l]} と ${a[r]} を比べる`, cnt.c, cnt.w); if (a[r] > a[l]) m = r; } cnt.c++; rec(H, a, n, [i, m], `${a[i]} と大きいほうの子 ${a[m]} を比べる`, cnt.c, cnt.w); if (a[i] >= a[m]) { rec(H, a, n, [i], '親のほうが大きいので止まる', cnt.c, cnt.w); return; } [a[i], a[m]] = [a[m], a[i]]; cnt.w++; rec(H, a, n, [m], '入れかえて下へ', cnt.c, cnt.w); i = m; } }
function run(kind, x) {
  const H = [], a = [...state.a], cnt = { c: 0, w: 0 }; let n = state.n;
  rec(H, a, n, [], kind === 'push' ? `${x} を最後に置く前` : kind === 'pop' ? '根の数を取り出す' : kind === 'make' ? 'ばらばらの配列' : 'ヒープソートを始める', 0, 0);
  if (kind === 'push') { a.splice(n, 0, x); n++; rec(H, a, n, [n - 1], `${x} を配列の最後（${n - 1} 番）に置いた`, 0, 0); siftUp(H, a, n, n - 1, cnt); }
  if (kind === 'pop') { if (!n) return; const top = a[0]; a[0] = a[n - 1]; a.splice(n - 1, 1); n--; rec(H, a, n, [0], `${top} を取り出し、最後の数を根に移した`, 0, 0); if (n) siftDown(H, a, n, 0, cnt); }
  if (kind === 'make' || kind === 'sort') { if (kind === 'make') n = a.length; for (let i = (n >> 1) - 1; i >= 0; i--) { rec(H, a, n, [i], `${i} 番から下を整える`, cnt.c, cnt.w); siftDown(H, a, n, i, cnt); } rec(H, a, n, [], 'ヒープができた', cnt.c, cnt.w); }
  if (kind === 'sort') { while (n > 1) { [a[0], a[n - 1]] = [a[n - 1], a[0]]; cnt.w++; n--; rec(H, a, n, [n], `一番大きい ${a[n]} を後ろ（${n} 番）へ。ここから後ろは並べ終わり`, cnt.c, cnt.w); siftDown(H, a, n, 0, cnt); } rec(H, a, 0, [], '並べかえ終わり', cnt.c, cnt.w); }
  state.hist = H; state.k = 0; state.a = a; state.n = n;
}
function draw() {
  const { ctx, W, H } = canvas(cv), s = state.hist[state.k] || { a: state.a, n: state.n, hi: [] }, a = s.a, N = a.length, hide = lesson.answer !== 'show', levels = Math.max(1, Math.ceil(Math.log2(N + 1))), th = H * 0.66, R = Math.max(9, Math.min(17, W / Math.max(4, 2 ** (levels - 1)) / 2.6));
  const pos = (i) => { const d = Math.floor(Math.log2(i + 1)), k = i - (2 ** d - 1), cnt = 2 ** d; return [(W * (k + 0.5)) / cnt, 22 + (d * (th - 44)) / Math.max(1, levels - 1)]; };
  for (let i = 1; i < N; i++) { const [x1, y1] = pos(i), [x2, y2] = pos((i - 1) >> 1); ctx.strokeStyle = i < s.n ? '#9aa5b1' : '#eef0f2'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  for (let i = 0; i < N; i++) { const [x, y] = pos(i), hi = s.hi.includes(i), done = i >= s.n; ctx.fillStyle = hi && !hide ? COLORS.warm : done ? '#e6e9ed' : '#fff'; ctx.strokeStyle = done ? '#c4ccd4' : '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = hi && !hide ? '#fff' : done ? '#9aa5b1' : '#1f2933'; ctx.font = `700 ${R * 0.85}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(a[i], x, y + R * 0.3); }
  const bw = Math.min(46, (W - 20) / Math.max(1, N)), ox = (W - bw * N) / 2, by = th + 14;
  for (let i = 0; i < N; i++) { const hi = s.hi.includes(i), done = i >= s.n; ctx.fillStyle = hi && !hide ? COLORS.warm : done ? '#e6e9ed' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.fillRect(ox + i * bw, by, bw - 2, 30); ctx.strokeRect(ox + i * bw, by, bw - 2, 30); ctx.fillStyle = hi && !hide ? '#fff' : '#1f2933'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(a[i], ox + i * bw + bw / 2 - 1, by + 20); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.fillText(i, ox + i * bw + bw / 2 - 1, by + 44); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', s = state.hist[state.k], last = state.hist[state.hist.length - 1];
  $('kR').max = Math.max(1, state.hist.length - 1); $('kR').value = state.k; $('kV').textContent = `${state.k} ／ ${Math.max(0, state.hist.length - 1)}`;
  $('msg').textContent = s ? s.msg : '操作を選ぼう。';
  $('sC').textContent = hide ? '？' : `${last ? last.c : 0} 回`; $('sW').textContent = hide ? '？' : `${last ? last.w : 0} 回`; $('sN').textContent = `${(s || state).n} 個`;
  const n = state.a.length; $('calc').innerHTML = hide ? '何回比べる？ 予想してから開こう。' : `今の配列：${(s || state).a.join(' ')}。<br>${n} 個の木の高さ ＝ ${Math.ceil(Math.log2(n + 1))} 段 → 入れる・取り出すは多くても約 ${2 * Math.floor(Math.log2(Math.max(1, n)))} 回比べる<br>ヒープソートの目安 n log₂ n ＝ ${Math.round(n * Math.log2(Math.max(2, n)))}`;
  redraw();
}
function op(kind, x) { run(kind, x); render(); }
$('pushBtn').addEventListener('click', () => { const x = num($('kIn').value); if (x === null) return; if (state.n !== state.a.length) { state.a = state.a.slice(0, state.n); } op('push', Math.round(x)); });
$('popBtn').addEventListener('click', () => { if (state.n !== state.a.length) state.a = state.a.slice(0, state.n); op('pop'); });
$('mkBtn').addEventListener('click', () => { const R = rng(state.seed++ * 13); state.a = Array.from({ length: 10 }, () => 1 + R.int(99)); state.n = state.a.length; op('make'); });
$('sortBtn').addEventListener('click', () => { if (state.n !== state.a.length) { const R = rng(state.seed++ * 13); state.a = Array.from({ length: 10 }, () => 1 + R.int(99)); } state.n = state.a.length; op('sort'); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); render(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(state.hist.length - 1, state.k + 1); render(); });
$('endBtn').addEventListener('click', () => { state.k = state.hist.length - 1; render(); });
$('kIn').value = 10; new ResizeObserver(redraw).observe(cv);
state.hist = [{ a: [...state.a], n: state.n, hi: [], msg: '最大ヒープ：どの親も子より大きい。', c: 0, w: 0 }]; render();
window.Steps.init('heap-tree', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.arr) { state.a = String(v.arr).split(/[\s,、]+/).map(Number).filter(Number.isFinite); state.n = state.a.length; state.hist = [{ a: [...state.a], n: state.n, hi: [], msg: '配列をセットした。', c: 0, w: 0 }]; state.k = 0; } if (v.op === 'push' && num(v.x) !== null) run('push', num(v.x)); if (v.op === 'pop') run('pop'); if (v.op === 'make') run('make'); if (v.op === 'sort') run('sort'); if (v.at === 'end') state.k = state.hist.length - 1; }
  render();
});

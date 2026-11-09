'use strict';

/*
 * シャッフルのかたより。フィッシャー・イェーツ法・どこかと入れかえる方法・でたらめな比較関数で並べかえる方法を、決まった種の乱数で何万回も本当に実行し、並び方ごとの回数（3・4 枚）か、カードと位置の表（8 枚）を数えてカイ二乗を出す。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const CODE = { fy: 'for (i = n−1; i > 0; i−−) {\n  j = 0 〜 i のどれか\n  a[i] と a[j] を入れかえる\n}', naive: 'for (i = 0; i < n; i++) {\n  j = 0 〜 n−1 のどれか   ← ここがちがう\n  a[i] と a[j] を入れかえる\n}', sort: 'a.sort(() => Math.random() − 0.5)\n// 比べるたびに、でたらめに大小を答える' };
const state = { alg: 'fy', n: 3, k: 60000, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
function run() {
  const R = rng(12345), n = state.n, perm = new Map(), pos = Array.from({ length: n }, () => Array(n).fill(0));
  for (let t = 0; t < state.k; t++) {
    let a = Array.from({ length: n }, (_, i) => i);
    if (state.alg === 'fy') for (let i = n - 1; i > 0; i--) { const j = R.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    else if (state.alg === 'naive') for (let i = 0; i < n; i++) { const j = R.int(n); [a[i], a[j]] = [a[j], a[i]]; }
    else a = a.sort(() => R() - 0.5);
    if (n <= 4) { const key = a.join(''); perm.set(key, (perm.get(key) || 0) + 1); }
    a.forEach((c, p) => { pos[c][p]++; });
  }
  let chi = 0, cells;
  if (n <= 4) { const E = state.k / fact(n); const all = []; const gen = (pre, rest) => { if (!rest.length) { all.push(pre.join('')); return; } rest.forEach((x, i) => gen([...pre, x], rest.filter((_, k) => k !== i))); }; gen([], Array.from({ length: n }, (_, i) => i)); cells = all.map((k) => [k, perm.get(k) || 0]); cells.forEach(([, c]) => { chi += (c - E) ** 2 / E; }); }
  else { const E = state.k / n; pos.forEach((r) => r.forEach((c) => { chi += (c - E) ** 2 / E; })); }
  return { perm: cells, pos, chi };
}
const L = 'ABCDEFGH';
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show';
  if (R.perm) {
    const E = state.k / fact(state.n), mx = Math.max(...R.perm.map((c) => c[1]), E) * 1.1, bw = (W - 50) / R.perm.length, Y = (v) => H - 30 - (v / mx) * (H - 44);
    R.perm.forEach(([k, c], i) => { ctx.fillStyle = COLORS.main; if (!hide) ctx.fillRect(40 + i * bw + 2, Y(c), bw - 4, H - 30 - Y(c)); ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(11, bw * 0.5)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.save(); ctx.translate(40 + (i + 0.5) * bw, H - 6); if (bw < 30) ctx.rotate(-Math.PI / 2.5); ctx.fillText([...k].map((x) => L[x]).join(''), 0, 0); ctx.restore(); });
    ctx.strokeStyle = '#c0392b'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(38, Y(E)); ctx.lineTo(W - 6, Y(E)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#c0392b'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`かたよりがなければ ${Math.round(E)} 回`, 42, Y(E) - 4);
  } else {
    const n = state.n, cs = Math.min((W - 60) / n, (H - 30) / n), E = state.k / n;
    R.pos.forEach((r, c) => r.forEach((v, p) => { const d = (v - E) / E; ctx.fillStyle = hide ? '#eef0f2' : d > 0 ? `rgba(226,112,58,${Math.min(1, d * 6)})` : `rgba(31,122,209,${Math.min(1, -d * 6)})`; ctx.fillRect(50 + p * cs, 16 + c * cs, cs - 1, cs - 1); }));
    ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < n; i++) { ctx.fillText(`${i + 1}`, 50 + (i + 0.5) * cs, 12); ctx.fillText(L[i], 40, 16 + (i + 0.5) * cs + 3); } ctx.textAlign = 'left'; ctx.fillText('たて：カード　横：最後の位置　オレンジ＝多い・青＝少ない', 50, 16 + n * cs + 12);
  }
}
const redraw = redrawer(draw);
function render() {
  state.res = run(); const hide = lesson.answer !== 'show', R = state.res;
  $('kR').value = state.k; $('kV').textContent = state.k.toLocaleString(); $('code').textContent = CODE[state.alg];
  const vals = R.perm ? R.perm.map((c) => c[1]) : R.pos.flat(), mx = Math.max(...vals), mn = Math.min(...vals);
  $('sR').textContent = hide ? '？' : (mx / Math.max(1, mn)).toFixed(2); $('sC').textContent = hide ? '？' : R.chi.toFixed(1);
  const df = R.perm ? fact(state.n) - 1 : (state.n - 1) ** 2;
  $('sC').className = `v ${hide ? '' : R.chi > df * 2 + 10 ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `カイ二乗 ＝ Σ（回数 − 期待される回数）² ÷ 期待される回数 ＝ ${R.chi.toFixed(1)}<br>かたよりがなければ、だいたい ${df} 前後になる（${df * 2 + 10} をこえたら、かたよりがあると考えてよい）${state.alg === 'naive' && state.n === 3 ? '<br>入れかえ方 27 通り → 並び方 6 通り：4・5・5・5・4・4 通りずつに分かれる' : ''}`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
const setN = seg('nSeg', (v) => { state.n = Number(v); render(); });
$('runBtn').addEventListener('click', render);
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('shuffle-bias', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.n) { state.n = Number(v.n); setN(v.n); } if (num(v.k)) state.k = num(v.k); }
  render();
});

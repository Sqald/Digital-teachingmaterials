'use strict';

/*
 * 過学習と交差検証（情報Ⅱ (3)）。真の曲線 sin にノイズを足したデータに、最小二乗法で多項式を当てはめる。
 * 誤差はルート平均 2 乗誤差。テストデータは別に作る。
 */
const { $, canvas, chart, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const truth = (x) => Math.sin(2.2 * x) * 0.9 + 0.2 * x;
const state = { d: 3, n: 15, s: 0.3, seed: 4, train: [], test: [], showTest: true, showTrue: false, curve: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen() { const R = rng(state.seed); state.train = Array.from({ length: state.n }, () => { const x = -1 + 2 * R(); return [x, truth(x) + R.normal() * state.s]; }); state.test = Array.from({ length: 80 }, () => { const x = -1 + 2 * R(); return [x, truth(x) + R.normal() * state.s]; }); }
// ルジャンドル多項式を基底にして計算の誤差を小さくする
const basis = (x, d) => { const p = [1, x]; for (let k = 2; k <= d; k++) p[k] = (((2 * k - 1) * x * p[k - 1]) - ((k - 1) * p[k - 2])) / k; return p.slice(0, d + 1); };
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) continue; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } } return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i])); }
function fit(pts, d) { const D = d + 1, A = Array.from({ length: D }, () => new Array(D).fill(0)), b = new Array(D).fill(0); pts.forEach(([x, y]) => { const f = basis(x, d); for (let i = 0; i < D; i++) { b[i] += f[i] * y; for (let j = 0; j < D; j++) A[i][j] += f[i] * f[j]; } }); for (let i = 0; i < D; i++) A[i][i] += 1e-9; return solve(A, b); }
const pred = (c, x) => basis(x, c.length - 1).reduce((s, f, i) => s + f * c[i], 0);
const rmse = (c, pts) => (pts.length ? Math.sqrt(pts.reduce((s, [x, y]) => s + (y - pred(c, x)) ** 2, 0) / pts.length) : 0);
function cvErr(d) { const k = 5, pts = state.train; if (pts.length < 6) return null; let s = 0, n = 0; for (let f = 0; f < k; f++) { const tr = pts.filter((_, i) => i % k !== f), va = pts.filter((_, i) => i % k === f); if (tr.length <= 0 || !va.length) continue; const c = fit(tr, d); va.forEach(([x, y]) => { s += Math.min(25, (y - pred(c, x)) ** 2); n++; }); } return n ? Math.sqrt(s / n) : null; }
function draw() {
  const { ctx, W, H } = canvas(cv), c = fit(state.train, state.d), cur = [], hidden = lesson.answer !== 'show';
  for (let i = 0; i <= 240; i++) { const x = -1 + i / 120; cur.push([x, Math.max(-5, Math.min(5, pred(c, x)))]); }
  const tr = []; for (let i = 0; i <= 120; i++) { const x = -1 + i / 60; tr.push([x, truth(x)]); }
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [-1, 1], xTicks: 0.5, y: [-2.5, 2.5], yTicks: 1, xLabel: 'x', yLabel: 'y', padL: 30, series: [...(state.showTrue ? [{ data: tr, color: COLORS.second, dash: [5, 4], width: 2 }] : []), ...(state.showTest && !hidden ? [{ data: state.test, color: '#f0b090', noLine: true, dots: 2.5 }] : []), { data: state.train, color: COLORS.main, noLine: true, dots: 4.5 }, { data: cur, color: COLORS.red, width: 2.5 }] });
  const e = canvas($('ec')), trE = [], teE = [], cvE = [];
  for (let d = 0; d <= 15; d++) { const k = fit(state.train, d); trE.push([d, Math.min(2, rmse(k, state.train))]); teE.push([d, Math.min(2, rmse(k, state.test))]); const v = cvErr(d); if (v !== null) cvE.push([d, Math.min(2, v)]); }
  const q = chart(e.ctx, { x: 0, y: 0, w: e.W, h: e.H }, { x: [0, 15], xTicks: 1, y: [0, 1.6], yTicks: 0.4, xLabel: '次数', yLabel: '誤差', padL: 30, series: [{ data: trE, color: COLORS.main, dots: 2.5 }, ...(hidden ? [] : [{ data: teE, color: COLORS.red, dots: 2.5 }, { data: cvE, color: COLORS.third, dash: [3, 3], width: 1.5 }])] });
  e.ctx.strokeStyle = COLORS.warm; e.ctx.setLineDash([4, 3]); e.ctx.beginPath(); e.ctx.moveTo(q.X(state.d), q.y0); e.ctx.lineTo(q.X(state.d), q.y1); e.ctx.stroke(); e.ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  $('dR').value = state.d; $('dV').textContent = `${state.d} 次`; $('nR').value = state.n; $('nV').textContent = `${state.train.length} 個`; $('sR').value = state.s; $('sV').textContent = state.s.toFixed(2);
  $('testChk').checked = state.showTest; $('trueChk').checked = state.showTrue;
  const c = fit(state.train, state.d), hidden = lesson.answer !== 'show';
  $('tr').textContent = rmse(c, state.train).toFixed(3); hideable($('te'), Math.min(99, rmse(c, state.test)).toFixed(3), hidden);
  const v = cvErr(state.d); hideable($('cvErr'), v === null ? '—' : v.toFixed(3), hidden);
  let best = 0, bv = Infinity; for (let d = 0; d <= 15; d++) { const e = cvErr(d); if (e !== null && e < bv) { bv = e; best = d; } }
  hideable($('best'), `${best} 次`, hidden);
  redraw();
}
range('dR', (v) => { state.d = Math.round(v); update(); });
range('nR', (v) => { state.n = Math.round(v); gen(); update(); });
range('sR', (v) => { state.s = v; gen(); update(); });
$('newBtn').addEventListener('click', () => { state.seed++; gen(); update(); });
$('clearBtn').addEventListener('click', () => { state.train = []; update(); });
$('testChk').addEventListener('change', (e) => { state.showTest = e.target.checked; update(); });
$('trueChk').addEventListener('change', (e) => { state.showTrue = e.target.checked; update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), L = 30, R = 14, T = 24, B = 38, x = -1 + (2 * (e.clientX - r.left - L)) / (r.width - L - R), y = 2.5 - (5 * (e.clientY - r.top - T)) / (r.height - T - B); if (x >= -1 && x <= 1 && y >= -2.5 && y <= 2.5) { state.train.push([x, y]); update(); } });
new ResizeObserver(redraw).observe(cv);
gen(); update();
window.Steps.init('overfitting', (v, { entered }) => {
  if (entered) { for (const k of ['d', 'n', 's', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]); gen(); state.showTrue = !!v.showTrue; }
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * バグの累積と信頼度成長曲線。決まった数のバグを、S 字の発見の起こりやすさで 1 日ずつ本当に「見つけ」て累計を記録する（乱数）。今日までの記録に、ロジスティック・ゴンペルツ・指数形の曲線を最小二乗法で当てはめ（上限 K を探し、残りのパラメータは変形して直線の当てはめ）、全部のバグの数と残りを予想する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DAYS = 60;
const state = { n: 100, d: 25, shape: 'logi', seed: 1, showTrue: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function project() { const R = rng(state.seed * 97 + state.n), cum = []; let found = 0; for (let t = 1; t <= DAYS; t++) { const p = 0.02 + 0.16 / (1 + Math.exp(-(t - 14) / 4)); let k = 0; for (let i = found; i < state.n; i++) if (R() < p * 0.9) k++; found += k; cum.push(found); } return cum; }
const MODELS = { logi: (K, a, b) => (t) => K / (1 + a * Math.exp(-b * t)), gomp: (K, a, b) => (t) => K * Math.exp(-a * Math.exp(-b * t)), exp: (K, a, b) => (t) => K * (1 - Math.exp(-b * t)) };
function fitAt(K, ts, ys, shape) {
  const pts = ts.map((t, i) => [t, ys[i]]).filter(([, y]) => y > 0 && y < K);
  if (pts.length < 3) return null;
  const tr = shape === 'logi' ? (y) => Math.log(K / y - 1) : shape === 'gomp' ? (y) => Math.log(-Math.log(y / K)) : (y) => Math.log(1 - y / K);
  const X = pts.map((p) => p[0]), Y = pts.map((p) => tr(p[1])), n = X.length, mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n, sxy = X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0), sxx = X.reduce((a, x) => a + (x - mx) ** 2, 0), slope = sxy / sxx, icp = my - slope * mx;
  const a = Math.exp(icp), b = -slope; if (!(b > 0)) return null; const f = MODELS[shape](K, a, b), sse = ts.reduce((s, t, i) => s + (f(t) - ys[i]) ** 2, 0); return { K, a, b, f, sse };
}
function fit(cum) { const ts = cum.slice(0, state.d).map((_, i) => i + 1), ys = cum.slice(0, state.d), last = ys[ys.length - 1]; let best = null; for (let K = last + 0.5; K <= Math.max(last * 6, last + 300); K *= 1.01) { const r = fitAt(K, ts, ys, state.shape); if (r && (!best || r.sse < best.sse)) best = r; } return best; }
let P = null, F = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 40, R = W - 10, T = 12, B = H - 22, mx = Math.max(state.n, F ? F.K : 0) * 1.1, X = (t) => L + (t / DAYS) * (R - L), Y = (v) => B - (v / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.round(mx), L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; [0, 20, 40, 60].forEach((t) => ctx.fillText(`${t} 日`, X(t), H - 6));
  ctx.fillStyle = 'rgba(31,122,209,0.08)'; ctx.fillRect(L, T, X(state.d) - L, B - T);
  P.slice(0, state.d).forEach((v, i) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(i + 1), Y(v), 3, 0, 7); ctx.fill(); });
  if (state.showTrue) P.slice(state.d).forEach((v, i) => { ctx.fillStyle = 'rgba(226,112,58,0.25)'; ctx.beginPath(); ctx.arc(X(state.d + i + 1), Y(v), 3, 0, 7); ctx.fill(); });
  if (F && !hide) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let t = 0; t <= DAYS; t += 0.5) { const y = Y(F.f(t)); if (t) ctx.lineTo(X(t), y); else ctx.moveTo(X(t), y); } ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = '#c0392b'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(L, Y(F.K)); ctx.lineTo(R, Y(F.K)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#c0392b'; ctx.textAlign = 'left'; ctx.fillText(`予想される全部 ${F.K.toFixed(0)}`, L + 4, Y(F.K) - 4); }
  if (state.showTrue) { ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(L, Y(state.n)); ctx.lineTo(R, Y(state.n)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.fillText(`本当は ${state.n}`, R, Y(state.n) - 4); }
}
const redraw = redrawer(draw);
function render() {
  P = project(); F = fit(P); const hide = lesson.answer !== 'show', found = P[state.d - 1];
  $('dR').value = state.d; $('dV').textContent = `${state.d} 日`; $('nR').value = state.n; $('nV').textContent = state.showTrue ? `${state.n} 個` : '（ひみつ）'; $('trueC').checked = state.showTrue;
  $('sF').textContent = `${found} 個`; $('sT').textContent = hide || !F ? '？' : `${F.K.toFixed(0)} 個`; $('sR').textContent = hide || !F ? '？' : `${Math.max(0, F.K - found).toFixed(0)} 個`;
  const last5 = state.d > 5 ? found - P[state.d - 6] : found;
  $('calc').innerHTML = hide ? '残りのバグの数を予想してから開こう。' : !F ? 'まだ記録が少なくて、曲線を当てはめられない。' : `曲線：${{ logi: `K ÷ (1 ＋ a·e^(−bt))`, gomp: `K · e^(−a·e^(−bt))`, exp: `K · (1 − e^(−bt))` }[state.shape]}、K ＝ ${F.K.toFixed(1)}、a ＝ ${F.a.toFixed(2)}、b ＝ ${F.b.toFixed(3)}<br>残りの予想 ＝ ${F.K.toFixed(1)} − ${found} ＝ ${Math.max(0, F.K - found).toFixed(1)} 個　最近 5 日で ${last5} 個見つかった<br>${F.K - found < F.K * 0.05 ? '曲線が平らに近い → テストを終える目安になる' : 'まだ見つかりそう → テストを続ける'}${state.showTrue ? `<br>本当の残り：${state.n - found} 個` : ''}`;
  redraw();
}
$('dR').addEventListener('input', (e) => { state.d = Math.round(Number(e.target.value)); render(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); render(); });
$('shSel').addEventListener('change', (e) => { state.shape = e.target.value; render(); });
$('trueC').addEventListener('change', (e) => { state.showTrue = e.target.checked; render(); });
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('reliability-growth', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.d)) state.d = num(v.d); if (num(v.n)) state.n = num(v.n); if (v.shape) { state.shape = v.shape; $('shSel').value = v.shape; } if (v.truth) state.showTrue = v.truth === 'on'; }
  render();
});

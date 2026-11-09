'use strict';

/*
 * 待ち行列の理論（M/M/1）。到着率 λ・サービス率 μ から、ρ・Wq ＝ ρ/(1−ρ)×(1/μ)・W・Lq・L を計算する。指数分布の到着間隔と処理時間で 2 万人をリンドリーの式（次の人の待ち ＝ max(0, 前の人の待ち ＋ 前の人の処理 − 到着間隔)）で本当にシミュレーションし、平均の待ち時間をくらべる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { lam: 45, mu: 60, exp: null, sweep: [], seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function simulate(lam, mu, n, seed) { const R = rng(seed), ex = (r) => -Math.log(1 - R()) / r; let w = 0, sum = 0, s = ex(mu); for (let i = 1; i < n; i++) { const a = ex(lam); w = Math.max(0, w + s - a); s = ex(mu); if (i > n / 10) sum += w; } return sum / (n - 1 - Math.floor(n / 10)); }
const theory = (rho) => rho / (1 - rho);
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 44, R = W - 10, T = 12, B = H - 24, mxY = 20, X = (r) => L + r * (R - L), Y = (v) => B - (v / mxY) * (B - T), rho = state.lam / state.mu;
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [0, 5, 10, 15, 20].forEach((v) => ctx.fillText(`${v} 倍`, L - 3, Y(v) + 3)); ctx.textAlign = 'center'; [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((r) => ctx.fillText(r, X(r), H - 8)); ctx.fillText('利用率 ρ', X(0.5), H);
  ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip(); ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 300; i++) { const r = (i / 300) * 0.985; if (i) ctx.lineTo(X(r), Y(theory(r))); else ctx.moveTo(X(r), Y(0)); } ctx.stroke(); ctx.lineWidth = 1; ctx.restore();
  ctx.fillStyle = COLORS.main; ctx.textAlign = 'left'; ctx.fillText('公式 ρ ÷ (1 − ρ)', X(0.3), Y(theory(0.3)) - 10);
  if (!hide) state.sweep.forEach(([r, v]) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(r), Y(v), 4, 0, 7); ctx.fill(); });
  if (rho < 1) { ctx.strokeStyle = '#1f2933'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(rho), T); ctx.lineTo(X(rho), B); ctx.stroke(); ctx.setLineDash([]); if (!hide && state.exp !== null) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(rho), Y(state.exp * state.mu), 6, 0, 7); ctx.fill(); } }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', rho = state.lam / state.mu, ts = 60 / state.mu, Wq = rho < 1 ? (rho / (1 - rho)) * ts : Infinity;
  $('lamR').max = Math.max(2, state.mu * 1.2); $('lamR').value = state.lam; $('lamV').textContent = `${state.lam} 人`; $('muR').value = state.mu; $('muV').textContent = `${state.mu} 人`;
  $('sR').textContent = rho.toFixed(3); $('sR').className = `v ${rho >= 1 ? 'bad' : rho > 0.8 ? 'bad' : 'good'}`;
  $('sW').textContent = hide ? '？' : rho >= 1 ? 'かぎりなくのびる' : `${Wq.toFixed(2)} 分`; $('sE').textContent = hide ? '？' : state.exp === null ? '—' : `${(state.exp * 60).toFixed(2)} 分`;
  $('calc').innerHTML = hide ? '公式で計算してから開こう。' : rho >= 1 ? `ρ ＝ ${state.lam} ÷ ${state.mu} ＝ ${rho.toFixed(3)} ≧ 1 → 処理が追いつかず、行列はどこまでものびる` : `ρ ＝ λ ÷ μ ＝ ${state.lam} ÷ ${state.mu} ＝ ${rho.toFixed(3)}<br>平均の処理時間 ＝ 60 ÷ ${state.mu} ＝ ${ts.toFixed(2)} 分<br>Wq ＝ ρ ÷ (1 − ρ) × 処理時間 ＝ ${rho.toFixed(3)} ÷ ${(1 - rho).toFixed(3)} × ${ts.toFixed(2)} ＝ ${Wq.toFixed(2)} 分（処理時間の ${theory(rho).toFixed(2)} 倍）<br>窓口での時間 W ＝ ${(Wq + ts).toFixed(2)} 分、行列の長さ Lq ＝ ρ²÷(1−ρ) ＝ ${(rho * rho / (1 - rho)).toFixed(2)} 人${state.exp !== null ? `<br>実験（2 万人）：${(state.exp * 60).toFixed(2)} 分` : ''}`;
  redraw();
}
$('runBtn').addEventListener('click', () => { if (state.lam >= state.mu) { state.exp = null; render(); return; } state.exp = simulate(state.lam, state.mu, 20000, state.seed++); render(); });
$('sweepBtn').addEventListener('click', () => { state.sweep = [0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95].map((r, i) => [r, simulate(r, 1, 30000, 50 + i)]); render(); });
$('lamR').addEventListener('input', (e) => { state.lam = Number(e.target.value); state.exp = null; render(); });
$('muR').addEventListener('input', (e) => { state.mu = Number(e.target.value); state.exp = null; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('mm1-theory', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.lam)) state.lam = num(v.lam); if (num(v.mu)) state.mu = num(v.mu); state.exp = null; if (v.run) state.exp = state.lam < state.mu ? simulate(state.lam, state.mu, 20000, 99) : null; }
  render();
});

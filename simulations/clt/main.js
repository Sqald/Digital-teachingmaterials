'use strict';

/*
 * 標本平均の分布（数B (2) 統計的な推測）
 * 母集団：一様 U(0, 10)、かたよった分布（指数分布を 0〜10 に切ったもの）、山が 2 つ（2 つの正規分布の混合）、さいころ（1〜6）。
 * 母平均 μ・母標準偏差 σ は数値積分（さいころは定義どおり）で求める。標本平均 X̄ のヒストグラムに N(μ, σ²/n) を重ねる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const POP = {
  uni: { pdf: (x) => (x >= 0 && x <= 10 ? 0.1 : 0), sample: () => Math.random() * 10, lo: 0, hi: 10 },
  skew: { pdf: (x) => (x >= 0 && x <= 10 ? Math.exp(-x / 2) / (2 * (1 - Math.exp(-5))) : 0), sample: () => { let x; do x = -2 * Math.log(1 - Math.random()); while (x > 10); return x; }, lo: 0, hi: 10 },
  bi: { pdf: (x) => 0.5 * (Math.exp(-((x - 2.5) ** 2) / 2) + Math.exp(-((x - 7.5) ** 2) / 2)) / Math.sqrt(2 * Math.PI), sample: () => { const u = 1 - Math.random(), v = Math.random(), z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); return (Math.random() < 0.5 ? 2.5 : 7.5) + z; }, lo: -1, hi: 11 },
  dice: { discrete: [1, 2, 3, 4, 5, 6], sample: () => 1 + Math.floor(Math.random() * 6), lo: 0, hi: 7 },
};
const state = { pop: 'skew', n: 5, means: [], curve: true };
const lesson = { answer: 'show', lock: false };
const p1 = new Plane($('g1'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 0.6, pad: { l: 40, r: 12, t: 8, b: 22 } });
const p2 = new Plane($('g2'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 1, pad: { l: 40, r: 12, t: 8, b: 22 } });
function moments() {
  const P = POP[state.pop];
  if (P.discrete) return { mu: 3.5, sd: Math.sqrt(35 / 12) };
  let m = 0, m2 = 0, s = 0; const N = 2000, h = (P.hi - P.lo) / N;
  for (let i = 0; i <= N; i++) { const x = P.lo + i * h, w = P.pdf(x) * h; s += w; m += x * w; m2 += x * x * w; }
  m /= s; m2 /= s; return { mu: m, sd: Math.sqrt(m2 - m * m) };
}
function draw() {
  const P = POP[state.pop], M = moments(), hidden = lesson.answer !== 'show';
  p1.setView({ xmin: P.lo, xmax: P.hi, ymin: 0, ymax: P.discrete ? 0.3 : Math.max(0.15, P.pdf(P.lo + 0.01), P.pdf(2.5)) * 1.25 }); p1.begin(); p1.grid(); p1.axes({ ox: P.lo, oy: 0 });
  if (P.discrete) P.discrete.forEach((x) => p1.rect(x - 0.3, 0, x + 0.3, 1 / 6, { fill: 'rgba(31,122,209,0.5)' }));
  else p1.func(P.pdf, { color: COLORS.main, width: 2.5 });
  p1.segment(M.mu, 0, M.mu, p1.view.ymax, { color: COLORS.red, width: 1.5, dash: [4, 4] });
  // ヒストグラム
  const se = M.sd / Math.sqrt(state.n), lo = P.lo, hi = P.hi, bins = 60, w = (hi - lo) / bins, cnt = new Array(bins).fill(0);
  for (const m of state.means) { const k = Math.floor((m - lo) / w); if (k >= 0 && k < bins) cnt[k]++; }
  const dens = cnt.map((c) => (state.means.length ? c / state.means.length / w : 0)), peak = Math.max(1 / (se * Math.sqrt(2 * Math.PI)), ...dens, 0.1);
  p2.setView({ xmin: lo, xmax: hi, ymin: 0, ymax: peak * 1.15 }); p2.begin(); p2.grid(); p2.axes({ ox: lo, oy: 0 });
  dens.forEach((d, k) => { if (d > 0) p2.rect(lo + k * w, 0, lo + (k + 1) * w, d, { fill: 'rgba(35,136,91,0.55)' }); });
  if (state.curve && !hidden) p2.func((x) => Math.exp(-((x - M.mu) ** 2) / (2 * se * se)) / (se * Math.sqrt(2 * Math.PI)), { color: COLORS.red, width: 2.5 });
}
const redraw = redrawer(draw);
function update() {
  const M = moments(), hidden = lesson.answer !== 'show', ms = state.means, k = ms.length;
  document.querySelectorAll('#popSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.pop); b.disabled = lesson.lock && b.dataset.p !== state.pop; });
  $('nR').value = state.n; $('nV').textContent = state.n; $('nR').disabled = lesson.lock; $('curveChk').checked = state.curve;
  const mean = k ? ms.reduce((a, b) => a + b, 0) / k : NaN, sd = k > 1 ? Math.sqrt(ms.reduce((a, b) => a + (b - mean) ** 2, 0) / k) : NaN;
  $('calc').innerHTML = `母平均 μ ＝ ${fmt(M.mu, 3)}、母標準偏差 σ ＝ ${fmt(M.sd, 3)}<br>理論：E(X̄) ＝ μ、σ(X̄) ＝ σ/√n ＝ <b></b><br>実際（${k} 回）：平均 ${k ? fmt(mean, 3) : '－'}、標準偏差 ${k > 1 ? fmt(sd, 3) : '－'}`;
  hideable($('calc').querySelector('b'), `${fmt(M.sd, 3)} ÷ √${state.n} ＝ ${fmt(M.sd / Math.sqrt(state.n), 3)}`, hidden);
  redraw();
}
function takeSamples(k) { const P = POP[state.pop]; for (let j = 0; j < k; j++) { let s = 0; for (let i = 0; i < state.n; i++) s += P.sample(); state.means.push(s / state.n); } }
document.querySelectorAll('#popSeg button').forEach((b) => b.addEventListener('click', () => { state.pop = b.dataset.p; state.means = []; update(); }));
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { takeSamples(Number(b.dataset.k)); update(); }));
$('clearBtn').addEventListener('click', () => { state.means = []; update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); state.means = []; update(); });
$('curveChk').addEventListener('change', (e) => { state.curve = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('clt', (v, { entered }) => {
  if (entered) { if (POP[v.pop]) state.pop = v.pop; const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(100, Math.round(n))); state.means = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

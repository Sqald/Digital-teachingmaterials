'use strict';

/*
 * 正規分布と標準化（数B (2) 統計的な推測）
 * 密度 φ(x) ＝ e^(−(x−μ)²/2σ²) ÷ (σ√(2π))。P(a ≦ X ≦ b) ＝ Φ((b−μ)/σ) − Φ((a−μ)/σ)（Φ は誤差関数の近似式で計算）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mu: 60, s: 10, a: 50, b: 75 };
const lesson = { answer: 'show', lock: false };
const p1 = new Plane($('g1'), { equal: false, xmin: 0, xmax: 120, ymin: 0, ymax: 0.05, pad: { l: 44, r: 12, t: 8, b: 22 } });
const p2 = new Plane($('g2'), { equal: false, xmin: -4, xmax: 4, ymin: 0, ymax: 0.45, pad: { l: 44, r: 12, t: 8, b: 22 } });
function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const pdf = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
function shade(pl, lo, hi, f, col) { const pts = [[lo, 0]]; for (let x = lo; x <= hi; x += (hi - lo) / 120 || 1) pts.push([x, f(x)]); pts.push([hi, f(hi)], [hi, 0]); pl.poly(pts, { close: true, fill: col }); }
function draw() {
  const { mu, s, a, b } = state, hidden = lesson.answer !== 'show', lo = Math.min(a, b), hi = Math.max(a, b);
  const R = { xmin: mu - 4.2 * s, xmax: mu + 4.2 * s };
  p1.setView({ ...R, ymin: 0, ymax: pdf(mu, mu, s) * 1.2 }); p1.begin(); p1.grid(); p1.axes({ oy: 0, ox: R.xmin });
  shade(p1, Math.max(lo, R.xmin), Math.min(hi, R.xmax), (x) => pdf(x, mu, s), 'rgba(226,112,58,0.4)');
  p1.func((x) => pdf(x, mu, s), { color: COLORS.main, width: 3 });
  p1.segment(mu, 0, mu, pdf(mu, mu, s), { color: COLORS.soft, width: 1, dash: [4, 4] });
  const za = (lo - mu) / s, zb = (hi - mu) / s;
  p2.begin(); p2.grid(); p2.axes({ oy: 0, ox: -4 });
  shade(p2, Math.max(za, -4), Math.min(zb, 4), (z) => pdf(z, 0, 1), 'rgba(226,112,58,0.4)');
  p2.func((z) => pdf(z, 0, 1), { color: COLORS.third, width: 3 });
  if (!hidden) { const P = Phi(zb) - Phi(za); p1.text(`${fmt(P * 100, 2)}％`, (Math.max(lo, R.xmin) + Math.min(hi, R.xmax)) / 2, pdf(mu, mu, s) * 0.35, { align: 'center', size: 15, bold: true, color: '#b4471a' }); }
}
const redraw = redrawer(draw);
function update() {
  const { mu, s, a, b } = state, hidden = lesson.answer !== 'show', lo = Math.min(a, b), hi = Math.max(a, b), za = (lo - mu) / s, zb = (hi - mu) / s;
  for (const [id, k] of [['muR', 'mu'], ['sR', 's'], ['aR', 'a'], ['bR', 'b']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 1); $(id).disabled = lesson.lock && (k === 'mu' || k === 's'); }
  $('aR').dataset.snap = [mu - s, mu - 2 * s, mu - 3 * s, mu].join(','); $('bR').dataset.snap = [mu + s, mu + 2 * s, mu + 3 * s, mu].join(',');
  $('calc').innerHTML = `標準化：z ＝ (${fmt(lo, 1)} − ${mu}) ÷ ${fmt(s, 1)} ＝ ${fmt(za, 3)}、(${fmt(hi, 1)} − ${mu}) ÷ ${fmt(s, 1)} ＝ ${fmt(zb, 3)}<br>P(${fmt(lo, 1)} ≦ X ≦ ${fmt(hi, 1)}) ＝ P(${fmt(za, 2)} ≦ Z ≦ ${fmt(zb, 2)})<br>＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(Phi(zb) - Phi(za), 4)}（${fmt((Phi(zb) - Phi(za)) * 100, 2)}％）`, hidden);
  redraw();
}
document.querySelectorAll('[data-k]').forEach((bt) => bt.addEventListener('click', () => { const k = Number(bt.dataset.k); state.a = state.mu - k * state.s; state.b = state.mu + k * state.s; update(); }));
for (const [id, k] of [['muR', 'mu'], ['sR', 's'], ['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('normal-distribution', (v, { entered }) => {
  if (entered) for (const k of ['mu', 's', 'a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

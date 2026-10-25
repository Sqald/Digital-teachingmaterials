'use strict';

/*
 * 隣接3項間の漸化式（数B (1) 数列）
 * aₙ₊₂ ＝ p aₙ₊₁ ＋ q aₙ。特性方程式 x² − px − q ＝ 0 の判別式 D ＝ p² ＋ 4q。
 * D ＞ 0：aₙ ＝ Aαⁿ⁻¹ ＋ Bβⁿ⁻¹、A ＝ (a₂ − βa₁)/(α − β)、B ＝ (αa₁ − a₂)/(α − β)。
 * D ＝ 0：aₙ ＝ (a₁ ＋ (n − 1)(a₂ − αa₁)/α) αⁿ⁻¹（α ≠ 0）。D ＜ 0：複素数の解 → 振動（式は極形式で表す）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p: 1, q: 2, a: 1, b: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 16, ymin: -10, ymax: 10, pad: { l: 50, r: 12, t: 10, b: 24 } });
const N = 15;
function terms() { const s = [state.a, state.b]; while (s.length < N) s.push(state.p * s[s.length - 1] + state.q * s[s.length - 2]); return s; }
function closed() {
  const { p, q, a, b } = state, D = p * p + 4 * q;
  if (D > 1e-12) { const al = (p + Math.sqrt(D)) / 2, be = (p - Math.sqrt(D)) / 2, A = (b - be * a) / (al - be), B = (al * a - b) / (al - be); return { kind: 'real', al, be, A, B, f: (n) => A * al ** (n - 1) + B * be ** (n - 1), text: `aₙ ＝ ${fmt(A, 3)}·(${fmt(al, 3)})ⁿ⁻¹ ＋ ${fmt(B, 3)}·(${fmt(be, 3)})ⁿ⁻¹` }; }
  if (Math.abs(D) <= 1e-12) { const al = p / 2; if (Math.abs(al) < 1e-12) return { kind: 'zero', text: 'α ＝ 0（3 項目から 0）', f: (n) => (n === 1 ? a : n === 2 ? b : 0) }; const B = (b - al * a) / al; return { kind: 'double', al, f: (n) => (a + (n - 1) * B) * al ** (n - 1), text: `aₙ ＝ (${fmt(a, 3)} ＋ ${fmt(B, 3)}(n − 1))·(${fmt(al, 3)})ⁿ⁻¹（重解）` }; }
  const re = p / 2, im = Math.sqrt(-D) / 2, r = Math.hypot(re, im), th = Math.atan2(im, re);
  // aₙ ＝ rⁿ⁻¹ (C cos((n−1)θ) ＋ E sin((n−1)θ))
  const C = a, E = (b - r * Math.cos(th) * a) / (r * Math.sin(th));
  return { kind: 'complex', f: (n) => r ** (n - 1) * (C * Math.cos((n - 1) * th) + E * Math.sin((n - 1) * th)), text: `α, β ＝ ${fmt(re, 3)} ± ${fmt(im, 3)}i（|α| ＝ ${fmt(r, 3)}）→ ふれながら${r > 1 ? '大きくなる' : r < 1 ? '0 に近づく' : '同じ大きさでふれる'}` };
}
function draw() {
  const s = terms(), c = closed(), hidden = lesson.answer !== 'show';
  const m = Math.max(2, ...s.map((v) => Math.min(1e6, Math.abs(v)))) * 1.15;
  plane.setView({ xmin: 0, xmax: N + 1, ymin: -m, ymax: m });
  plane.begin(); plane.grid(); plane.axes({ ox: 0 });
  s.forEach((v, i) => { plane.segment(i + 1, 0, i + 1, v, { color: 'rgba(31,122,209,0.5)', width: 2 }); plane.point(i + 1, v, { r: 5, color: COLORS.main }); });
  if (!hidden && c.kind !== 'zero') { const pts = []; for (let x = 1; x <= N; x += 0.05) { const v = c.kind === 'complex' || (c.kind === 'real' && (c.al < 0 || c.be < 0)) || (c.kind === 'double' && c.al < 0) ? null : c.f(x); if (v !== null && Number.isFinite(v)) pts.push([x, v]); } if (pts.length > 1) plane.poly(pts, { color: COLORS.red, width: 1.5, dash: [5, 4] }); }
}
const redraw = redrawer(draw);
function update() {
  const s = terms(), c = closed(), hidden = lesson.answer !== 'show', { p, q } = state;
  for (const [id, k] of [['pR', 'p'], ['qR', 'q'], ['aR', 'a'], ['bR', 'b']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], 1); $(id).disabled = lesson.lock; }
  $('tbl').innerHTML = `<tr><th>n</th>${s.map((_, i) => `<td>${i + 1}</td>`).join('')}</tr><tr><th>aₙ</th>${s.map((v) => `<td>${Math.abs(v) < 1e5 ? fmt(v, 2) : v.toExponential(2)}</td>`).join('')}</tr><tr><th>一般項</th>${s.map((_, i) => `<td>${fmt(c.f(i + 1), 2)}</td>`).join('')}</tr>`;
  if (hidden) [...$('tbl').rows[2].cells].slice(1).forEach((td) => hideable(td, td.textContent, true));
  $('calc').innerHTML = `特性方程式：x² ＝ ${fmt(p, 1)}x ＋ ${fmt(q, 1)}<br>判別式 D ＝ p² ＋ 4q ＝ ${fmt(p * p + 4 * q, 2)}<br>${c.kind === 'real' ? `解：α ＝ ${fmt(c.al, 3)}、β ＝ ${fmt(c.be, 3)}<br>` : ''}一般項：<b></b>`;
  hideable($('calc').querySelector('b'), c.text, hidden);
  redraw();
}
for (const [id, k] of [['pR', 'p'], ['qR', 'q'], ['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('three-term-recurrence', (v, { entered }) => {
  if (entered) for (const [k, key] of [['p', 'p'], ['q', 'q'], ['a1', 'a'], ['a2', 'b']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

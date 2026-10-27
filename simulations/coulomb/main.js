'use strict';

/*
 * クーロンの法則（物理 (3) 電場）
 * F ＝ k q₁ q₂ / r²（q は μC、r は m）。グラフは今の q₁・q₂ での |F| と r の関係。答えを隠すと力の値と曲線を隠す。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const K = 9.0e9;
const state = { q1: 2, q2: -1, r: 0.3 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 3, pad: { l: 48, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const F = (r) => (K * state.q1 * 1e-6 * state.q2 * 1e-6) / (r * r);
const cv = $('scene'), ctx = cv.getContext('2d');
function charge(x, y, q, R) {
  ctx.fillStyle = q > 0 ? '#d0402b' : q < 0 ? '#1f7ad1' : '#9aa5b1'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(R * 0.9)}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q > 0 ? '＋' : q < 0 ? '−' : '0', x, y + 1); ctx.textBaseline = 'alphabetic';
}
function arrow(x, y, dx, col) { if (Math.abs(dx) < 3) return; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y); ctx.stroke(); const s = Math.sign(dx); ctx.beginPath(); ctx.moveTo(x + dx + s * 4, y); ctx.lineTo(x + dx - s * 10, y - 7); ctx.lineTo(x + dx - s * 10, y + 7); ctx.closePath(); ctx.fill(); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cy = H * 0.5, sc = (W * 0.6) / 1, x1 = W / 2 - (state.r * sc) / 2, x2 = W / 2 + (state.r * sc) / 2;
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = '#c3cad2'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x1, cy + 34); ctx.lineTo(x2, cy + 34); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`r ＝ ${fmt(state.r, 3)} m`, W / 2, cy + 50);
  const Fv = F(state.r), Fmax = Math.abs(F(0.1)) || 1, L = Math.min(W * 0.25, 20 + (Math.abs(Fv) / Fmax) * W * 0.25) * (Fv === 0 ? 0 : 1);
  if (!hidden) { const s = Fv > 0 ? 1 : -1; arrow(x1 - 18 * s * 0 + (s > 0 ? -16 : 16), cy, -s * L, '#e2703a'); arrow(x2 + (s > 0 ? 16 : -16), cy, s * L, '#e2703a'); }
  charge(x1, cy, state.q1, 14 + Math.abs(state.q1) * 2); charge(x2, cy, state.q2, 14 + Math.abs(state.q2) * 2);
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`q₁ ${fmt(state.q1, 1)} μC`, x1, cy - 30); ctx.fillText(`q₂ ${fmt(state.q2, 1)} μC`, x2, cy - 30);
  const ymax = Math.max(0.5, Math.abs(F(0.1)) * 1.1);
  plane.setView({ xmin: 0, xmax: 1, ymin: 0, ymax: ymax }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v, 1)} m`, yFormat: (v) => `${fmt(v)} N` });
  sketch.draw();
  if (!hidden) { plane.func((x) => Math.abs(F(x)), { color: COLORS.main, width: 2.5, from: 0.05, to: 1 }); plane.point(state.r, Math.min(ymax, Math.abs(Fv)), { r: 6, color: COLORS.warm }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', Fv = F(state.r);
  for (const [id, k, f] of [['q1R', 'q1', (v) => `${fmt(v, 1)} μC`], ['q2R', 'q2', (v) => `${fmt(v, 1)} μC`], ['rR', 'r', (v) => `${fmt(v, 3)} m`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'rR'; }
  $('calc').innerHTML = `F ＝ 9.0 × 10⁹ × ${fmt(state.q1, 1)} × 10⁻⁶ × ${fmt(Math.abs(state.q2), 1)} × 10⁻⁶ ÷ ${fmt(state.r, 3)}²<br>＝ <b></b><br>向き：<span></span><br>距離を 2 倍にすると：<i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(Math.abs(Fv), 4)} N`, hidden);
  hideable($('calc').querySelector('span'), Fv > 0 ? 'しりぞけ合う（同じ符号）' : Fv < 0 ? '引き合う（ちがう符号）' : '力ははたらかない', hidden);
  hideable($('calc').querySelector('i'), `${fmt(Math.abs(F(state.r * 2)), 4)} N（1/4）`, hidden);
  redraw();
}
for (const [id, k] of [['q1R', 'q1'], ['q2R', 'q2'], ['rR', 'r']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('coulomb', (v, { entered }) => {
  if (entered) { for (const k of ['q1', 'q2', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

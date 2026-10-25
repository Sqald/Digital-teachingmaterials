'use strict';

/*
 * 等差数列とその和（数B (1) 数列）
 * 第 k 項 a₁ ＋ (k − 1)d の高さの列をならべた階段。逆さにした階段（第 k 列の高さ aₙ₊₁₋ₖ）を上に重ねると、高さ a₁ ＋ aₙ の長方形。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 2, d: 3, n: 6, join: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { l: 30, r: 10, t: 10, b: 24 } });
const term = (k) => state.a + (k - 1) * state.d;
function draw() {
  const { n } = state, an = term(n), H = state.a + an, t = state.join;
  plane.setView({ xmin: 0, xmax: n + 0.5, ymin: 0, ymax: Math.max(H * 1.08, an * 2.1 * (1 - t) + H * 1.08 * t) });
  plane.begin(); plane.grid();
  for (let k = 1; k <= n; k++) { const h = term(k); for (let j = 0; j < h; j++) plane.rect(k - 1, j, k, j + 1, { fill: 'rgba(31,122,209,0.5)', stroke: '#fff', width: 1 }); }
  if (t > 0) {
    // 逆さの階段：最初は右に置いて、くっつける
    for (let k = 1; k <= n; k++) { const h = term(n + 1 - k), base = term(k); const yOff = base * t + (1 - t) * (H + 1); for (let j = 0; j < h; j++) plane.rect(k - 1, yOff + j, k, yOff + j + 1, { fill: 'rgba(208,64,43,0.45)', stroke: '#fff', width: 1 }); }
    if (t >= 1) { plane.rect(0, 0, n, H, { stroke: COLORS.ink, width: 2.5 }); plane.text(`たて a₁ ＋ aₙ ＝ ${H}`, n, H / 2, { dx: 6, size: 12, bold: true }); plane.text(`横 n ＝ ${n}`, n / 2, 0, { dy: 14, align: 'center', size: 12, bold: true }); }
  }
  for (let k = 1; k <= n; k++) plane.text(String(term(k)), k - 0.5, term(k), { dy: -8, align: 'center', size: 11, color: COLORS.main });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, d, n } = state, an = term(n), S = (n * (a + an)) / 2;
  for (const [id, k] of [['aR', 'a'], ['dR', 'd'], ['nR', 'n']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = state[k]; $(id).disabled = lesson.lock; }
  $('calc').innerHTML = `数列：${Array.from({ length: Math.min(n, 8) }, (_, i) => term(i + 1)).join(', ')}${n > 8 ? ', …' : ''}<br>aₙ ＝ ${a} ＋ (${n} − 1) × ${d} ＝ ${an}<br>2Sₙ ＝ ${n} × (${a} ＋ ${an}) ＝ ${2 * S}<br>Sₙ ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${2 * S} ÷ 2 ＝ ${S}`, hidden);
  redraw();
}
let raf = 0, last = 0;
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.join = Math.min(1, state.join + dt * 0.7); draw(); if (state.join < 1) raf = requestAnimationFrame(tick); }
$('joinBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.join = 0.001; last = performance.now(); raf = requestAnimationFrame(tick); });
$('resetBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.join = 0; update(); });
for (const [id, k] of [['aR', 'a'], ['dR', 'd'], ['nR', 'n']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.join = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('arithmetic-series', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['a1', 'a'], ['d', 'd'], ['n', 'n']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.round(x); } state.join = v.joined ? 1 : 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

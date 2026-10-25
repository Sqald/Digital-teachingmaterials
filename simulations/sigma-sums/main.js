'use strict';

/*
 * Σ と和の公式（数B (1) 数列）
 * Σk：階段 2 つで n × (n ＋ 1) の長方形。Σk²：1²〜n² の正方形をならべ、(k＋1)³ − k³ の式で導く。
 * Σk³：1 辺 Tₙ ＝ n(n＋1)/2 の正方形を、Tₖ² − Tₖ₋₁² ＝ k³ の L 字（グノーモン）に分ける。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 1, n: 5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { l: 10, r: 10, t: 10, b: 10 } });
const T = (k) => (k * (k + 1)) / 2;
const col = (k, a = 0.55) => `hsla(${(k * 47) % 360},65%,55%,${a})`;
function draw() {
  const n = state.n, hidden = lesson.answer !== 'show';
  if (state.mode === 1) {
    plane.setView({ xmin: -0.5, xmax: n + 0.5, ymin: -0.5, ymax: n + 1.5 }); plane.begin();
    for (let k = 1; k <= n; k++) { for (let j = 0; j < k; j++) plane.rect(k - 1, j, k, j + 1, { fill: 'rgba(31,122,209,0.55)', stroke: '#fff', width: 1 }); if (!hidden) for (let j = k; j < n + 1; j++) plane.rect(k - 1, j, k, j + 1, { fill: 'rgba(208,64,43,0.4)', stroke: '#fff', width: 1 }); }
    if (!hidden) { plane.rect(0, 0, n, n + 1, { stroke: COLORS.ink, width: 2.5 }); plane.text(`${n} × ${n + 1}`, n / 2, n + 1, { dy: -10, align: 'center', size: 14, bold: true }); }
  } else if (state.mode === 2) {
    const W = T(n) + n; plane.setView({ xmin: -0.5, xmax: W + 0.5, ymin: -1, ymax: n + 1 }); plane.begin();
    let x = 0; for (let k = 1; k <= n; k++) { plane.rect(x, 0, x + k, k, { fill: col(k), stroke: '#1f2933', width: 1 }); plane.text(`${k}²`, x + k / 2, k, { dy: -8, align: 'center', size: 11, bold: true }); x += k + 1; }
  } else {
    const S = T(n); plane.setView({ xmin: -0.5, xmax: S + 0.5, ymin: -0.5, ymax: S + 0.5 }); plane.begin();
    for (let k = n; k >= 1; k--) { const s = T(k); plane.rect(0, 0, s, s, { fill: col(k, 0.7), stroke: '#1f2933', width: 1.2 }); }
    for (let k = 1; k <= n; k++) { const s = T(k), p = T(k - 1); if (!hidden) plane.text(`${k}³`, (s + p) / 2, (s + p) / 2, { align: 'center', size: Math.min(14, 6 + k), bold: true }); }
    plane.text(`1 辺 1 ＋ … ＋ ${n} ＝ ${S}`, S / 2, S, { dy: -8, align: 'center', size: 13, bold: true });
  }
}
const redraw = redrawer(draw);
function update() {
  const n = state.n, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.m) === state.mode));
  $('nR').value = n; $('nV').textContent = n; $('nR').disabled = lesson.lock;
  const terms = (p) => Array.from({ length: n }, (_, i) => (i + 1) ** p);
  let html;
  if (state.mode === 1) { $('note').textContent = '青の階段（1 〜 n 個）と、逆さの赤い階段を合わせると長方形。'; html = `${terms(1).join(' ＋ ')} ＝ ${T(n)}<br>公式：n(n ＋ 1)/2 ＝ <b></b>`; }
  else if (state.mode === 2) { $('note').textContent = '1² 〜 n² の正方形。下の式のように (k＋1)³ − k³ をたしていくと公式が出る。'; html = `${terms(2).join(' ＋ ')} ＝ ${terms(2).reduce((a, b) => a + b, 0)}<br>(n＋1)³ − 1³ ＝ 3Σk² ＋ 3Σk ＋ n より<br>Σk² ＝ n(n ＋ 1)(2n ＋ 1)/6 ＝ <b></b>`; }
  else { $('note').textContent = '1 辺 1 ＋ 2 ＋ … ＋ n の正方形を、色ごとの L 字に分けると、それぞれの面積が k³。'; html = `${terms(3).join(' ＋ ')} ＝ ${terms(3).reduce((a, b) => a + b, 0)}<br>公式：{n(n ＋ 1)/2}² ＝ <b></b>`; }
  $('calc').innerHTML = html;
  const ans = state.mode === 1 ? `${n} × ${n + 1} ÷ 2 ＝ ${T(n)}` : state.mode === 2 ? `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 ＝ ${(n * (n + 1) * (2 * n + 1)) / 6}` : `${T(n)}² ＝ ${T(n) ** 2}`;
  hideable($('calc').querySelector('b'), ans, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = Number(b.dataset.m); update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sigma-sums', (v, { entered }) => {
  if (entered) { const m = Number(v.mode); if ([1, 2, 3].includes(m)) state.mode = m; const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(10, Math.round(n))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

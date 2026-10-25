'use strict';

/*
 * 母比率の推定（数B (2) 統計的な推測）
 * 1 回の調査：n 人に聞いて賛成 X 人（二項分布、n が大きいので正規近似で作る）、p̂ ＝ X/n、区間 p̂ ± 1.96√(p̂(1 − p̂)/n)。
 * 必要な人数：誤差 E 以下にするには n ≧ (1.96/E)² p(1 − p)（p がわからないときは p ＝ 0.5 で最大）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { p: 0.42, n: 400, list: [], showP: true, E: 0.03 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 50, pad: { l: 30, r: 12, t: 8, b: 24 } });
function survey() {
  const { p, n } = state; let x;
  if (n <= 400) { x = 0; for (let i = 0; i < n; i++) if (Math.random() < p) x++; }
  else { const u = 1 - Math.random(), v = Math.random(), z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); x = Math.round(Math.max(0, Math.min(n, n * p + z * Math.sqrt(n * p * (1 - p))))); }
  const ph = x / n, e = 1.96 * Math.sqrt((ph * (1 - ph)) / n);
  state.list.push({ ph, lo: ph - e, hi: ph + e, n });
  if (state.list.length > 100) state.list.shift();
}
function draw() {
  const hidden = lesson.answer !== 'show', L = state.list, rows = Math.max(20, L.length);
  plane.setView({ xmin: 0, xmax: 1, ymin: 0, ymax: rows + 1 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, yFormat: () => '' });
  L.forEach((s, i) => { const miss = s.lo > state.p || s.hi < state.p, col = !hidden && state.showP && miss ? COLORS.red : COLORS.main; plane.segment(s.lo, i + 1, s.hi, i + 1, { color: col, width: 2.5 }); plane.point(s.ph, i + 1, { r: 3, color: col }); });
  if (state.showP && !hidden) { plane.segment(state.p, 0, state.p, rows + 1, { color: COLORS.second, width: 2, dash: [6, 4] }); plane.text(`p ＝ ${fmt(state.p, 2)}`, state.p, rows + 0.5, { dx: 6, size: 12, bold: true, color: COLORS.second }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = state.list, last = L[L.length - 1], miss = L.filter((s) => s.lo > state.p || s.hi < state.p).length;
  $('pR').value = state.p; $('nR').value = state.n; $('eR').value = state.E;
  $('pV').textContent = fmt(state.p, 2); $('nV').textContent = `${state.n} 人`; $('eV').textContent = `±${fmt(state.E * 100, 1)}％`;
  $('pR').disabled = $('nR').disabled = lesson.lock; $('pChk').checked = state.showP;
  $('calc').innerHTML = last ? `最後の調査：p̂ ＝ ${fmt(last.ph, 3)}<br>区間：${fmt(last.ph, 3)} ± 1.96 × √(${fmt(last.ph, 3)} × ${fmt(1 - last.ph, 3)} ÷ ${last.n}) ＝ ${fmt(last.lo, 3)} 〜 ${fmt(last.hi, 3)}<br>p をふくんだ区間：<b></b>` : '「調査する」を押そう';
  if (last) hideable($('calc').querySelector('b'), `${L.length - miss} / ${L.length}（${fmt(((L.length - miss) / L.length) * 100, 1)}％）`, hidden);
  const need = Math.ceil((1.96 / state.E) ** 2 * 0.25);
  $('need').innerHTML = `n ≧ (1.96 ÷ ${fmt(state.E, 3)})² × 0.5 × 0.5 ＝ <b></b>`;
  hideable($('need').querySelector('b'), `${need} 人`, hidden);
  redraw();
}
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { for (let i = 0; i < Number(b.dataset.k); i++) survey(); update(); }));
$('clearBtn').addEventListener('click', () => { state.list = []; update(); });
for (const [id, k] of [['pR', 'p'], ['nR', 'n']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.list = []; update(); });
$('eR').addEventListener('input', (e) => { state.E = Number(e.target.value); update(); });
$('pChk').addEventListener('change', (e) => { state.showP = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('proportion-estimate', (v, { entered }) => {
  if (entered) { const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.round(n); state.showP = v.showP !== false; state.list = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

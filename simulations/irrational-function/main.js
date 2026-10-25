'use strict';

/*
 * 無理関数のグラフ（数Ⅲ (1) 関数）
 * √(ax ＋ b) ＝ mx ＋ n を 2 乗：(mx ＋ n)² ＝ ax ＋ b → m²x² ＋ (2mn − a)x ＋ n² − b ＝ 0。解のうち mx ＋ n ≧ 0 かつ ax ＋ b ≧ 0 のものだけが共有点。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 1, b: 2, m: 0.5, n: 1, ghost: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -5, ymax: 5 });
const f = (x) => { const v = state.a * x + state.b; return v >= 0 ? Math.sqrt(v) : NaN; };
function solve() {
  const { a, b, m, n } = state, A = m * m, B = 2 * m * n - a, Cc = n * n - b, out = [];
  if (Math.abs(A) < 1e-12) { if (Math.abs(B) > 1e-12) out.push(-Cc / B); }
  else { const D = B * B - 4 * A * Cc; if (D >= -1e-12) { const s = Math.sqrt(Math.max(0, D)); out.push((-B - s) / (2 * A)); if (s > 1e-9) out.push((-B + s) / (2 * A)); } }
  return out.map((x) => ({ x, y: m * x + n, ok: m * x + n >= -1e-9 && a * x + b >= -1e-9 }));
}
function draw() {
  const hidden = lesson.answer !== 'show', R = solve();
  plane.begin(); plane.grid(); plane.axes();
  if (state.ghost) plane.func((x) => -f(x), { color: 'rgba(91,102,114,0.35)', width: 2, dash: [5, 4] });
  plane.func(f, { color: COLORS.main, width: 3 });
  plane.func((x) => state.m * x + state.n, { color: COLORS.red, width: 2.5 });
  if (state.a !== 0) { const x0 = -state.b / state.a; plane.point(x0, 0, { r: 4, color: COLORS.main }); }
  if (!hidden) R.forEach((r) => plane.point(r.x, r.y, { r: 6, color: r.ok ? COLORS.second : COLORS.soft, hollow: !r.ok, label: r.ok ? '' : 'まぎれこんだ解' }));
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = solve(), good = R.filter((r) => r.ok), { a, b, m, n } = state;
  for (const k of ['a', 'b', 'm', 'n']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock && (k === 'a' || k === 'b'); }
  $('ghostChk').checked = state.ghost;
  $('calc').innerHTML = `定義域：${a > 0 ? `x ≧ ${fmt(-b / a, 3)}` : a < 0 ? `x ≦ ${fmt(-b / a, 3)}` : b >= 0 ? 'すべての実数' : 'なし'}<br>2 乗した式：${fmt(m * m, 3)}x² ＋ (${fmt(2 * m * n - a, 3)})x ＋ (${fmt(n * n - b, 3)}) ＝ 0<br>その解：${R.map((r) => fmt(r.x, 3)).join('、') || 'なし'}<br>共有点：<b></b>`;
  hideable($('calc').querySelector('b'), `${good.length} 個${good.length ? `（x ＝ ${good.map((r) => fmt(r.x, 3)).join('、')}）` : ''}`, hidden);
  redraw();
}
for (const k of ['a', 'b', 'm', 'n']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('ghostChk').addEventListener('change', (e) => { state.ghost = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('irrational-function', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'm', 'n']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 逆関数と合成関数（数Ⅲ (1) 関数）
 * いくつかの関数 f と逆関数 f⁻¹（x ≧ 0 にしぼるものもある）。合成 g(f(x)) と f(g(x)) をくらべる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FN = {
  lin: { s: '2x ＋ 1', f: (x) => 2 * x + 1, inv: (x) => (x - 1) / 2, is: '(x − 1)/2', dom: 'すべての実数' },
  sq: { s: 'x²（x ≧ 0）', f: (x) => (x >= 0 ? x * x : NaN), inv: (x) => (x >= 0 ? Math.sqrt(x) : NaN), is: '√x', dom: 'x ≧ 0' },
  exp: { s: '2ˣ', f: (x) => 2 ** x, inv: (x) => (x > 0 ? Math.log2(x) : NaN), is: 'log₂ x', dom: 'すべての実数' },
  cube: { s: 'x³', f: (x) => x ** 3, inv: (x) => Math.cbrt(x), is: '∛x', dom: 'すべての実数' },
  frac: { s: '1/x', f: (x) => (x !== 0 ? 1 / x : NaN), inv: (x) => (x !== 0 ? 1 / x : NaN), is: '1/x（自分自身）', dom: 'x ≠ 0' },
  sin: { s: 'x − 1', f: (x) => x - 1, inv: (x) => x + 1, is: 'x ＋ 1', dom: 'すべての実数' },
};
const state = { mode: 'inv', f: 'lin', g: 'sq', x: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -5, ymax: 5 });
for (const id of ['fSel', 'gSel']) $(id).innerHTML = Object.entries(FN).map(([k, v]) => `<option value="${k}">${v.s}</option>`).join('');
function draw() {
  const F = FN[state.f], G = FN[state.g], hidden = lesson.answer !== 'show', x = state.x;
  plane.begin(); plane.grid(); plane.axes();
  if (state.mode === 'inv') {
    plane.func((t) => t, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
    plane.func(F.f, { color: COLORS.main, width: 3 });
    if (!hidden) plane.func(F.inv, { color: COLORS.red, width: 3 });
    const y = F.f(x);
    if (Number.isFinite(y)) { plane.point(x, y, { r: 6, color: COLORS.main, label: `(${fmt(x, 2)}, ${fmt(y, 2)})` }); if (!hidden) { plane.point(y, x, { r: 6, color: COLORS.red, label: `(${fmt(y, 2)}, ${fmt(x, 2)})` }); plane.segment(x, y, y, x, { color: COLORS.warm, width: 1.5, dash: [4, 4] }); } }
  } else {
    plane.func((t) => G.f(F.f(t)), { color: COLORS.main, width: 3 });
    if (!hidden) plane.func((t) => F.f(G.f(t)), { color: COLORS.red, width: 3 });
    const a = G.f(F.f(x)), b = F.f(G.f(x));
    if (Number.isFinite(a)) plane.point(x, a, { r: 6, color: COLORS.main });
    if (Number.isFinite(b) && !hidden) plane.point(x, b, { r: 6, color: COLORS.red });
  }
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.f], G = FN[state.g], hidden = lesson.answer !== 'show', x = state.x;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('gWrap').hidden = state.mode !== 'comp'; $('fSel').value = state.f; $('gSel').value = state.g;
  $('fSel').disabled = $('gSel').disabled = lesson.lock;
  $('xR').value = x; $('xV').textContent = fmt(x, 2);
  if (state.mode === 'inv') { const y = F.f(x); $('calc').innerHTML = `f(x) ＝ ${F.s}（定義域 ${F.dom}）<br>f(${fmt(x, 2)}) ＝ ${Number.isFinite(y) ? fmt(y, 3) : 'なし'}<br>逆関数 f⁻¹(x) ＝ <b></b><br>f⁻¹(${Number.isFinite(y) ? fmt(y, 3) : '…'}) ＝ ${fmt(x, 2)} にもどる`; hideable($('calc').querySelector('b'), F.is, hidden); }
  else { const a = G.f(F.f(x)), b = F.f(G.f(x)); $('calc').innerHTML = `<span style="color:#1f7ad1">(g∘f)(${fmt(x, 2)}) ＝ g(f(${fmt(x, 2)})) ＝ g(${fmt(F.f(x), 3)}) ＝ ${Number.isFinite(a) ? fmt(a, 3) : 'なし'}</span><br><span style="color:#d0402b">(f∘g)(${fmt(x, 2)}) ＝ f(g(${fmt(x, 2)})) ＝ <b></b></span><br><small>青：g(f(x))、赤：f(g(x))</small>`; hideable($('calc').querySelector('b'), Number.isFinite(b) ? fmt(b, 3) : 'なし', hidden); }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; update(); });
$('gSel').addEventListener('change', (e) => { state.g = e.target.value; update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('function-inverse', (v, { entered }) => {
  if (entered) { if (v.mode === 'inv' || v.mode === 'comp') state.mode = v.mode; if (FN[v.f]) state.f = v.f; if (FN[v.g]) state.g = v.g; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

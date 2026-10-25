'use strict';

/*
 * 指数・対数の方程式と不等式（数Ⅱ (5) 指数関数・対数関数）
 * aˣ ⋛ k：k ≦ 0 なら（＝ と ＜ は）解なし、（＞ は）すべての実数。k ＞ 0 なら境目 x₀ ＝ log k ÷ log a。a ＞ 1 で向きそのまま、0 ＜ a ＜ 1 で逆。
 * logₐ x ⋛ k：真数条件 x ＞ 0。境目 x₀ ＝ aᵏ。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'exp', rel: 'gt', a: 2, k: 4 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -4, xmax: 8, ymin: -3, ymax: 9 });
const REL = { eq: '＝', gt: '＞', lt: '＜' };
function solve() {
  const { a, k, rel, mode } = state;
  if (Math.abs(a - 1) < 1e-9) return { text: 'a ＝ 1 は底にできない', set: [] };
  const inc = a > 1;
  if (mode === 'exp') {
    if (k <= 0) return rel === 'gt' ? { text: 'すべての実数（aˣ ＞ 0 ≧ k）', set: [[-Infinity, Infinity]] } : { text: '解なし（aˣ は正）', set: [] };
    const x0 = Math.log(k) / Math.log(a);
    if (rel === 'eq') return { text: `x ＝ log<sub>${fmt(a, 2)}</sub> ${fmt(k, 2)} ＝ ${fmt(x0, 4)}`, set: [], pts: [x0], x0 };
    const right = (rel === 'gt') === inc;
    return { text: `x ${right ? '＞' : '＜'} ${fmt(x0, 4)}`, set: [right ? [x0, Infinity] : [-Infinity, x0]], x0, flip: !inc };
  }
  const x0 = Math.pow(a, k);
  if (rel === 'eq') return { text: `x ＝ ${fmt(a, 2)}^${fmt(k, 2)} ＝ ${fmt(x0, 4)}`, set: [], pts: [x0], x0 };
  const right = (rel === 'gt') === inc;
  return { text: right ? `x ＞ ${fmt(x0, 4)}` : `0 ＜ x ＜ ${fmt(x0, 4)}`, set: [right ? [x0, Infinity] : [0, x0]], x0, flip: !inc };
}
function draw() {
  const S = solve(), hidden = lesson.answer !== 'show', { a, k } = state;
  plane.begin(); plane.grid(); plane.axes();
  const f = state.mode === 'exp' ? (x) => Math.pow(a, x) : (x) => (x > 0 ? Math.log(x) / Math.log(a) : NaN);
  plane.func(f, { color: COLORS.main, width: 3 });
  plane.func(() => k, { color: COLORS.red, width: 2.5 });
  plane.text(state.mode === 'exp' ? `y ＝ ${fmt(a, 2)}ˣ` : `y ＝ log${fmt(a, 2)} x`, 7.8, f(7.8), { dy: -12, align: 'right', size: 13, bold: true, color: COLORS.main });
  plane.text(`y ＝ ${fmt(k, 2)}`, -3.9, k, { dy: -10, size: 13, bold: true, color: COLORS.red });
  if (!hidden) {
    for (const [lo, hi] of S.set) plane.segment(Math.max(-4, lo), 0, Math.min(8, hi), 0, { color: COLORS.warm, width: 7 });
    if (S.x0 !== undefined && S.x0 > -4 && S.x0 < 8) { plane.segment(S.x0, 0, S.x0, k, { color: COLORS.soft, width: 1, dash: [3, 3] }); plane.point(S.x0, k, { r: 5, color: COLORS.red }); plane.point(S.x0, 0, { r: 6, color: COLORS.warm, hollow: state.rel !== 'eq' }); }
    if (state.mode === 'log' && state.rel === 'lt' && S.set.length) plane.point(0, 0, { r: 6, color: COLORS.warm, hollow: true });
  }
}
const redraw = redrawer(draw);
function update() {
  const S = solve(), hidden = lesson.answer !== 'show', { a, k } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#relSeg button').forEach((b) => b.classList.toggle('active', b.dataset.r === state.rel));
  $('aR').value = a; $('kR').value = k; $('aV').textContent = fmt(a, 2); $('kV').textContent = fmt(k, 2);
  $('aR').disabled = $('kR').disabled = lesson.lock;
  const eq = state.mode === 'exp' ? `${fmt(a, 2)}<sup>x</sup> ${REL[state.rel]} ${fmt(k, 2)}` : `log<sub>${fmt(a, 2)}</sub> x ${REL[state.rel]} ${fmt(k, 2)}`;
  $('calc').innerHTML = `${eq}<br>${a > 1 ? `底 ${fmt(a, 2)} ＞ 1 なので増加 → 不等号の向きはそのまま` : a < 1 ? `0 ＜ 底 ${fmt(a, 2)} ＜ 1 なので減少 → <b style="color:#d0402b">不等号の向きが逆</b>` : ''}${state.mode === 'log' ? '<br>真数条件：x ＞ 0' : ''}<br>解：<span></span>`;
  hideable($('calc').querySelector('span'), S.text, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#relSeg button').forEach((b) => b.addEventListener('click', () => { state.rel = b.dataset.r; update(); }));
for (const k of ['a', 'k']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('log-equations', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'exp' || v.mode === 'log') state.mode = v.mode;
    if (REL[v.rel]) state.rel = v.rel;
    for (const k of ['a', 'k']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

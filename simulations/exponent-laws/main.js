'use strict';

/*
 * 指数の拡張と指数法則（数Ⅱ (5) 指数関数・対数関数）
 * 整数の指数の点、分母 2〜6 の分数の指数の点、実数（曲線）と段階を追ってかく。x の値の意味（何乗根か）を式で出す。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { stage: 1, a: 2, x: 1.5, m: 2, n: 1.5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -3.2, xmax: 3.2, ymin: -0.5, ymax: 8.5 });
function asFrac(x) { for (let q = 1; q <= 6; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-6) { const g = gcd(Math.abs(p), q); return { p: p / g, q: q / g }; } } return null; }
function gcd(a, b) { return b ? gcd(b, a % b) : a || 1; }
function meaning(a, x) {
  const f = asFrac(x), A = fmt(a, 2);
  if (!f) return `${A}^${fmt(x, 3)} は、近い分数の指数の値で決める（≈ ${fmt(a ** x, 4)}）`;
  const { p, q } = f;
  if (q === 1) { if (p === 0) return `${A}⁰ ＝ 1`; if (p > 0) return `${A}^${p} ＝ ${Array(p).fill(A).join(' × ')} ＝ ${fmt(a ** p, 4)}`; return `${A}^(${p}) ＝ 1 ÷ ${A}^${-p} ＝ ${fmt(a ** p, 4)}`; }
  const root = q === 2 ? '√' : `${q}乗根 `;
  return `${A}^(${p}/${q}) ＝ ${root}(${A}^${p}) ＝ ${fmt(a ** x, 4)}（${q} 回かけると ${A}^${p} ＝ ${fmt(a ** p, 4)}）`;
}
function draw() {
  const { a } = state, hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (state.stage >= 3) plane.func((x) => a ** x, { color: COLORS.main, width: 2.5 });
  if (state.stage >= 2) for (let q = 2; q <= 6; q++) for (let p = -3 * q; p <= 3 * q; p++) { if (gcd(Math.abs(p), q) !== 1) continue; const x = p / q; plane.point(x, a ** x, { r: 3, color: COLORS.second }); }
  for (let k = -3; k <= 3; k++) plane.point(k, a ** k, { r: 5, color: COLORS.ink });
  const x = state.x, y = a ** x;
  plane.segment(x, 0, x, y, { color: COLORS.warm, width: 1.5, dash: [4, 4] });
  plane.point(x, y, { r: 7, color: COLORS.warm, label: hidden ? '?' : `(${fmt(x, 2)}, ${fmt(y, 3)})` });
}
const redraw = redrawer(draw);
function update() {
  const { a, x, m, n } = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#stageSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.s) === state.stage));
  for (const k of ['a', 'x', 'm', 'n']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 3); }
  $('aR').disabled = lesson.lock;
  $('calc').innerHTML = `<b></b>`;
  hideable($('calc').querySelector('b'), meaning(a, x), hidden);
  $('law').innerHTML = `a^m × a^n ＝ ${fmt(a ** m, 4)} × ${fmt(a ** n, 4)} ＝ ${fmt(a ** m * a ** n, 4)}<br>a^(m＋n) ＝ ${fmt(a, 2)}^${fmt(m + n, 2)} ＝ <b></b><br>(a^m)^n ＝ ${fmt((a ** m) ** n, 4)}、a^(mn) ＝ <span></span>`;
  hideable($('law').querySelector('b'), fmt(a ** (m + n), 4), hidden);
  hideable($('law').querySelector('span'), fmt(a ** (m * n), 4), hidden);
  redraw();
}
document.querySelectorAll('#stageSeg button').forEach((b) => b.addEventListener('click', () => { state.stage = Number(b.dataset.s); update(); }));
for (const k of ['a', 'x', 'm', 'n']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('exponent-laws', (v, { entered }) => {
  if (entered) { const s = Number(v.stage); if ([1, 2, 3].includes(s)) state.stage = s; const x = Number(v.x); if (v.x !== null && v.x !== '' && Number.isFinite(x)) state.x = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 絶対値を含む関数の定積分（数Ⅲ (4) 積分法の応用／数Ⅱ）
 * ∫ₐᵇ |f(x)| dx を、f の符号が変わる点で区間を分けて計算する（f の原始関数 G を使い、区間ごとに |G(右) − G(左)| をたす）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { fn: 1, a: -2, b: 2, t: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -3.5, xmax: 4.5, ymin: -2, ymax: 6 });
const FN = [
  { f: (x) => x - 1, G: (x) => x * x / 2 - x, z: () => [1], s: 'x − 1' },
  { f: (x) => x * x - 1, G: (x) => x ** 3 / 3 - x, z: () => [-1, 1], s: 'x² − 1' },
  { f: (x) => x * (x - 2), G: (x) => x ** 3 / 3 - x * x, z: () => [0, 2], s: 'x(x − 2)' },
  { f: (x) => x - state.t, G: (x) => x * x / 2 - state.t * x, z: () => [state.t], s: 'x − t' },
];
function pieces() {
  const F = FN[state.fn], lo = Math.min(state.a, state.b), hi = Math.max(state.a, state.b);
  const cuts = [lo, ...F.z().filter((z) => z > lo && z < hi), hi], out = [];
  for (let i = 0; i + 1 < cuts.length; i++) { const l = cuts[i], r = cuts[i + 1], v = F.G(r) - F.G(l); out.push({ l, r, v, sign: F.f((l + r) / 2) >= 0 ? 1 : -1 }); }
  return out;
}
function draw() {
  const F = FN[state.fn], hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  for (const p of pieces()) { const pts = [[p.l, 0]]; for (let x = p.l; x <= p.r + 1e-9; x += (p.r - p.l) / 60 || 1) pts.push([x, Math.abs(F.f(x))]); pts.push([p.r, 0]); plane.poly(pts, { close: true, fill: p.sign > 0 ? 'rgba(31,122,209,0.25)' : 'rgba(226,112,58,0.35)' }); }
  plane.func(F.f, { color: 'rgba(91,102,114,0.5)', width: 1.5, dash: [5, 4] });
  plane.func((x) => Math.abs(F.f(x)), { color: COLORS.main, width: 3 });
  for (const z of F.z()) if (z > -3.5 && z < 4.5) plane.point(z, 0, { r: 5, color: COLORS.red, label: hidden ? '' : `x ＝ ${fmt(z, 2)}`, dy: 20 });
  for (const x of [state.a, state.b]) plane.segment(x, -2, x, 6, { color: COLORS.second, width: 1.5 });
}
const redraw = redrawer(draw);
function update() {
  const F = FN[state.fn], hidden = lesson.answer !== 'show', P = pieces(), tot = P.reduce((s, p) => s + Math.abs(p.v), 0);
  document.querySelectorAll('#fnSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.f) === state.fn); b.disabled = lesson.lock && Number(b.dataset.f) !== state.fn; });
  $('tRow').hidden = state.fn !== 3;
  for (const k of ['a', 'b', 't']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); }
  $('aR').disabled = $('bR').disabled = lesson.lock;
  $('calc').innerHTML = `∫ |${F.s}| dx（${fmt(Math.min(state.a, state.b), 2)} 〜 ${fmt(Math.max(state.a, state.b), 2)}）<br>区間の分け方：${P.map((p) => `[${fmt(p.l, 2)}, ${fmt(p.r, 2)}] で ${p.sign > 0 ? '＋' : '−'}(${F.s})`).join('、')}<br>${P.map((p) => fmt(Math.abs(p.v), 4)).join(' ＋ ')} ＝ <b></b>`;
  hideable($('calc').querySelector('b'), fmt(tot, 4), hidden);
  redraw();
}
document.querySelectorAll('#fnSeg button').forEach((b) => b.addEventListener('click', () => { state.fn = Number(b.dataset.f); if (state.fn === 3) { state.a = 0; state.b = 2; } update(); }));
for (const k of ['a', 'b', 't']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('abs-integral', (v, { entered }) => {
  if (entered) { const f = Number(v.fn); if (v.fn !== '' && v.fn !== null && FN[f]) state.fn = f; for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

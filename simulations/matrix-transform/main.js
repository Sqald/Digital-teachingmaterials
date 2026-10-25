'use strict';

/*
 * 行列と一次変換（数C 発展）
 * A ＝ (a b; c d) で (x, y) → (ax ＋ by, cx ＋ dy)。単位正方形・方眼・家の形（向きがわかる）をうつす。行列式 ad − bc は面積の倍率（負なら裏返し）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const c30 = Math.cos(Math.PI / 6), s30 = Math.sin(Math.PI / 6);
const PRE = { rot: [c30, -s30, s30, c30], ref: [1, 0, 0, -1], shear: [1, 1, 0, 1], scale: [2, 0, 0, 1.5], zero: [1, 2, 0.5, 1] };
const state = { m: [1, 1, 0, 1], pre: 'shear', grid: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -4, xmax: 4, ymin: -4, ymax: 4 });
const T = ([x, y]) => { const [a, b, c, d] = state.m; return [a * x + b * y, c * x + d * y]; };
const HOUSE = [[0.5, 0.5], [1.5, 0.5], [1.5, 1.3], [1, 1.9], [0.5, 1.3]];
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (state.grid && !hidden) for (let k = -4; k <= 4; k++) { plane.poly([T([k, -4]), T([k, 4])], { color: 'rgba(208,64,43,0.18)', width: 1 }); plane.poly([T([-4, k]), T([4, k])], { color: 'rgba(208,64,43,0.18)', width: 1 }); }
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  plane.poly(sq, { close: true, fill: 'rgba(31,122,209,0.12)', color: COLORS.main, width: 2 });
  plane.poly(HOUSE, { close: true, color: COLORS.main, width: 1.5 });
  if (!hidden) {
    plane.poly(sq.map(T), { close: true, fill: 'rgba(208,64,43,0.18)', color: COLORS.red, width: 2.5 });
    plane.poly(HOUSE.map(T), { close: true, fill: 'rgba(226,112,58,0.25)', color: COLORS.warm, width: 2 });
    const [e1, e2] = [T([1, 0]), T([0, 1])];
    plane.vector(0, 0, e1[0], e1[1], { color: COLORS.second, width: 3 }); plane.vector(0, 0, e2[0], e2[1], { color: COLORS.third, width: 3 });
    plane.text(`(${fmt(e1[0], 2)}, ${fmt(e1[1], 2)})`, e1[0], e1[1], { dx: 6, size: 12, bold: true, color: COLORS.second });
    plane.text(`(${fmt(e2[0], 2)}, ${fmt(e2[1], 2)})`, e2[0], e2[1], { dx: 6, size: 12, bold: true, color: COLORS.third });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', [a, b, c, d] = state.m, det = a * d - b * c;
  document.querySelectorAll('#preSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.p === state.pre));
  ['a', 'b', 'c', 'd'].forEach((k, i) => { $(`${k}R`).value = state.m[i]; $(`${k}V`).textContent = fmt(state.m[i], 2); $(`${k}R`).disabled = lesson.lock; });
  $('gridChk').checked = state.grid;
  $('calc').innerHTML = `(1, 0) → (${fmt(a, 2)}, ${fmt(c, 2)})、(0, 1) → (${fmt(b, 2)}, ${fmt(d, 2)})<br>行列式 ad − bc ＝ ${fmt(a, 2)}×${fmt(d, 2)} − ${fmt(b, 2)}×${fmt(c, 2)} ＝ <b></b><br>面積の倍率：<span></span>${Math.abs(det) > 1e-9 ? `<br>逆行列：(1/${fmt(det, 3)}) ( ${fmt(d, 2)} ${fmt(-b, 2)} ／ ${fmt(-c, 2)} ${fmt(a, 2)} )` : ''}`;
  hideable($('calc').querySelector('b'), fmt(det, 4), hidden);
  hideable($('calc').querySelector('span'), Math.abs(det) < 1e-9 ? '0（直線か点につぶれる、逆行列なし）' : `${fmt(Math.abs(det), 4)} 倍${det < 0 ? '（裏返る）' : ''}`, hidden);
  redraw();
}
document.querySelectorAll('#preSeg button').forEach((bt) => bt.addEventListener('click', () => { state.pre = bt.dataset.p; state.m = PRE[state.pre].slice(); update(); }));
['a', 'b', 'c', 'd'].forEach((k, i) => $(`${k}R`).addEventListener('input', (e) => { state.m[i] = Number(e.target.value); state.pre = ''; update(); }));
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('matrix-transform', (v, { entered }) => {
  if (entered && PRE[v.preset]) { state.pre = v.preset; state.m = PRE[v.preset].slice(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

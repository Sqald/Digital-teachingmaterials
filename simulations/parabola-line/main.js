'use strict';

/*
 * 放物線と直線（中3 C(1) 関数 y＝ax²）
 * y ＝ ax² 上の2点 A・B（x 座標 p・q）を通る直線の式（傾き a(p＋q)、切片 −apq）と、△OAB の面積を求める。
 * y 軸で2つの三角形に分けると、面積 ＝ ½ × 切片 × (q − p)。
 * 原点と AB の中点を通る直線は面積を2等分し、O を通り AB に平行な直線と放物線の交点 P では △PAB ＝ △OAB（等積変形）。
 */

const { Plane, hideable, COLORS, fmt, fracHTML, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 0.5, p: -2, q: 4, split: true, half: false, eq: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -7, xmax: 7, ymin: -2, ymax: 10 });
const fr = (v) => fracHTML(Math.round(v * 1e6) / 1e6, 8);

function calc() {
  const { a, p, q } = state;
  const A = { x: p, y: a * p * p }, B = { x: q, y: a * q * q }, m = a * (p + q), n = -a * p * q;
  const S = 0.5 * n * (q - p), M = { x: (p + q) / 2, y: (A.y + B.y) / 2 }, P = { x: p + q, y: a * (p + q) ** 2 };
  return { A, B, m, n, S, M, P };
}

function draw() {
  const c = calc(), { A, B, M, P } = c, hidden = lesson.answer !== 'show';
  const top = Math.max(A.y, B.y, state.eq ? P.y : 0) * 1.12 + 1;
  plane.setView({ xmin: -7, xmax: 7, ymin: -Math.max(1.5, top * 0.12), ymax: top });
  plane.begin(); plane.grid(); plane.axes();
  plane.poly([[0, 0], [A.x, A.y], [B.x, B.y]], { close: true, fill: 'rgba(226,112,58,0.2)' });
  if (state.split) {
    plane.poly([[0, 0], [A.x, A.y], [0, c.n]], { close: true, fill: 'rgba(31,122,209,0.18)' });
    plane.segment(0, 0, 0, c.n, { color: COLORS.main, width: 3 });
  }
  plane.func((x) => state.a * x * x, { color: COLORS.main });
  plane.line(A.x, A.y, B.x, B.y, { color: COLORS.red, width: 2.5 });
  plane.segment(0, 0, A.x, A.y, { color: COLORS.ink, width: 2 });
  plane.segment(0, 0, B.x, B.y, { color: COLORS.ink, width: 2 });
  if (state.half) {
    plane.line(0, 0, M.x, M.y, { color: COLORS.third, width: 2, dash: [7, 5] });
    plane.point(M.x, M.y, { r: 5, color: COLORS.third, label: hidden ? "M" : `M(${fmt(M.x, 2)}, ${fmt(M.y, 2)})`, dx: 8, dy: 18 });
  }
  if (state.eq) {
    plane.line(0, 0, 1, c.m, { color: COLORS.second, width: 1.8, dash: [6, 5] });
    plane.poly([[P.x, P.y], [A.x, A.y], [B.x, B.y]], { close: true, fill: 'rgba(35,136,91,0.18)', color: COLORS.second, width: 1.5 });
    plane.point(P.x, P.y, { r: 6, color: COLORS.second, label: hidden ? 'P' : `P(${fmt(P.x, 2)}, ${fmt(P.y, 2)})` });
  }
  plane.point(A.x, A.y, { r: 6, color: COLORS.red, label: hidden ? 'A' : `A(${fmt(A.x, 2)}, ${fmt(A.y, 2)})`, align: 'right', dx: -10 });
  plane.point(B.x, B.y, { r: 6, color: COLORS.red, label: hidden ? 'B' : `B(${fmt(B.x, 2)}, ${fmt(B.y, 2)})` });
  plane.point(0, c.n, { r: 5, color: COLORS.main, label: hidden ? 'C' : `C(0, ${fmt(c.n, 2)})`, dx: 8, dy: 18 });
}
const redraw = redrawer(draw);

function update() {
  const c = calc(), { a, p, q } = state, hidden = lesson.answer !== 'show';
  for (const k of ['a', 'p', 'q']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  $('splitChk').checked = state.split; $('halfChk').checked = state.half; $('eqChk').checked = state.eq;
  $('eq').innerHTML = `<i>y</i> ＝ ${fr(a)}<i>x</i><sup>2</sup>　と　直線 AB`;
  const lines = [
    `A(${fmt(p, 2)}, ${fmt(c.A.y, 3)})、B(${fmt(q, 2)}, ${fmt(c.B.y, 3)})`,
    `傾き ＝ (${fmt(c.B.y, 3)} − ${fmt(c.A.y, 3)}) ÷ (${fmt(q, 2)} − (${fmt(p, 2)})) ＝ ${fmt(c.m, 3)}　〔＝ a(p＋q)〕`,
    `直線 AB：y ＝ ${fmt(c.m, 3)}x ＋ ${fmt(c.n, 3)}　〔切片 ＝ −apq〕`,
    `△OAB ＝ △OAC ＋ △OBC ＝ ½ × ${fmt(c.n, 3)} × ${fmt(-p, 2)} ＋ ½ × ${fmt(c.n, 3)} × ${fmt(q, 2)}`,
  ];
  let extra = '';
  if (state.half) extra += `<br>2等分する直線：O と AB の中点 M を通る → y ＝ <b class="x"></b>`;
  if (state.eq) extra += `<br>O を通り AB に平行な直線 y ＝ ${fmt(c.m, 3)}x と放物線の交点 P の x 座標：<b class="x"></b>`;
  $('calc').innerHTML = lines.map(() => '<span class="ln"></span>').join('<br>') + '<br>面積 ＝ <b class="s"></b>' + extra;
  $('calc').querySelectorAll('.ln').forEach((s, i) => hideable(s, lines[i], hidden && i > 0));
  hideable($('calc').querySelector('b.s'), fmt(c.S, 3), hidden);
  const xs = [...$('calc').querySelectorAll('b.x')];
  let i = 0;
  if (state.half) hideable(xs[i++], `${fmt(c.M.y / c.M.x, 3)}x`, hidden);
  if (state.eq) hideable(xs[i++], `${fmt(c.P.x, 2)}（ax² ＝ ${fmt(c.m, 3)}x を解く）`, hidden);
  redraw();
}
for (const k of ['a', 'p', 'q']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
for (const [id, k] of [['splitChk', 'split'], ['halfChk', 'half'], ['eqChk', 'eq']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('parabola-line', (v, { entered }) => {
  if (entered) {
    for (const k of ['a', 'p', 'q']) { const n = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(n)) state[k] = n; }
    if (v.extra) { state.half = v.extra === 'half'; state.eq = v.extra === 'eq'; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 散布図と回帰直線（数Ⅰ (4) データの分析・発展／情報Ⅰ）
 * 回帰直線 y ＝ a x ＋ b：a ＝ s_xy ÷ s_x²、b ＝ ȳ − a x̄（最小二乗法）。相関係数 r ＝ s_xy ÷ (s_x s_y)。
 * S（残差の 2 乗の和）＝ Σ (yᵢ − (a xᵢ ＋ b))²。図の正方形は残差を 1 辺とする（たてと横の目もりの比を考えて正方形に見えるようにかく）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SETS = {
  hw: { x: '身長（cm）', y: '体重（kg）', view: [140, 185, 30, 80], pts: [[150, 42], [155, 48], [158, 45], [160, 52], [163, 50], [165, 57], [168, 55], [170, 62], [172, 60], [175, 66], [178, 63], [180, 70]] },
  temp: { x: '最高気温（℃）', y: '売れた数（本）', view: [15, 38, 0, 260], pts: [[18, 40], [20, 62], [22, 70], [24, 95], [26, 100], [27, 130], [29, 140], [30, 170], [32, 175], [33, 210], [35, 220]] },
  neg: { x: '勉強時間（時間）', y: 'ゲーム時間（時間）', view: [0, 6, 0, 6], pts: [[0.5, 4.5], [1, 4], [1.2, 4.6], [2, 3.2], [2.5, 3.5], [3, 2.4], [3.4, 2.8], [4, 1.6], [4.5, 1.8], [5, 0.8]] },
  none: { x: 'x', y: 'y', view: [0, 10, 0, 10], pts: [[1, 6], [2, 2], [3, 8], [4, 4], [5, 7], [6, 3], [7, 6], [8, 2], [9, 5], [2.5, 5], [6.5, 8]] },
};
const state = { set: 'hw', pts: [], A: null, B: null, sq: true, best: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { l: 52, r: 14, t: 12, b: 40 } });

function stats(pts) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const [x, y] of pts) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
  sxx /= n; syy /= n; sxy /= n;
  const a = sxy / sxx, b = my - a * mx;
  return { n, mx, my, sxx, syy, sxy, a, b, r: sxy / Math.sqrt(sxx * syy) };
}
const lineOf = (P, Q) => { const a = (Q.y - P.y) / (Q.x - P.x || 1e-9); return { a, b: P.y - a * P.x }; };
const S = (pts, a, b) => pts.reduce((s, [x, y]) => s + (y - (a * x + b)) ** 2, 0);
function load(k) {
  state.set = k; state.pts = SETS[k].pts.map((p) => p.slice());
  const [x0, x1, y0, y1] = SETS[k].view;
  state.A = { x: x0 + (x1 - x0) * 0.15, y: y0 + (y1 - y0) * 0.5 }; state.B = { x: x0 + (x1 - x0) * 0.85, y: y0 + (y1 - y0) * 0.5 };
}
const snapTo = (v, lo, hi) => { const st = Plot.niceStep(hi - lo, 40); return Math.round(v / st) * st; };
function handles() {
  const [x0, x1, y0, y1] = SETS[state.set].view;
  const hs = state.pts.map((p, i) => ({ get: () => ({ x: p[0], y: p[1] }), set: (x, y) => { if (lesson.lock) return; state.pts[i] = [Math.max(x0, Math.min(x1, snapTo(x, x0, x1))), Math.max(y0, Math.min(y1, snapTo(y, y0, y1)))]; update(); } }));
  hs.push({ get: () => state.A, set: (x, y) => { state.A = { x: Math.max(x0, Math.min(x1, x)), y }; update(); } }, { get: () => state.B, set: (x, y) => { state.B = { x: Math.max(x0, Math.min(x1, x)), y }; update(); } });
  return hs;
}
let dragHandles = [];
draggable(plane, { get length() { return dragHandles.length; }, [Symbol.iterator]: function* () { yield* dragHandles; } }, () => {});

function draw() {
  const D = SETS[state.set], [x0, x1, y0, y1] = D.view, st = stats(state.pts), u = lineOf(state.A, state.B), hidden = lesson.answer !== 'show';
  plane.setView({ xmin: x0, xmax: x1, ymin: y0, ymax: y1 });
  plane.begin(); plane.grid(); plane.axes({ ox: x0, oy: y0 });
  const { ctx } = plane;
  ctx.save(); ctx.font = `12px ${Plot.FONT}`; ctx.fillStyle = COLORS.soft; ctx.textAlign = 'center'; ctx.fillText(D.x, plane.X((x0 + x1) / 2), plane.h - 6); ctx.restore();
  plane.text(D.y, x0, y1, { dx: 4, dy: 8, size: 12, color: COLORS.soft });
  if (state.sq) for (const [x, y] of state.pts) {
    const yl = u.a * x + u.b, d = y - yl, px = Math.abs(plane.Y(y) - plane.Y(yl));
    const w = px / plane.sx * (d >= 0 ? 1 : 1);
    plane.rect(x, yl, x + (x < (x0 + x1) / 2 ? w : -w), y, { fill: 'rgba(226,112,58,0.18)', stroke: 'rgba(226,112,58,0.6)', width: 1 });
  }
  plane.line(state.A.x, state.A.y, state.B.x, state.B.y, { color: COLORS.warm, width: 2.5 });
  if (state.best && !hidden) { plane.func((x) => st.a * x + st.b, { color: COLORS.second, width: 3 }); plane.point(st.mx, st.my, { r: 5, color: COLORS.second, label: '(x̄, ȳ)' }); }
  for (const [x, y] of state.pts) plane.point(x, y, { r: 6, color: COLORS.main });
  for (const P of [state.A, state.B]) { ctx.save(); ctx.fillStyle = COLORS.warm; ctx.translate(plane.X(P.x), plane.Y(P.y)); ctx.rotate(Math.PI / 4); ctx.fillRect(-6, -6, 12, 12); ctx.restore(); }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', st = stats(state.pts), u = lineOf(state.A, state.B);
  dragHandles = handles();
  document.querySelectorAll('#dataSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.set); b.disabled = lesson.lock && b.dataset.k !== state.set; });
  $('sqChk').checked = state.sq; $('bestChk').checked = state.best;
  $('addBtn').disabled = $('delBtn').disabled = lesson.lock;
  const Su = S(state.pts, u.a, u.b), Sb = S(state.pts, st.a, st.b);
  $('calc').innerHTML = `点の数 n ＝ ${st.n}、x̄ ＝ ${fmt(st.mx, 2)}、ȳ ＝ ${fmt(st.my, 2)}<br>自分の直線：y ＝ ${fmt(u.a, 3)}x ${u.b >= 0 ? '＋' : '−'} ${fmt(Math.abs(u.b), 2)}<br>自分の直線の S ＝ <b style="color:#b4471a">${fmt(Su, 2)}</b><br>回帰直線：<b></b><br>回帰直線の S ＝ <span></span><br>相関係数 r ＝ s<sub>xy</sub> ÷ (s<sub>x</sub> s<sub>y</sub>) ＝ ${fmt(st.sxy, 2)} ÷ (${fmt(Math.sqrt(st.sxx), 2)} × ${fmt(Math.sqrt(st.syy), 2)}) ＝ <i></i>`;
  const bs = $('calc').querySelectorAll('b:not([style]), span, i');
  hideable(bs[0], `y ＝ ${fmt(st.a, 3)}x ${st.b >= 0 ? '＋' : '−'} ${fmt(Math.abs(st.b), 2)}（a ＝ ${fmt(st.sxy, 2)} ÷ ${fmt(st.sxx, 2)}）`, hidden);
  hideable(bs[1], `${fmt(Sb, 2)}${Su <= Sb * 1.02 ? '　← 自分の直線とほぼ同じ！' : ''}`, hidden);
  hideable(bs[2], fmt(st.r, 3), hidden);
  redraw();
}
document.querySelectorAll('#dataSeg button').forEach((b) => b.addEventListener('click', () => { load(b.dataset.k); update(); }));
$('sqChk').addEventListener('change', (e) => { state.sq = e.target.checked; update(); });
$('bestChk').addEventListener('change', (e) => { state.best = e.target.checked; update(); });
$('addBtn').addEventListener('click', () => { const st = stats(state.pts), [x0, x1, y0, y1] = SETS[state.set].view, x = x0 + Math.random() * (x1 - x0), noise = (Math.random() - 0.5) * (y1 - y0) * 0.3; state.pts.push([snapTo(x, x0, x1), Math.max(y0, Math.min(y1, snapTo(st.a * x + st.b + noise, y0, y1)))]); update(); });
$('delBtn').addEventListener('click', () => { if (state.pts.length > 3) state.pts.pop(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
load('hw'); update();

window.Steps.init('regression-line', (v, { entered }) => {
  if (entered) {
    if (v.data && SETS[v.data]) load(v.data);
    state.best = !!v.best;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

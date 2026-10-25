'use strict';

/*
 * チェバの定理・メネラウスの定理（数A (3) 図形の性質）
 * チェバ：直線 AP・BP・CP と対辺 BC・CA・AB（の延長）の交点 D・E・F。メネラウス：直線 ℓ（2 点 L₁・L₂ を通る）と各辺（の延長）の交点。
 * どちらも (BD/DC)(CE/EA)(AF/FB) ＝ 1（長さの比。向きは考えない）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { mode: 'ceva', A: { x: 1, y: 6 }, B: { x: -3, y: 0 }, C: { x: 6, y: 0 }, P: { x: 1.5, y: 2.2 }, L1: { x: -4, y: 4.5 }, L2: { x: 8, y: -1.2 } };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 10, ymin: -3, ymax: 8 });
const snap = (p) => ({ x: Math.round(p.x * 4) / 4, y: Math.round(p.y * 4) / 4 });
draggable(plane, ['A', 'B', 'C', 'P', 'L1', 'L2'].map((k) => ({ get: () => state[k], set: (x, y) => { if (lesson.lock && k !== 'P' && k !== 'L1' && k !== 'L2') return; state[k] = snap({ x, y }); update(); }, enabled: () => (k === 'P' ? state.mode === 'ceva' : k.startsWith('L') ? state.mode === 'mene' : true) })), () => {});
function points() {
  const { A, B, C } = state;
  if (state.mode === 'ceva') { const P = state.P; return { D: G.intersect(A, P, B, C), E: G.intersect(B, P, C, A), F: G.intersect(C, P, A, B) }; }
  const { L1, L2 } = state; return { D: G.intersect(L1, L2, B, C), E: G.intersect(L1, L2, C, A), F: G.intersect(L1, L2, A, B) };
}
function ratios(p) {
  const { A, B, C } = state;
  if (!p.D || !p.E || !p.F) return null;
  return [[G.dist(B, p.D), G.dist(p.D, C), 'BD', 'DC'], [G.dist(C, p.E), G.dist(p.E, A), 'CE', 'EA'], [G.dist(A, p.F), G.dist(p.F, B), 'AF', 'FB']];
}
function draw() {
  const { A, B, C } = state, p = points(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  // 辺の延長（点線）
  for (const [X, Y] of [[B, C], [C, A], [A, B]]) plane.line(X.x, X.y, Y.x, Y.y, { color: 'rgba(91,102,114,0.35)', width: 1, dash: [4, 4] });
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.08)', color: COLORS.ink, width: 2.5 });
  const cols = [COLORS.red, COLORS.second, COLORS.third];
  if (p.D && p.E && p.F) {
    if (state.mode === 'ceva') { for (const [V, Q] of [[A, p.D], [B, p.E], [C, p.F]]) plane.segment(V.x, V.y, Q.x, Q.y, { color: COLORS.warm, width: 2 }); plane.point(state.P.x, state.P.y, { r: 6, color: COLORS.warm, label: 'P' }); }
    else { plane.line(state.L1.x, state.L1.y, state.L2.x, state.L2.y, { color: COLORS.warm, width: 2.5 }); plane.point(state.L1.x, state.L1.y, { r: 5, color: COLORS.warm }); plane.point(state.L2.x, state.L2.y, { r: 5, color: COLORS.warm, label: 'ℓ' }); }
    // 比の線分（色分け）
    [[B, p.D, C], [C, p.E, A], [A, p.F, B]].forEach(([X, Q, Y], i) => { plane.segment(X.x, X.y, Q.x, Q.y, { color: cols[i], width: 5 }); plane.segment(Q.x, Q.y, Y.x, Y.y, { color: cols[i], width: 2.5, dash: [8, 4] }); });
    for (const [n, Q] of [['D', p.D], ['E', p.E], ['F', p.F]]) plane.point(Q.x, Q.y, { r: 5, color: COLORS.ink, label: n });
  }
  const cen = G.centroid(A, B, C);
  for (const [n, V] of [['A', A], ['B', B], ['C', C]]) { plane.point(V.x, V.y, { r: 6, color: COLORS.ink }); G.vertexLabel(plane, n, V, cen); }
  void hidden;
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', r = ratios(points());
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('note').textContent = state.mode === 'ceva' ? '頂点 A・B・C と点 P をドラッグできます（P を三角形の外に出してもよい）。' : '頂点 A・B・C と直線 ℓ の 2 点をドラッグできます。';
  if (!r) { $('calc').textContent = '交点ができません（平行になっています）'; redraw(); return; }
  const prod = r.reduce((s, [a, b]) => s * (a / b), 1);
  $('calc').innerHTML = r.map(([a, b, n1, n2], i) => `<span style="color:${[COLORS.red, COLORS.second, COLORS.third][i]}">${n1}/${n2} ＝ ${fmt(a, 2)} / ${fmt(b, 2)} ＝ ${fmt(a / b, 3)}</span>`).join('<br>') + `<br>(BD/DC)(CE/EA)(AF/FB) ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${r.map(([a, b]) => fmt(a / b, 3)).join(' × ')} ＝ ${fmt(prod, 4)}`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ceva-menelaus', (v, { entered }) => {
  if (entered && (v.mode === 'ceva' || v.mode === 'mene')) state.mode = v.mode;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

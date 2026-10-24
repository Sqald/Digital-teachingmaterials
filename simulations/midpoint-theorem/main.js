'use strict';

/*
 * 中点連結定理（中3 B(1) 図形と相似）
 * 三角形の2辺の中点 M・N を結ぶと、MN ∥ BC、MN ＝ ½BC。頂点を動かしてもいつも成り立つ。
 * △AMN ∽ △ABC（相似比 1：2）で説明できる。
 * 四角形の4辺の中点を結ぶと、どんな四角形でも平行四辺形になる（対角線の長さが等しいとひし形、垂直だと長方形）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'tri', T: [{ x: -1, y: 4 }, { x: -4, y: -2.5 }, { x: 4.5, y: -2.5 }], Q: [{ x: -3.5, y: 3 }, { x: -4.5, y: -2.5 }, { x: 4, y: -3 }, { x: 2.5, y: 3.5 }], sim: false, diag: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4.5, ymax: 5 });
const sn = (v) => Math.max(-6.5, Math.min(6.5, Math.round(v * 4) / 4));
const pts = () => (state.mode === 'tri' ? state.T : state.Q);

draggable(plane, [0, 1, 2, 3].map((i) => ({
  get: () => pts()[i] || { x: 1e9, y: 1e9 },
  set: (x, y) => { if (lesson.lock || !pts()[i]) return; pts()[i] = { x: sn(x), y: sn(y) }; update(); },
  enabled: () => i < pts().length,
})), () => {});

function parMark(P, Q, n, color) {
  const { ctx } = plane;
  const X1 = plane.X(P.x), Y1 = plane.Y(P.y), X2 = plane.X(Q.x), Y2 = plane.Y(Q.y);
  const L = Math.hypot(X2 - X1, Y2 - Y1) || 1, ux = (X2 - X1) / L, uy = (Y2 - Y1) / L;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.2;
  for (let i = 0; i < n; i++) {
    const mx = (X1 + X2) / 2 + ux * (i - (n - 1) / 2) * 7, my = (Y1 + Y2) / 2 + uy * (i - (n - 1) / 2) * 7;
    ctx.beginPath(); ctx.moveTo(mx - ux * 6 - uy * 6, my - uy * 6 + ux * 6); ctx.lineTo(mx, my); ctx.lineTo(mx - ux * 6 + uy * 6, my - uy * 6 - ux * 6); ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  if (state.mode === 'tri') {
    const [A, B, C] = state.T, M = G.mid(A, B), N = G.mid(A, C), cen = G.centroid(A, B, C);
    if (state.sim) {
      plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.1)' });
      plane.poly([[A.x, A.y], [M.x, M.y], [N.x, N.y]], { close: true, fill: 'rgba(226,112,58,0.28)' });
    }
    plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, color: COLORS.ink, width: 2.5 });
    plane.segment(M.x, M.y, N.x, N.y, { color: COLORS.red, width: 3.5 });
    plane.segment(B.x, B.y, C.x, C.y, { color: COLORS.main, width: 3.5 });
    G.ticks(plane, A, M, 1); G.ticks(plane, M, B, 1); G.ticks(plane, A, N, 2); G.ticks(plane, N, C, 2);
    if (!hidden) {
      parMark(M, N, 1, COLORS.red); parMark(B, C, 1, COLORS.main);
      G.angleMark(plane, A, M, N, { r: 20, color: COLORS.second, label: `${fmt(G.angleAt(A, M, N), 1)}°`, size: 12 });
      G.angleMark(plane, A, B, C, { r: 20, color: COLORS.second, label: `${fmt(G.angleAt(A, B, C), 1)}°`, size: 12 });
      G.edgeLabel(plane, fmt(G.dist(M, N), 2), M, N, cen, { color: COLORS.red, bold: true, gap: -16 });
    }
    G.edgeLabel(plane, fmt(G.dist(B, C), 2), B, C, cen, { color: COLORS.main, bold: true });
    for (const [n, p] of [['A', A], ['B', B], ['C', C]]) { plane.point(p.x, p.y, { r: 6, color: COLORS.ink, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, cen); }
    for (const [n, p] of [['M', M], ['N', N]]) { plane.point(p.x, p.y, { r: 4, color: COLORS.red }); G.vertexLabel(plane, n, p, cen); }
  } else {
    const [A, B, C, D] = state.Q, P = G.mid(A, B), Q = G.mid(B, C), R = G.mid(C, D), S = G.mid(D, A);
    const cen = { x: (A.x + B.x + C.x + D.x) / 4, y: (A.y + B.y + C.y + D.y) / 4 };
    plane.poly([A, B, C, D].map((p) => [p.x, p.y]), { close: true, color: COLORS.ink, width: 2.5 });
    if (state.diag) {
      plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.main, width: 1.8, dash: [7, 5] });
      plane.segment(B.x, B.y, D.x, D.y, { color: COLORS.third, width: 1.8, dash: [7, 5] });
    }
    if (state.sim) {
      plane.poly([[B.x, B.y], [P.x, P.y], [Q.x, Q.y]], { close: true, fill: 'rgba(31,122,209,0.2)' });
      plane.poly([[D.x, D.y], [R.x, R.y], [S.x, S.y]], { close: true, fill: 'rgba(31,122,209,0.2)' });
    }
    plane.poly([P, Q, R, S].map((p) => [p.x, p.y]), { close: true, fill: !hidden ? 'rgba(35,136,91,0.14)' : null, color: COLORS.red, width: 3 });
    if (!hidden) {
      parMark(P, Q, 1, COLORS.main); parMark(S, R, 1, COLORS.main); parMark(Q, R, 2, COLORS.third); parMark(P, S, 2, COLORS.third);
      if (state.diag) { parMark(A, C, 1, COLORS.main); parMark(B, D, 2, COLORS.third); }
    }
    [[A, P], [P, B], [B, Q], [Q, C], [C, R], [R, D], [D, S], [S, A]].forEach(([u, v], i) => G.ticks(plane, u, v, (i >> 1) + 1, { color: COLORS.soft, width: 1.5 }));
    [['A', A], ['B', B], ['C', C], ['D', D]].forEach(([n, p]) => { plane.point(p.x, p.y, { r: 6, color: COLORS.ink, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, cen); });
    [['P', P], ['Q', Q], ['R', R], ['S', S]].forEach(([n, p]) => { plane.point(p.x, p.y, { r: 4, color: COLORS.red }); G.vertexLabel(plane, n, p, cen, { color: COLORS.red }); });
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', tri = state.mode === 'tri';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('simChk').checked = state.sim; $('diagChk').checked = state.diag; $('diagRow').hidden = tri;
  $('simChk').parentElement.lastChild.textContent = tri ? ' 相似な三角形をぬる' : ' 中点連結定理を使う三角形をぬる';
  if (tri) {
    const [A, B, C] = state.T, M = G.mid(A, B), N = G.mid(A, C);
    const mn = G.dist(M, N), bc = G.dist(B, C);
    $('meas').innerHTML = `AM ＝ MB ＝ ${fmt(G.dist(A, M), 2)}、AN ＝ NC ＝ ${fmt(G.dist(A, N), 2)}<br>BC ＝ ${fmt(bc, 2)}　MN ＝ <b></b><br>MN ÷ BC ＝ <b></b><br>∠AMN ＝ <b></b>、∠ABC ＝ <b></b>`;
    const bs = $('meas').querySelectorAll('b');
    hideable(bs[0], fmt(mn, 2), hidden); hideable(bs[1], fmt(mn / bc, 3), hidden);
    hideable(bs[2], `${fmt(G.angleAt(A, M, N), 1)}°`, hidden); hideable(bs[3], `${fmt(G.angleAt(A, B, C), 1)}°`, hidden);
    $('thLabel').textContent = '中点連結定理';
    $('theorem').innerHTML = '△ABC の辺 AB・AC の中点を M・N とすると<br><b></b><br><small>（理由）AM：AB ＝ AN：AC ＝ 1：2、∠A は共通 → △AMN ∽ △ABC（相似比 1：2）</small>';
    hideable($('theorem').querySelector('b'), 'MN ∥ BC、MN ＝ ½BC', hidden);
  } else {
    const [A, B, C, D] = state.Q, P = G.mid(A, B), Q = G.mid(B, C), R = G.mid(C, D), S = G.mid(D, A);
    const ac = G.dist(A, C), bd = G.dist(B, D);
    $('meas').innerHTML = `AC ＝ ${fmt(ac, 2)}　BD ＝ ${fmt(bd, 2)}<br>PQ ＝ <b></b>　SR ＝ <b></b><br>QR ＝ <b></b>　PS ＝ <b></b><br>∠SPQ ＝ <b></b>`;
    const bs = $('meas').querySelectorAll('b');
    [G.dist(P, Q), G.dist(S, R), G.dist(Q, R), G.dist(P, S)].forEach((v, i) => hideable(bs[i], fmt(v, 2), hidden));
    hideable(bs[4], `${fmt(G.angleAt(S, P, Q), 1)}°`, hidden);
    const rh = Math.abs(ac - bd) < 1e-6, re = Math.abs(G.dot(G.sub(C, A), G.sub(D, B))) < 1e-6;
    $('thLabel').textContent = '4辺の中点を結んだ四角形 PQRS';
    $('theorem').innerHTML = '<b></b><br><small>△BAC で中点連結定理より PQ ∥ AC、PQ ＝ ½AC。△DAC でも SR ∥ AC、SR ＝ ½AC。<br>だから PQ ∥ SR、PQ ＝ SR（1組の対辺が平行で長さが等しい）</small>';
    hideable($('theorem').querySelector('b'), `いつも平行四辺形${rh && re ? '（対角線が等しく垂直なので正方形）' : rh ? '（対角線 AC＝BD なのでひし形）' : re ? '（対角線が垂直なので長方形）' : ''}`, hidden);
  }
  redraw();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('simChk').addEventListener('change', (e) => { state.sim = e.target.checked; update(); });
$('diagChk').addEventListener('change', (e) => { state.diag = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('midpoint-theorem', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.sim === 'on') state.sim = true; else if (v.sim === 'off') state.sim = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

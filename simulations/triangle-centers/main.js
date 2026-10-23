'use strict';

/*
 * 三角形の外心・内心・重心・垂心（数学A (1) 図形の性質）
 * 外心：3辺の垂直二等分線の交点。3頂点から等しい距離（外接円の中心）。
 * 内心：3つの角の二等分線の交点。3辺から等しい距離（内接円の中心）。
 * 重心：3本の中線の交点。中線を 2 : 1 に分ける。
 * 垂心：3頂点から対辺（の延長）にひいた垂線の交点。
 * オイラー線：外心 O・重心 G・垂心 H は一直線上にあり、OG : GH ＝ 1 : 2。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { c: 'O', A: { x: -1, y: 3 }, B: { x: -3.6, y: -2 }, C: { x: 3.6, y: -2 }, lines: true, euler: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -6, ymax: 6 });
const COL = { O: COLORS.third, I: COLORS.second, G: COLORS.warm, H: COLORS.red };
const NAME = { O: '外心', I: '内心', G: '重心', H: '垂心' };
const DEF = {
  O: '3辺の垂直二等分線の交点。3つの頂点から等しい距離にあり、外接円の中心になる。',
  I: '3つの内角の二等分線の交点。3つの辺から等しい距離にあり、内接円の中心になる。',
  G: '3本の中線（頂点と向かい合う辺の中点を結ぶ線）の交点。それぞれの中線を頂点から 2 : 1 に分ける。',
  H: '3つの頂点から向かい合う辺（またはその延長）にひいた垂線の交点。',
};

function centers() {
  const { A, B, C } = state;
  return { O: G.circumcenter(A, B, C), I: G.incenter(A, B, C), G: G.centroid(A, B, C), H: G.orthocenter(A, B, C) };
}

function draw() {
  plane.begin();
  const { A, B, C } = state;
  const P = centers();
  const col = COL[state.c];
  const V = [['A', A, B, C], ['B', B, C, A], ['C', C, A, B]];
  const g = G.centroid(A, B, C);
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.08)', color: COLORS.ink, width: 3 });
  if (state.lines) {
    if (state.c === 'O' && P.O) {
      const R = G.dist(P.O, A);
      plane.circle(P.O.x, P.O.y, R, { color: col, width: 2 });
      V.forEach(([, X, Y], i) => {
        const M = G.mid(X, Y);
        const d = G.sub(Y, X);
        plane.line(M.x, M.y, M.x - d.y, M.y + d.x, { color: col, width: 1.6, dash: [6, 4] });
        G.ticks(plane, X, M, i + 1, { color: col });
        G.ticks(plane, M, Y, i + 1, { color: col });
        G.angleMark(plane, X, M, P.O.x === M.x && P.O.y === M.y ? G.add(M, { x: -d.y, y: d.x }) : G.add(M, G.mul(G.unit({ x: -d.y, y: d.x }), 1)), { r: 10, color: col });
      });
    }
    if (state.c === 'I') {
      const I = P.I;
      const r = G.dist(I, G.foot(I, B, C));
      plane.circle(I.x, I.y, r, { color: col, width: 2 });
      V.forEach(([, X, Y, Z], i) => {
        const E = G.intersect(X, I, Y, Z);
        if (E) plane.segment(X.x, X.y, E.x, E.y, { color: col, width: 1.6, dash: [6, 4] });
        G.angleMark(plane, Y, X, I, { r: 22 + i * 4, color: col });
        G.angleMark(plane, I, X, Z, { r: 22 + i * 4, color: col });
        const F = G.foot(I, Y, Z);
        plane.segment(I.x, I.y, F.x, F.y, { color: col, width: 1.2 });
        G.angleMark(plane, I, F, Y, { r: 9, color: col });
      });
    }
    if (state.c === 'G') {
      V.forEach(([, X, Y, Z], i) => {
        const M = G.mid(Y, Z);
        plane.segment(X.x, X.y, M.x, M.y, { color: col, width: 1.8, dash: [6, 4] });
        G.ticks(plane, Y, M, i + 1, { color: col });
        G.ticks(plane, M, Z, i + 1, { color: col });
      });
      const M = G.mid(B, C);
      plane.text('2', (A.x + P.G.x) / 2, (A.y + P.G.y) / 2, { dx: 12, bold: true, color: col });
      plane.text('1', (P.G.x + M.x) / 2, (P.G.y + M.y) / 2, { dx: 12, bold: true, color: col });
    }
    if (state.c === 'H' && P.H) {
      V.forEach(([, X, Y, Z]) => {
        const F = G.foot(X, Y, Z);
        plane.line(X.x, X.y, F.x, F.y, { color: col, width: 1.6, dash: [6, 4] });
        // 足が辺の外なら辺をのばす
        const t = G.dot(G.sub(F, Y), G.sub(Z, Y)) / G.dot(G.sub(Z, Y), G.sub(Z, Y));
        if (t < 0 || t > 1) plane.segment(F.x, F.y, (t < 0 ? Y : Z).x, (t < 0 ? Y : Z).y, { color: COLORS.soft, width: 1.5, dash: [3, 4] });
        if (G.dist(X, F) > 0.05) G.angleMark(plane, X, F, G.dist(F, Y) > 0.05 ? Y : Z, { r: 10, color: col });
      });
    }
  }
  if (state.euler && P.O && P.H) {
    if (G.dist(P.O, P.H) > 0.05) plane.line(P.O.x, P.O.y, P.H.x, P.H.y, { color: COLORS.ink, width: 1.5 });
    for (const k of ['O', 'G', 'H']) plane.point(P[k].x, P[k].y, { r: 6, color: COL[k], label: k, labelColor: COL[k] });
  }
  const pc = P[state.c];
  if (pc) plane.point(pc.x, pc.y, { r: 8, color: col, halo: 'rgba(0,0,0,0.1)', label: state.c, labelColor: col });
  for (const [n, X] of [['A', A], ['B', B], ['C', C]]) {
    plane.point(X.x, X.y, { r: 7, color: COLORS.ink, halo: 'rgba(31,41,51,0.12)' });
    G.vertexLabel(plane, n, X, g, { gap: 20 });
  }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#centerSeg button').forEach((b) => b.classList.toggle('active', b.dataset.c === state.c));
  $('linesChk').checked = state.lines;
  $('eulerChk').checked = state.euler;
  $('defLabel').textContent = NAME[state.c];
  $('def').textContent = DEF[state.c];
  const { A, B, C } = state;
  const P = centers();
  const hidden = lesson.answer !== 'show';
  let html = '';
  const vals = [];
  if (state.c === 'O' && P.O) {
    html = `OA ＝ <b></b>　OB ＝ <b></b>　OC ＝ <b></b>`;
    vals.push(...[A, B, C].map((X) => fmt(G.dist(P.O, X), 2)));
  } else if (state.c === 'I') {
    html = '内心から3辺までの距離：<b></b>、<b></b>、<b></b>';
    vals.push(...[[B, C], [C, A], [A, B]].map(([X, Y]) => fmt(G.dist(P.I, G.foot(P.I, X, Y)), 2)));
  } else if (state.c === 'G') {
    const M = G.mid(B, C);
    html = `AG ＝ ${fmt(G.dist(A, P.G), 2)}　GM ＝ ${fmt(G.dist(P.G, M), 2)}（M は BC の中点）<br>AG : GM ＝ <b></b>`;
    vals.push(`${fmt(G.dist(A, P.G) / G.dist(P.G, M), 2)} : 1`);
  } else if (P.H) {
    const angs = [G.angleAt(B, A, C), G.angleAt(A, B, C), G.angleAt(A, C, B)];
    const kind = angs.some((a) => a > 90.05) ? '鈍角三角形：垂心は三角形の外' : angs.some((a) => Math.abs(a - 90) < 0.05) ? '直角三角形：垂心は直角の頂点' : '鋭角三角形：垂心は三角形の中';
    html = `${kind}<br>∠A ${fmt(angs[0], 0)}°　∠B ${fmt(angs[1], 0)}°　∠C ${fmt(angs[2], 0)}°`;
  }
  if (state.euler && P.O && P.H) {
    const og = G.dist(P.O, P.G), gh = G.dist(P.G, P.H);
    html += `<br>オイラー線：OG ＝ ${fmt(og, 2)}　GH ＝ ${fmt(gh, 2)}　OG : GH ＝ <b></b>`;
    vals.push(og > 1e-6 ? `1 : ${fmt(gh / og, 2)}` : '（O・G・H が1点に重なる：正三角形）');
  }
  $('readout').innerHTML = html;
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#centerSeg button').forEach((b) => b.addEventListener('click', () => { state.c = b.dataset.c; update(); }));
$('linesChk').addEventListener('change', (e) => { state.lines = e.target.checked; update(); });
$('eulerChk').addEventListener('change', (e) => { state.euler = e.target.checked; update(); });
$('obtuseBtn').addEventListener('click', () => { state.A = { x: -5, y: 1.5 }; state.B = { x: -3.6, y: -2 }; state.C = { x: 3.6, y: -2 }; update(); });
$('rightBtn').addEventListener('click', () => { state.A = { x: -3.6, y: 3 }; state.B = { x: -3.6, y: -2 }; state.C = { x: 3.6, y: -2 }; update(); });
const clamp = (x, y) => ({ x: Math.max(-6, Math.min(6, x)), y: Math.max(-5, Math.min(5, y)) });
draggable(plane, ['A', 'B', 'C'].map((k) => ({
  get: () => state[k],
  set: (x, y) => {
    const p = clamp(x, y);
    const others = ['A', 'B', 'C'].filter((o) => o !== k).map((o) => state[o]);
    if (Math.abs(G.cross(G.sub(others[0], p), G.sub(others[1], p))) > 1) state[k] = p;
  },
  enabled: () => !lesson.lock,
})), () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('triangle-centers', (v, { entered }) => {
  if (entered) {
    if (v.c) state.c = v.c;
    state.lines = v.lines !== false;
    state.euler = !!v.euler;
  }
  document.querySelectorAll('#centerSeg button').forEach((b) => { b.disabled = !!v.c && !!v.cLock && b.dataset.c !== v.c; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

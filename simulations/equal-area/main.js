'use strict';

/*
 * 等積変形（中2 B(2) 平行線と面積）
 * 底辺が同じで、頂点が底辺に平行な直線の上を動くとき、三角形の面積は変わらない。
 * これを使って、四角形を同じ面積の三角形になおしたり、折れ曲がった土地の境界線をまっすぐにしたりする。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const MODES = {
  tri: {
    task: '△ABC の頂点 A を、辺 BC に平行な直線の上で動かします。面積はどうなるかな？',
    name: '頂点 A', view: { xmin: -7, xmax: 7, ymin: -2.6, ymax: 3.6 }, t0: 0.375,
    B: { x: -3, y: -1.5 }, C: { x: 3, y: -1.5 },
    from: { x: -6, y: 2.5 }, to: { x: 6, y: 2.5 },
  },
  quad: {
    task: '四角形 ABCD と同じ面積の三角形をつくります。点 D を、対角線 AC に平行な直線の上で動かすと？',
    name: '点 D', view: { xmin: -5.6, xmax: 7.6, ymin: -2.8, ymax: 3.8 }, t0: 0,
    A: { x: -2, y: 3 }, B: { x: -4.5, y: -2 }, C: { x: 1.5, y: -2 }, D: { x: 4, y: 2 },
  },
  border: {
    task: 'A さんと B さんの土地の境界線が折れ曲がっています。面積を変えずに、T を通るまっすぐな境界線になおそう。',
    name: '点 P', view: { xmin: -5.6, xmax: 5.6, ymin: -3.6, ymax: 3.6 }, t0: 0,
    T: { x: -1, y: 3 }, P: { x: 2, y: 0 }, U: { x: 0, y: -3 },
  },
};
// 四角形：D を通り AC に平行な直線と、直線 BC の交点 E
MODES.quad.from = MODES.quad.D;
MODES.quad.to = G.intersect(MODES.quad.D, G.add(MODES.quad.D, G.sub(MODES.quad.C, MODES.quad.A)), MODES.quad.B, MODES.quad.C);
// 境界線：P を通り TU に平行な直線と、土地の下の辺の交点
MODES.border.from = MODES.border.P;
MODES.border.to = G.intersect(MODES.border.P, G.add(MODES.border.P, G.sub(MODES.border.U, MODES.border.T)), { x: -5, y: -3 }, { x: 5, y: -3 });

const state = { mode: 'tri', t: 0.375, aux: true, height: true, playing: false };
const lesson = { area: 'show' };

const plane = new Plane($('plane'), MODES.tri.view);
const md = () => MODES[state.mode];
const movingPoint = () => G.lerp(md().from, md().to, state.t);
const pts = (list) => list.map((p) => [p.x, p.y]);

function heightLine(P, A, B) {
  const F = G.foot(P, A, B);
  plane.segment(P.x, P.y, F.x, F.y, { color: COLORS.red, width: 2, dash: [5, 4] });
  // 直角のしるし
  const dirAB = G.unit(G.sub(B, A));
  const far = G.dist(F, A) > G.dist(F, B) ? A : B;
  G.angleMark(plane, P, F, G.add(F, G.mul(G.unit(G.sub(far, F)), 1)), { r: 14, color: COLORS.red });
  // 底辺の外に足がくるときは、底辺をのばす
  const t = G.dot(G.sub(F, A), dirAB) / G.dist(A, B);
  if (t < 0 || t > 1) plane.segment(F.x, F.y, (t < 0 ? A : B).x, (t < 0 ? A : B).y, { color: COLORS.soft, width: 1.5, dash: [3, 4] });
}

function draw() {
  plane.setView(md().view);
  plane.begin();
  plane.grid();
  const m = md();
  const M = movingPoint();
  if (state.mode === 'tri') {
    const { B, C } = m;
    const A0 = G.lerp(m.from, m.to, m.t0);
    if (state.t !== m.t0) plane.poly(pts([A0, B, C]), { close: true, color: COLORS.soft, width: 1.5, dash: [5, 5] });
    if (state.aux) plane.line(m.from.x, m.from.y, m.to.x, m.to.y, { color: COLORS.third, width: 1.8, dash: [8, 6] });
    plane.poly(pts([M, B, C]), { close: true, fill: 'rgba(31,122,209,0.2)', color: COLORS.main, width: 3 });
    if (state.height) heightLine(M, B, C);
    const g = G.centroid(M, B, C);
    G.vertexLabel(plane, 'B', B, g); G.vertexLabel(plane, 'C', C, g);
    plane.point(M.x, M.y, { r: 8, color: COLORS.main, halo: 'rgba(31,122,209,0.18)' });
    G.vertexLabel(plane, 'A', M, g, { gap: 20 });
  } else if (state.mode === 'quad') {
    const { A, B, C, D } = m;
    const E = m.to;
    if (state.aux) {
      plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.third, width: 2, dash: [6, 5] });
      plane.line(D.x, D.y, E.x, E.y, { color: COLORS.third, width: 1.8, dash: [8, 6] });
      plane.segment(C.x, C.y, E.x + 0.6, E.y, { color: COLORS.soft, width: 1.5, dash: [3, 4] });
      plane.point(E.x, E.y, { r: 4, color: COLORS.third });
      if (state.t < 0.97) plane.text('E', E.x, E.y, { dy: 16, align: 'center', bold: true, color: COLORS.third });
    }
    if (state.t > 0) plane.poly(pts([A, B, C, D]), { close: true, color: COLORS.soft, width: 1.5, dash: [5, 5] });
    plane.poly(pts([A, B, C, M]), { close: true, fill: 'rgba(31,122,209,0.14)', color: COLORS.main, width: 3 });
    plane.poly(pts([A, C, M]), { close: true, fill: 'rgba(226,112,58,0.28)' });
    if (state.height) heightLine(M, A, C);
    const g = G.centroid(A, B, C);
    G.vertexLabel(plane, 'A', A, g); G.vertexLabel(plane, 'B', B, g); G.vertexLabel(plane, 'C', C, { x: C.x, y: 1 });
    plane.point(M.x, M.y, { r: 8, color: COLORS.warm, halo: 'rgba(226,112,58,0.18)' });
    plane.text(state.t >= 0.97 ? 'E' : 'D', M.x, M.y, { dx: 16, dy: -12, bold: true, size: 16, color: COLORS.warm });
  } else {
    const { T, P, U } = m;
    const L = [{ x: -5, y: 3 }, T, M, U, { x: -5, y: -3 }];
    const R = [T, { x: 5, y: 3 }, { x: 5, y: -3 }, U, M];
    plane.poly(pts(L), { close: true, fill: 'rgba(31,122,209,0.2)' });
    plane.poly(pts(R), { close: true, fill: 'rgba(226,112,58,0.2)' });
    plane.poly(pts([T, M, U]), { close: true, fill: 'rgba(138,79,209,0.18)' });
    plane.rect(-5, -3, 5, 3, { stroke: COLORS.ink, width: 3 });
    if (state.t > 0) plane.poly(pts([T, P, U]), { color: COLORS.soft, width: 1.5, dash: [5, 5] });
    if (state.aux) {
      plane.segment(T.x, T.y, U.x, U.y, { color: COLORS.third, width: 2, dash: [6, 5] });
      plane.line(P.x, P.y, m.to.x, m.to.y, { color: COLORS.third, width: 1.8, dash: [8, 6] });
    }
    plane.poly(pts([T, M, U]), { color: COLORS.ink, width: 4 });
    if (state.height) heightLine(M, T, U);
    plane.text('A さんの土地', -3.2, 1.6, { align: 'center', bold: true, color: COLORS.main, size: 15 });
    plane.text('B さんの土地', 3.4, 1.6, { align: 'center', bold: true, color: COLORS.warm, size: 15 });
    plane.point(T.x, T.y, { r: 5, color: COLORS.ink });
    plane.point(U.x, U.y, { r: 5, color: COLORS.ink });
    plane.text('T', T.x, T.y, { dy: -14, align: 'center', bold: true, size: 16 });
    plane.text('U', U.x, U.y, { dy: 16, align: 'center', bold: true, size: 16 });
    plane.point(M.x, M.y, { r: 8, color: COLORS.third, halo: 'rgba(138,79,209,0.2)' });
    plane.text('P', M.x, M.y, { dx: 16, dy: -12, bold: true, size: 16, color: COLORS.third });
    plane.text('1目もり＝10 m', 5, -3, { dy: 16, align: 'right', size: 12, color: COLORS.soft });
  }
}
const redraw = redrawer(draw);

function update() {
  const m = md();
  const M = movingPoint();
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('task').textContent = m.task;
  $('tName').textContent = m.name;
  $('tRange').value = state.t;
  $('tVal').textContent = `${Math.round(state.t * 100)}%`;
  $('auxChk').checked = state.aux;
  $('heightChk').checked = state.height;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  const hidden = lesson.area !== 'show';
  let html = '';
  const vals = [];
  if (state.mode === 'tri') {
    const h = G.dist(M, G.foot(M, m.B, m.C));
    html = `底辺 BC ＝ ${fmt(G.dist(m.B, m.C), 1)} cm　高さ ＝ <b></b><br>△ABC の面積 ＝ <b></b>`;
    vals.push(`${fmt(h, 1)} cm`, `${fmt(G.area([M, m.B, m.C]), 1)} cm²`);
    $('hint').textContent = 'A をどこに動かしても、高さは変わらないね。';
  } else if (state.mode === 'quad') {
    html = `${state.t >= 0.97 ? '△ABE' : '四角形 ABCD'} の面積 ＝ <b></b><br><span style="color:#b4471a">△ACD</span> の面積 ＝ <b></b>`;
    vals.push(`${fmt(G.area([m.A, m.B, m.C, M]), 1)} cm²`, `${fmt(G.area([m.A, m.C, M]), 1)} cm²`);
    $('hint').textContent = 'D を E まで動かすと、四角形が三角形 ABE になるよ。△ACD と △ACE の面積は同じかな？';
  } else {
    const left = G.area([{ x: -5, y: 3 }, m.T, M, m.U, { x: -5, y: -3 }]);
    html = `<span style="color:#1f7ad1">A さん</span>の土地 ＝ <b></b><br><span style="color:#b4471a">B さん</span>の土地 ＝ <b></b>`;
    vals.push(`${fmt(left * 100, 0)} m²`, `${fmt((60 - left) * 100, 0)} m²`);
    $('hint').textContent = 'TU をひいて、P を通り TU に平行な直線をひこう。P がどこにくれば境界線がまっすぐになる？';
  }
  $('readout').innerHTML = html;
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden && !(state.mode === 'tri' && i === 0)));
  redraw();
}

// ---------- 操作 ----------

function setMode(mode) {
  state.mode = mode;
  state.t = MODES[mode].t0;
  state.playing = false;
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.mode); update(); }));
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('auxChk').addEventListener('change', (e) => { state.aux = e.target.checked; update(); });
$('heightChk').addEventListener('change', (e) => { state.height = e.target.checked; update(); });

let last = 0, dirT = 1;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.t += dirT * dt * 0.35;
  if (state.mode === 'tri') {
    if (state.t >= 1) { state.t = 1; dirT = -1; }
    if (state.t <= 0) { state.t = 0; dirT = 1; }
  } else if (state.t >= 1) { state.t = 1; state.playing = false; }
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.mode !== 'tri' && state.t >= 1) state.t = 0;
  if (state.mode !== 'tri') dirT = 1;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

draggable(plane, [{
  get: movingPoint,
  set: (x, y) => {
    const m = md();
    const d = G.sub(m.to, m.from);
    state.t = Math.max(0, Math.min(1, G.dot(G.sub({ x, y }, m.from), d) / G.dot(d, d)));
    state.playing = false;
  },
}], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('equal-area', (v, { entered }) => {
  if (entered) {
    if (v.mode) setMode(v.mode);
    else setMode(state.mode);
    state.aux = v.aux === 'on';
    state.height = !!v.height;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('auxChk').disabled = v.aux === 'off';
  if (v.aux === 'off') state.aux = false;
  lesson.area = v.area;
  update();
});

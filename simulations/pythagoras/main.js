'use strict';

/*
 * 三平方の定理（中3 B(3) 三平方の定理）
 * 3つの正方形：三角形の各辺に正方形をかき、面積をくらべる。∠C ＝ 90° のときだけ a² ＋ b² ＝ c²。
 * 面積パズル：1辺 a＋b の正方形の中に、同じ直角三角形を4つ並べる。並べかえると、残りの部分が
 * 正方形 c² から、正方形 a² と b² に変わる（残りの面積は同じ）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'squares', C: { x: -0.7, y: 2.4 }, grid: false, a: 3, b: 2, t: 0, playing: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -5.6, ymax: 8 });
const A = { x: -2.5, y: 0 }, B = { x: 2.5, y: 0 };

// 辺 PQ の外側（third と反対側）にかく正方形
function squareOn(P, Q, third) {
  const d = G.sub(Q, P);
  let n = { x: -d.y, y: d.x };
  if (G.dot(n, G.sub(third, P)) > 0) n = G.mul(n, -1);
  return [P, Q, G.add(Q, n), G.add(P, n)];
}

function drawSquare(sq, fill, stroke, label, grid) {
  plane.poly(sq.map((p) => [p.x, p.y]), { close: true, fill, color: stroke, width: 2.5 });
  if (grid) {
    const [P, Q, , S] = sq;
    const L = G.dist(P, Q);
    const u = G.unit(G.sub(Q, P)), v = G.unit(G.sub(S, P));
    for (let i = 1; i < L - 1e-6; i++) {
      const a1 = G.add(P, G.mul(u, i)), a2 = G.add(S, G.mul(u, i));
      const b1 = G.add(P, G.mul(v, i)), b2 = G.add(Q, G.mul(v, i));
      plane.segment(a1.x, a1.y, a2.x, a2.y, { color: stroke, width: 0.7 });
      plane.segment(b1.x, b1.y, b2.x, b2.y, { color: stroke, width: 0.7 });
    }
  }
  const c = G.mul(sq.reduce((s, p) => G.add(s, p), { x: 0, y: 0 }), 0.25);
  plane.text(label, c.x, c.y, { align: 'center', bold: true, size: 17, color: stroke });
}

function drawSquares() {
  plane.setView({ xmin: -6, xmax: 6, ymin: -5.4, ymax: 6.2 });
  plane.begin();
  const C = state.C;
  const a = G.dist(B, C), b = G.dist(C, A), c = G.dist(A, B);
  const show = lesson.answer === 'show';
  drawSquare(squareOn(B, C, A), 'rgba(31,122,209,0.22)', COLORS.main, show ? `a² ＝ ${fmt(a * a, 1)}` : 'a²', state.grid);
  drawSquare(squareOn(C, A, B), 'rgba(35,136,91,0.22)', COLORS.second, show ? `b² ＝ ${fmt(b * b, 1)}` : 'b²', state.grid);
  drawSquare(squareOn(A, B, C), 'rgba(226,112,58,0.22)', COLORS.warm, show ? `c² ＝ ${fmt(c * c, 1)}` : 'c²', state.grid);
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: '#fff', color: COLORS.ink, width: 3 });
  G.angleMark(plane, A, C, B, { r: 22, color: COLORS.red, label: `${fmt(G.angleAt(A, C, B), 0)}°`, labelGap: 12 });
  const g = G.centroid(A, B, C);
  G.edgeLabel(plane, 'a', B, C, g, { gap: -14, bold: true, color: COLORS.main, size: 16 });
  G.edgeLabel(plane, 'b', C, A, g, { gap: -14, bold: true, color: COLORS.second, size: 16 });
  G.edgeLabel(plane, 'c', A, B, g, { gap: -14, bold: true, color: COLORS.warm, size: 16 });
  G.vertexLabel(plane, 'A', A, g, { gap: 18 });
  G.vertexLabel(plane, 'B', B, g, { gap: 18 });
  plane.point(C.x, C.y, { r: 8, color: COLORS.red, halo: 'rgba(208,64,43,0.18)' });
  plane.text('C', C.x, C.y, { dy: 22, align: 'center', bold: true, size: 16, color: COLORS.red });
  // 直角になる位置（AB を直径とする半円）
  plane.ctx.save();
  plane.ctx.setLineDash([3, 5]);
  plane.ctx.strokeStyle = 'rgba(208,64,43,0.45)';
  plane.ctx.lineWidth = 1.5;
  plane.ctx.beginPath();
  plane.ctx.arc(plane.X(0), plane.Y(0), 2.5 * plane.sx, Math.PI, 0);
  plane.ctx.stroke();
  plane.ctx.restore();
}

// 直角三角形（直角が原点、a は x 方向・b は y 方向）を回して動かす
function triangle(rot, pos) {
  const { a, b } = state;
  const r = (p) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    return [pos[0] + p[0] * c - p[1] * s, pos[1] + p[0] * s + p[1] * c];
  };
  return [r([0, 0]), r([a, 0]), r([0, b])];
}
function arrangement(t) {
  const { a, b } = state;
  const s = a + b;
  const lerp = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const H = Math.PI / 2;
  return [
    triangle(0, lerp([0, 0], [0, a])),
    triangle(H, [s, 0]),
    triangle(2 * H, lerp([s, s], [a, s])),
    triangle(3 * H, lerp([0, s], [a, a])),
  ];
}

function drawPuzzle() {
  const { a, b } = state;
  const s = a + b;
  const gap = 1.5;
  plane.setView({ xmin: -0.8, xmax: 2 * s + gap + 0.8, ymin: -1.2, ymax: s + 0.9 });
  plane.begin();
  const show = lesson.answer === 'show';
  const FILL = ['rgba(91,102,114,0.35)', 'rgba(91,102,114,0.35)', 'rgba(91,102,114,0.35)', 'rgba(91,102,114,0.35)'];
  const one = (ox, t, title) => {
    const sh = (pts) => pts.map(([x, y]) => [x + ox, y]);
    plane.rect(ox, 0, ox + s, s, { stroke: COLORS.ink, width: 2.5 });
    if (t === 0) {
      const sq = [[a, 0], [s, a], [b, s], [0, b]];
      plane.poly(sh(sq), { close: true, fill: 'rgba(226,112,58,0.3)', color: COLORS.warm, width: 2 });
      plane.text(show ? `c² ＝ ${fmt(a * a + b * b, 2)}` : 'c²', ox + s / 2, s / 2, { align: 'center', bold: true, size: 17, color: '#b4471a' });
    }
    if (t === 1) {
      plane.rect(ox, 0, ox + a, a, { fill: 'rgba(31,122,209,0.3)', stroke: COLORS.main, width: 2 });
      plane.rect(ox + a, a, ox + s, s, { fill: 'rgba(35,136,91,0.3)', stroke: COLORS.second, width: 2 });
      plane.text(show ? `a² ＝ ${fmt(a * a, 2)}` : 'a²', ox + a / 2, a / 2, { align: 'center', bold: true, size: 15, color: COLORS.main });
      plane.text(show ? `b² ＝ ${fmt(b * b, 2)}` : 'b²', ox + a + b / 2, a + b / 2, { align: 'center', bold: true, size: 15, color: COLORS.second });
    }
    arrangement(t).forEach((tri, i) => plane.poly(sh(tri), { close: true, fill: FILL[i], color: COLORS.ink, width: 1.5 }));
    plane.text(title, ox + s / 2, 0, { dy: 18, align: 'center', bold: true, size: 14 });
  };
  one(0, 0, 'はじめの並べ方');
  one(s + gap, state.t, state.t >= 1 ? '並べかえたあと' : '並べかえ中…');
  // 辺の長さ
  plane.text('a', a / 2, 0, { dy: -10, align: 'center', size: 13, color: COLORS.soft });
  plane.text('b', a + b / 2, 0, { dy: -10, align: 'center', size: 13, color: COLORS.soft });
}

function draw() {
  if (state.mode === 'squares') drawSquares();
  else drawPuzzle();
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const sq = state.mode === 'squares';
  $('squaresTools').hidden = !sq;
  $('puzzleTools').hidden = sq;
  $('abBox').hidden = sq;
  $('gridChk').checked = state.grid;
  $('aRange').value = state.a; $('aVal').textContent = fmt(state.a, 1);
  $('bRange').value = state.b; $('bVal').textContent = fmt(state.b, 1);
  $('tRange').value = state.t; $('tVal').textContent = `${Math.round(state.t * 100)}%`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 並べかえる';
  const hidden = lesson.answer !== 'show';
  if (sq) {
    const C = state.C;
    const a = G.dist(B, C), b = G.dist(C, A), c = G.dist(A, B);
    const ang = G.angleAt(A, C, B);
    const s = a * a + b * b, c2 = c * c;
    const rel = Math.abs(s - c2) < 0.05 ? '＝' : s > c2 ? '＞' : '＜';
    $('readout').innerHTML = `∠C ＝ ${fmt(ang, 0)}°<br>a² ＋ b² ＝ <b></b><br>c² ＝ <b></b><br>a² ＋ b² <b></b> c²`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], fmt(s, 1), hidden);
    hideable(bs[1], fmt(c2, 1), hidden);
    hideable(bs[2], rel, hidden);
    $('hint').textContent = Math.abs(ang - 90) < 0.5
      ? '直角三角形のとき、a² ＋ b² と c² をくらべよう。'
      : `∠C が ${ang > 90 ? '鈍角' : '鋭角'}のとき、a² ＋ b² と c² の大小はどうなる？`;
  } else {
    const { a, b } = state;
    $('readout').innerHTML = `大きい正方形 (a＋b)² ＝ ${fmt((a + b) ** 2, 2)}<br>三角形4つ ＝ ${fmt(2 * a * b, 2)}<br>残りの面積 ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(a * a + b * b, 2)}（はじめは c²、並べかえると a² ＋ b²）`, hidden);
    $('hint').textContent = '同じ大きさの正方形から、同じ三角形4つを除いた残りなので、面積は等しい。だから c² ＝ a² ＋ b²';
  }
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.playing = false; update(); }));
$('rightBtn').addEventListener('click', () => {
  // いまの向きのまま半円の上へ
  const ang = Math.atan2(state.C.y, state.C.x);
  state.C = { x: 2.5 * Math.cos(ang), y: 2.5 * Math.sin(ang) };
  update();
});
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });

let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.t = Math.min(1, state.t + dt * 0.5);
  if (state.t >= 1) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= 1) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

draggable(plane, [{
  get: () => state.C,
  set: (x, y) => {
    let p = { x: Math.max(-4, Math.min(4, x)), y: Math.max(0.6, Math.min(4.2, y)) };
    // 直角の近くでは半円にすいつく
    if (Math.abs(G.angleAt(A, p, B) - 90) < 2) {
      const ang = Math.atan2(p.y, p.x);
      p = { x: 2.5 * Math.cos(ang), y: 2.5 * Math.sin(ang) };
    }
    state.C = p;
  },
  enabled: () => state.mode === 'squares' && !lesson.lockC,
}], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('pythagoras', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.lockC || v.start === 'right') {
      const ang = Math.atan2(state.C.y, state.C.x);
      state.C = { x: 2.5 * Math.cos(ang), y: 2.5 * Math.sin(ang) };
    }
    state.grid = !!v.grid;
    state.t = 0;
    state.playing = false;
  }
  lesson.lockC = !!v.lockC;
  $('rightBtn').disabled = lesson.lockC;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  update();
});

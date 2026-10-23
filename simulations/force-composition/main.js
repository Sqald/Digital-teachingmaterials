'use strict';

/*
 * 力の合成と分解（中3 理科 第1分野 (5) 運動とエネルギー「力のつり合いと合成・分解」）
 * 2力の合力は、2力を2辺とする平行四辺形の対角線。1つの力は、決めた2つの向きの分力に分けられる。
 * 斜面の上の物体では、重力を「斜面にそった分力」と「斜面に垂直な分力」に分ける。
 */

const { Plane, Sketch, predictTools, draggable, hideable, COLORS, fmt, snap, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'compose', F1: { x: 4, y: 1 }, F2: { x: 1, y: 3 }, F: { x: 3, y: 4 }, a1: 10, a2: 105, ang: 30, pg: true };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -2, xmax: 8, ymin: -1.5, ymax: 7 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const O = { x: 0, y: 0 };
const mag = (v) => Math.hypot(v.x, v.y);

function components() {
  const u1 = { x: Math.cos(G.rad(state.a1)), y: Math.sin(G.rad(state.a1)) };
  const u2 = { x: Math.cos(G.rad(state.a2)), y: Math.sin(G.rad(state.a2)) };
  const d = G.cross(u1, u2);
  if (Math.abs(d) < 1e-6) return null;
  const s = G.cross(state.F, u2) / d, t = G.cross(u1, state.F) / d;
  return { c1: G.mul(u1, s), c2: G.mul(u2, t), u1, u2 };
}

function arrow(v, color, label, from = O, width = 3.5) {
  if (mag(v) < 1e-6) return;
  plane.vector(from.x, from.y, from.x + v.x, from.y + v.y, { color, width, head: 13 });
  if (label) plane.text(label, from.x + v.x, from.y + v.y, { dx: 12, dy: -12, bold: true, color, size: 15 });
}
function dashed(a, b) { plane.segment(a.x, a.y, b.x, b.y, { color: COLORS.soft, width: 1.5, dash: [6, 5] }); }

function draw() {
  const show = lesson.answer === 'show';
  if (state.mode === 'incline') { drawIncline(show); return; }
  plane.setView({ xmin: -2.5, xmax: 7.5, ymin: -1.5, ymax: 7 });
  plane.begin();
  plane.grid();
  plane.text('1 目もり ＝ 1 N', plane.r.xmax, plane.r.ymin, { dx: -6, dy: -10, align: 'right', size: 12, color: COLORS.soft });
  if (state.mode === 'compose') {
    const R = G.add(state.F1, state.F2);
    if (state.pg) { dashed(state.F1, R); dashed(state.F2, R); }
    arrow(state.F1, COLORS.main, 'F₁');
    arrow(state.F2, COLORS.second, 'F₂');
    if (show) arrow(R, COLORS.red, '合力', O, 4.5);
    plane.point(state.F1.x, state.F1.y, { r: 7, color: COLORS.main, halo: 'rgba(31,122,209,0.18)' });
    plane.point(state.F2.x, state.F2.y, { r: 7, color: COLORS.second, halo: 'rgba(35,136,91,0.18)' });
  } else {
    const c = components();
    for (const [a, col] of [[state.a1, COLORS.main], [state.a2, COLORS.second]]) {
      const u = { x: Math.cos(G.rad(a)), y: Math.sin(G.rad(a)) };
      plane.line(0, 0, u.x, u.y, { color: col, width: 1.2, dash: [3, 4] });
      plane.point(u.x * 5.5, u.y * 5.5, { r: 7, color: col, halo: 'rgba(0,0,0,0.08)' });
    }
    if (c && state.pg) { dashed(c.c1, state.F); dashed(c.c2, state.F); }
    arrow(state.F, COLORS.red, 'F', O, 4.5);
    if (c && show) { arrow(c.c1, COLORS.main, '分力₁'); arrow(c.c2, COLORS.second, '分力₂'); }
    plane.point(state.F.x, state.F.y, { r: 7, color: COLORS.red, halo: 'rgba(208,64,43,0.18)' });
  }
  plane.point(0, 0, { r: 5, color: COLORS.ink, label: 'O', dx: -16, dy: 14 });
  sketch.draw();
}

function drawIncline(show) {
  plane.setView({ xmin: -1, xmax: 11, ymin: -1, ymax: 8 });
  plane.begin();
  const th = G.rad(state.ang);
  const base = Math.min(10, 7.5 / Math.tan(th));
  const H = base * Math.tan(th);
  plane.poly([[0, 0], [base, 0], [0, H]], { close: true, fill: '#e9e4d8', color: '#a99f88', width: 2 });
  // 箱（斜面の中ほど）
  const u = { x: Math.cos(th), y: -Math.sin(th) }; // 斜面を下る向き
  const n = { x: Math.sin(th), y: Math.cos(th) }; // 斜面から外向き
  const along = Math.hypot(base, H);
  const P0 = G.add({ x: 0, y: H }, G.mul(u, along * 0.45));
  const s = 1.4;
  const corners = [P0, G.add(P0, G.mul(u, s)), G.add(G.add(P0, G.mul(u, s)), G.mul(n, s)), G.add(P0, G.mul(n, s))];
  plane.poly(corners.map((p) => [p.x, p.y]), { close: true, fill: '#cfe3f4', color: COLORS.main, width: 2.5 });
  const C = G.add(G.add(P0, G.mul(u, s / 2)), G.mul(n, s / 2));
  const W = 10, k = 0.35; // 1 N を 0.35 目もりに
  const Wv = { x: 0, y: -W * k };
  const A = G.mul(u, W * Math.sin(th) * k);
  const Pp = G.mul(n, -W * Math.cos(th) * k);
  if (state.pg && show) { dashed(G.add(C, A), G.add(C, Wv)); dashed(G.add(C, Pp), G.add(C, Wv)); }
  arrow(Wv, COLORS.red, '重力 10 N', C, 4.5);
  if (show) {
    arrow(A, COLORS.main, '斜面にそった分力', C);
    arrow(Pp, COLORS.second, '斜面に垂直な分力', C);
  }
  plane.point(C.x, C.y, { r: 4, color: COLORS.ink });
  // 角度
  G.angleMark(plane, { x: 0, y: H }, { x: base, y: 0 }, { x: 0, y: 0 }, { r: 40, label: `${state.ang}°`, color: COLORS.ink });
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('angleBox').hidden = state.mode !== 'incline';
  $('angRange').value = state.ang;
  $('angVal').textContent = `${state.ang}°`;
  $('pgChk').checked = state.pg;
  const hidden = lesson.answer !== 'show';
  let html = '';
  const vals = [];
  if (state.mode === 'compose') {
    const R = G.add(state.F1, state.F2);
    const ang = G.angleAt(state.F1, O, state.F2);
    html = `F₁ ＝ ${fmt(mag(state.F1), 1)} N　F₂ ＝ ${fmt(mag(state.F2), 1)} N<br>2力の間の角 ${fmt(ang, 0)}°<br>合力 ＝ <b></b>`;
    vals.push(`${fmt(mag(R), 1)} N`);
    $('note').textContent = '矢印の先の ● をドラッグして、2つの力を変えられます。';
    $('hint').textContent = '2力の間の角が大きくなると、合力はどうなるかな？　一直線で同じ向き・反対向きのときは？';
  } else if (state.mode === 'decompose') {
    const c = components();
    html = `力 F ＝ ${fmt(mag(state.F), 1)} N<br>分力₁ ＝ <b></b>　分力₂ ＝ <b></b>`;
    vals.push(c ? `${fmt(mag(c.c1), 1)} N` : '−', c ? `${fmt(mag(c.c2), 1)} N` : '−');
    $('note').textContent = '点線の上の ● で分ける向きを、赤い ● で力 F を変えられます。';
    $('hint').textContent = '分ける向きの間の角を大きくすると、分力はどうなるかな？';
  } else {
    const th = G.rad(state.ang);
    html = `重力 10 N<br>斜面にそった分力 ＝ <b></b><br>斜面に垂直な分力 ＝ <b></b>`;
    vals.push(`${fmt(10 * Math.sin(th), 1)} N`, `${fmt(10 * Math.cos(th), 1)} N`);
    $('note').textContent = '斜面の角度を変えて、2つの分力の大きさをくらべよう。';
    $('hint').textContent = '斜面が急になるほど、斜面にそった分力は大きくなり、物体は速く下りるようになる。';
  }
  $('readout').innerHTML = html;
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; sketch.clear(); update(); }));
$('angRange').addEventListener('input', (e) => { state.ang = Number(e.target.value); update(); });
$('pgChk').addEventListener('change', (e) => { state.pg = e.target.checked; update(); });
const clampV = (x, y) => ({ x: Math.max(-2, Math.min(7, snap(x, 0.5))), y: Math.max(-1, Math.min(6.5, snap(y, 0.5))) });
const angleOf = (x, y) => { let a = G.deg(Math.atan2(y, x)); if (a < -30) a += 360; return Math.round(a / 5) * 5; };
draggable(plane, [
  { get: () => state.F1, set: (x, y) => { state.F1 = clampV(x, y); }, enabled: () => state.mode === 'compose' && !lesson.lock },
  { get: () => state.F2, set: (x, y) => { state.F2 = clampV(x, y); }, enabled: () => state.mode === 'compose' && !lesson.lock },
  { get: () => state.F, set: (x, y) => { state.F = clampV(x, y); }, enabled: () => state.mode === 'decompose' && !lesson.lock },
  { get: () => ({ x: Math.cos(G.rad(state.a1)) * 5.5, y: Math.sin(G.rad(state.a1)) * 5.5 }), set: (x, y) => { state.a1 = angleOf(x, y); }, enabled: () => state.mode === 'decompose' && !lesson.lock },
  { get: () => ({ x: Math.cos(G.rad(state.a2)) * 5.5, y: Math.sin(G.rad(state.a2)) * 5.5 }), set: (x, y) => { state.a2 = angleOf(x, y); }, enabled: () => state.mode === 'decompose' && !lesson.lock },
], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('force-composition', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.lock = !!v.lock;
  $('angRange').disabled = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

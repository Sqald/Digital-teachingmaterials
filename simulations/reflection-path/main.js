'use strict';

/*
 * 対称移動と最短経路（中1 B(1) 平面図形）
 * 直線 ℓ の同じ側にある2点 A・B と、ℓ 上の点 P。AP＋PB がいちばん短くなるのは、
 * ℓ について A と対称な点 A′ をとり、A′B と ℓ の交点に P をおいたとき（AP ＝ A′P なので、折れ線が1本の線分になる）。
 * そのとき、ℓ と AP・PB がつくる角は等しい（光の反射と同じ）。P の位置と AP＋PB のグラフで最小を確かめる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { A: { x: -4, y: 3 }, B: { x: 3, y: 1.5 }, p: 0, ref: false, best: false, mark: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -3.8, ymax: 4.6 });
const mini = new Plane($('mini'), { equal: false, xmin: -6.5, xmax: 6.5, ymin: 0, ymax: 14, pad: { l: 40, r: 10, t: 10, b: 22 }, xLabel: 'P', yLabel: 'AP＋PB' });
const sn = (v) => Math.round(v * 2) / 2;

const len = (x) => G.dist(state.A, { x, y: 0 }) + G.dist({ x, y: 0 }, state.B);
function bestX() {
  const { A, B } = state;
  if (A.y * B.y <= 0) { const t = A.y / (A.y - B.y); return A.x + (B.x - A.x) * (Number.isFinite(t) ? t : 0.5); }
  const Ar = { x: A.x, y: -A.y };
  return Ar.x + (B.x - Ar.x) * (Ar.y / (Ar.y - B.y));
}

draggable(plane, [
  { get: () => state.A, set: (x, y) => { if (lesson.lock) return; state.A = { x: sn(x), y: sn(y) || 0.5 }; update(); } },
  { get: () => state.B, set: (x, y) => { if (lesson.lock) return; state.B = { x: sn(x), y: sn(y) || 0.5 }; update(); } },
  { get: () => ({ x: state.p, y: 0 }), set: (x) => { state.p = Math.max(-6, Math.min(6, Math.round(x * 10) / 10)); update(); } },
], () => {});

function draw() {
  const { A, B } = state, P = { x: state.p, y: 0 }, hidden = lesson.answer !== 'show', bx = bestX();
  plane.begin(); plane.grid();
  const r = plane.r;
  plane.segment(r.xmin, 0, r.xmax, 0, { color: COLORS.ink, width: 2.5 });
  plane.text('ℓ', r.xmax, 0, { dx: -14, dy: -12, bold: true });
  if (state.ref) {
    const Ar = { x: A.x, y: -A.y };
    plane.segment(A.x, A.y, Ar.x, Ar.y, { color: COLORS.third, width: 1.2, dash: [3, 4] });
    plane.segment(Ar.x, Ar.y, P.x, P.y, { color: COLORS.third, width: 2, dash: [7, 5] });
    if (state.best) plane.segment(Ar.x, Ar.y, B.x, B.y, { color: COLORS.second, width: 1.5, dash: [3, 4] });
    plane.point(Ar.x, Ar.y, { r: 5, color: COLORS.third, label: 'A′' });
    G.ticks(plane, A, { x: A.x, y: 0 }, 1, { color: COLORS.third }); G.ticks(plane, { x: A.x, y: 0 }, Ar, 1, { color: COLORS.third });
  }
  if (state.best && !hidden) {
    plane.segment(A.x, A.y, bx, 0, { color: COLORS.second, width: 2, dash: [6, 4] });
    plane.segment(bx, 0, B.x, B.y, { color: COLORS.second, width: 2, dash: [6, 4] });
    plane.point(bx, 0, { r: 5, color: COLORS.second, label: '最短', dy: 22, dx: -14 });
  }
  if (state.mark !== null) plane.point(state.mark, 0, { r: 5, color: COLORS.warm, label: '予想', dy: 22, dx: -14 });
  plane.segment(A.x, A.y, P.x, P.y, { color: COLORS.red, width: 3.5 });
  plane.segment(P.x, P.y, B.x, B.y, { color: COLORS.red, width: 3.5 });
  if (A.y > 0 && B.y > 0) {
    G.angleMark(plane, { x: r.xmin, y: 0 }, P, A, { r: 22, color: COLORS.main, label: `${fmt(G.angleAt({ x: P.x - 1, y: 0 }, P, A), 1)}°`, size: 12 });
    G.angleMark(plane, B, P, { x: r.xmax, y: 0 }, { r: 22, color: COLORS.main, label: `${fmt(G.angleAt(B, P, { x: P.x + 1, y: 0 }), 1)}°`, size: 12 });
  }
  plane.point(A.x, A.y, { r: 7, color: COLORS.ink, label: 'A', halo: 'rgba(31,122,209,0.12)' });
  plane.point(B.x, B.y, { r: 7, color: COLORS.ink, label: 'B', halo: 'rgba(31,122,209,0.12)' });
  plane.point(P.x, P.y, { r: 7, color: COLORS.red, label: 'P', dy: 22, halo: 'rgba(208,64,43,0.15)' });

  // AP＋PB のグラフ
  let top = 0;
  for (let x = -6.5; x <= 6.5; x += 0.25) top = Math.max(top, len(x));
  mini.setView({ xmin: -6.5, xmax: 6.5, ymin: Math.floor(len(bx) * 0.8), ymax: top * 1.05 });
  mini.begin(); mini.grid(); mini.axes({ ox: -6.5 });
  if (lesson.answer === 'show') {
    mini.func(len, { color: COLORS.red });
    if (state.best) mini.point(bx, len(bx), { r: 5, color: COLORS.second });
  }
  mini.point(state.p, lesson.answer === 'show' ? len(state.p) : mini.r.ymin, { r: 6, color: COLORS.red });
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', bx = bestX();
  $('pR').value = state.p; $('pV').textContent = fmt(state.p, 2);
  $('refChk').checked = state.ref; $('bestChk').checked = state.best;
  $('meas').innerHTML = `AP ＝ ${fmt(G.dist(state.A, { x: state.p, y: 0 }), 2)}　PB ＝ ${fmt(G.dist({ x: state.p, y: 0 }, state.B), 2)}<br>AP＋PB ＝ <b>${fmt(len(state.p), 3)}</b><br>いちばん短いとき：<b></b>`;
  hideable($('meas').querySelectorAll('b')[1], `P ＝ ${fmt(bx, 2)} で ${fmt(len(bx), 3)}`, hidden && !state.best);
  $('markNote').textContent = state.mark === null ? '' : `予想 ${fmt(state.mark, 2)}（${state.best || !hidden ? `最短とのずれ ${fmt(len(state.mark) - len(bx), 3)}` : '確かめよう'}）`;
  $('why').innerHTML = state.ref ? 'AP ＝ A′P（ℓ は AA′ の垂直二等分線）だから、AP＋PB ＝ A′P＋PB。<br>これは A′ から B までの折れ線なので、まっすぐ（線分 A′B）のとき最短。' : 'ヒント：ℓ について A と対称な点を考えよう。';
  $('miniStage').classList.toggle('covered', hidden);
  redraw();
}
$('pR').addEventListener('input', (e) => { state.p = Number(e.target.value); update(); });
$('refChk').addEventListener('change', (e) => { state.ref = e.target.checked; update(); });
$('bestChk').addEventListener('change', (e) => { state.best = e.target.checked; update(); });
$('markBtn').addEventListener('click', () => { state.mark = state.p; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('reflection-path', (v, { entered }) => {
  if (entered) {
    if (v.ref === 'on') state.ref = true; else if (v.ref === 'off') state.ref = false;
    if (v.best === 'on') state.best = true; else if (v.best === 'off') state.best = false;
    if (v.clear) state.mark = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

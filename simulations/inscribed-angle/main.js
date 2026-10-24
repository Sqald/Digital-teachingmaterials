'use strict';

/*
 * 円周角の定理（中3 B(2) 円周角と中心角）
 * 弧 AB に対する円周角 ∠APB は、P が円周上のどこにあっても同じ大きさで、中心角 ∠AOB の半分。
 * AB が直径なら 90°。P が円の内側なら大きく、外側なら小さくなる（円周角の定理の逆）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const R = 3;
const O = { x: 0, y: 0 };
const state = { mode: 'on', thA: 215, thB: 325, thP: 105, thQ: 55, free: { x: 0.6, y: 1.4 }, center: false, q: false, playing: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -4.6, xmax: 4.6, ymin: -4, ymax: 4 });

const onCircle = (th) => G.polar(O, R, G.rad(th));
const A = () => onCircle(state.thA);
const B = () => onCircle(state.thB);
const P = () => (state.mode === 'on' ? onCircle(state.thP) : state.free);
const Q = () => onCircle(state.thQ);
const norm = (d) => ((d % 360) + 360) % 360;

// P の側の弧かどうか（A から反時計回りに B まで進むとき、角 th を通るか）
const inSweep = (th, a, b) => norm(th - a) < norm(b - a);
// P がない側の弧（A→B、反時計回りの向きで）を返す：[はじめの角, 大きさ]
function arcAwayFrom(Pt) {
  const thPt = G.deg(Math.atan2(Pt.y, Pt.x));
  // P が直線 AB のどちら側か（円の外・内でも、同じ側の円周の点で判断する）
  const a = state.thA, b = state.thB;
  const midCCW = onCircle(a + norm(b - a) / 2);
  const side = (X) => G.cross(G.sub(B(), A()), G.sub(X, A()));
  const pSide = Math.abs(side(Pt)) < 1e-9 ? side(onCircle(thPt)) : side(Pt);
  const ccwHasP = Math.sign(side(midCCW)) === Math.sign(pSide);
  return ccwHasP ? [b, norm(a - b)] : [a, norm(b - a)];
}

function draw() {
  plane.begin();
  const a = A(), b = B(), p = P();
  plane.circle(0, 0, R, { color: COLORS.ink, width: 2.5 });
  // 対する弧を太く
  const [s0, sw] = arcAwayFrom(p);
  const { ctx } = plane;
  ctx.save();
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(plane.X(0), plane.Y(0), R * plane.sx, -G.rad(s0), -G.rad(s0 + sw), true);
  ctx.stroke();
  ctx.restore();
  plane.segment(a.x, a.y, b.x, b.y, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
  const show = lesson.answer === 'show';
  // 中心角
  if (state.center) {
    plane.segment(0, 0, a.x, a.y, { color: COLORS.third, width: 2.5 });
    plane.segment(0, 0, b.x, b.y, { color: COLORS.third, width: 2.5 });
    ctx.save();
    ctx.fillStyle = 'rgba(138,79,209,0.18)';
    ctx.strokeStyle = COLORS.third;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plane.X(0), plane.Y(0));
    ctx.arc(plane.X(0), plane.Y(0), 30, -G.rad(s0), -G.rad(s0 + sw), true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const m = G.rad(s0 + sw / 2);
    plane.text(show ? `${fmt(sw, 0)}°` : '?', 0, 0, { dx: Math.cos(m) * 50, dy: -Math.sin(m) * 50, align: 'center', bold: true, color: COLORS.third, size: 15 });
    plane.point(0, 0, { r: 4, color: COLORS.third });
    plane.text('O', 0, 0, { dx: -Math.cos(m) * 16, dy: Math.sin(m) * 16, align: 'center', bold: true, color: COLORS.third });
  }
  // 円周角
  const tri = (X, color) => {
    plane.segment(X.x, X.y, a.x, a.y, { color, width: 2.5 });
    plane.segment(X.x, X.y, b.x, b.y, { color, width: 2.5 });
    G.angleMark(plane, a, X, b, { r: 28, color, fill: color === COLORS.main ? 'rgba(31,122,209,0.2)' : 'rgba(35,136,91,0.2)', label: show ? `${fmt(G.angleAt(a, X, b), 0)}°` : '?', labelGap: 16 });
  };
  if (state.q) tri(Q(), COLORS.second);
  tri(p, COLORS.main);
  plane.point(a.x, a.y, { r: 7, color: COLORS.ink });
  plane.point(b.x, b.y, { r: 7, color: COLORS.ink });
  G.vertexLabel(plane, 'A', a, O, { gap: 20 });
  G.vertexLabel(plane, 'B', b, O, { gap: 20 });
  plane.point(p.x, p.y, { r: 8, color: COLORS.main, halo: 'rgba(31,122,209,0.2)' });
  G.vertexLabel(plane, 'P', p, G.len(p) < 0.3 ? { x: p.x - 1, y: p.y - 1 } : O, { gap: 22, color: COLORS.main });
  if (state.q) {
    const q = Q();
    plane.point(q.x, q.y, { r: 8, color: COLORS.second, halo: 'rgba(35,136,91,0.2)' });
    G.vertexLabel(plane, 'Q', q, O, { gap: 22, color: COLORS.second });
  }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('centerChk').checked = state.center;
  $('qChk').checked = state.q;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ P を動かす';
  $('playBtn').hidden = state.mode !== 'on';
  const a = A(), b = B(), p = P();
  const hidden = lesson.answer !== 'show';
  const ang = G.angleAt(a, p, b);
  const [, sw] = arcAwayFrom(p);
  const parts = [`∠APB ＝ <b></b>`];
  const vals = [`${fmt(ang, 1)}°`];
  if (state.q) { parts.push(`∠AQB ＝ <b></b>`); vals.push(`${fmt(G.angleAt(a, Q(), b), 1)}°`); }
  if (state.center) { parts.push(`中心角 ∠AOB ＝ <b></b>`); vals.push(`${fmt(sw, 1)}°`); }
  if (state.mode === 'free') { parts.push(`P が円周上にあるときの ∠APB ＝ <b></b>`); vals.push(`${fmt(sw / 2, 1)}°`); }
  $('readout').innerHTML = parts.join('<br>');
  [...$('readout').querySelectorAll('b')].forEach((el, i) => hideable(el, vals[i], hidden));
  let hint = 'P を円周の上で動かすと、∠APB の大きさはどうなるかな？';
  if (state.center) hint = '中心角 ∠AOB と、円周角 ∠APB をくらべよう。';
  if (Math.abs(norm(state.thB - state.thA) - 180) < 0.5) hint = 'AB が直径のとき、∠APB は何度かな？';
  if (state.mode === 'free') {
    const d = G.len(p);
    hint = Math.abs(d - R) < 0.06 ? 'P は円周の上にあります。'
      : d < R ? 'P は円の内側にあります。円周の上のときとくらべて、∠APB は大きい？小さい？'
        : 'P は円の外側にあります。円周の上のときとくらべて、∠APB は大きい？小さい？';
  }
  $('hint').textContent = hint;
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode;
  if (state.mode === 'free') state.free = G.mul(onCircle(state.thP), 0.55);
  state.playing = false;
  update();
}));
$('centerChk').addEventListener('change', (e) => { state.center = e.target.checked; update(); });
$('qChk').addEventListener('change', (e) => { state.q = e.target.checked; update(); });
$('diaBtn').addEventListener('click', () => { state.thB = norm(state.thA + 180); update(); });

let last = 0, dir = 1;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  // P がいる側の弧の中だけを行き来する
  const a = state.thA, b = state.thB;
  const pSideCCW = inSweep(state.thP, a, b);
  const lo = pSideCCW ? a : b, len = pSideCCW ? norm(b - a) : norm(a - b);
  let u = norm(state.thP - lo) + dir * dt * 40;
  if (u > len - 8) { u = len - 8; dir = -1; }
  if (u < 8) { u = 8; dir = 1; }
  state.thP = norm(lo + u);
  update();
  requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

const angleOf = (x, y) => norm(G.deg(Math.atan2(y, x)));
draggable(plane, [
  { get: P, set: (x, y) => {
    if (state.mode === 'on') state.thP = angleOf(x, y);
    else {
      const d = Math.hypot(x, y);
      // 円周の近くでは円周にすいつく
      state.free = Math.abs(d - R) < 0.12 ? G.mul({ x, y }, R / d) : { x: Math.max(-4.3, Math.min(4.3, x)), y: Math.max(-3.8, Math.min(3.8, y)) };
    }
    state.playing = false;
  } },
  { get: Q, set: (x, y) => { state.thQ = angleOf(x, y); }, enabled: () => state.q },
  { get: A, set: (x, y) => { state.thA = angleOf(x, y); }, enabled: () => !lesson.lockAB },
  { get: B, set: (x, y) => { state.thB = angleOf(x, y); }, enabled: () => !lesson.lockAB },
], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('inscribed-angle', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (state.mode === 'free') state.free = G.mul(onCircle(state.thP), 0.55);
    if (v.diameter) state.thB = norm(state.thA + 180);
    state.center = !!v.center;
    state.q = !!v.q;
    state.playing = false;
  }
  lesson.lockAB = !!v.lockAB;
  $('diaBtn').disabled = lesson.lockAB;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  update();
});

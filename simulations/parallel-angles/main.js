'use strict';

/*
 * 平行線と角（中2 B(1) 図形の調べ方）
 * 2本の直線 ℓ・m に直線 n が交わるときの同位角・錯角。ℓ // m なら同位角・錯角は等しく、
 * m をかたむけると等しくなくなる。角を平行移動（同位角）・点対称移動（錯角）して重ねて確かめる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { view: 'corr', alpha: 62, phi: 0, pair: 0, all: false, move: 0 };
const lesson = { answer: 'show', lockParallel: false };

const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4.2, ymax: 4.2 });
const L_Y = 1.6, M_Y = -1.6;

const rad = G.rad;
const nUp = () => ({ x: Math.cos(rad(state.alpha)), y: Math.sin(rad(state.alpha)) });
const mDir = () => ({ x: Math.cos(rad(state.phi)), y: Math.sin(rad(state.phi)) });
const P = () => G.intersect({ x: 0, y: 0 }, nUp(), { x: 0, y: L_Y }, { x: 1, y: L_Y });
const Q = () => G.intersect({ x: 0, y: 0 }, nUp(), { x: 0, y: M_Y }, G.add({ x: 0, y: M_Y }, mDir()));
const parallel = () => Math.abs(state.phi) < 0.05;

// 角は「交わる直線 n の向き（上 +1／下 −1）」と「ℓ・m の向き（右 +1／左 −1）」で表す
const PAIRS = {
  corr: [[[1, 1], [1, 1]], [[1, -1], [1, -1]], [[-1, 1], [-1, 1]], [[-1, -1], [-1, -1]]],
  alt: [[[-1, -1], [1, 1]], [[-1, 1], [1, -1]]],
};
const pairList = () => PAIRS[state.view];
const curPair = () => pairList()[state.pair % pairList().length];

function dirs(at, [s, t]) {
  const n = G.mul(nUp(), s);
  const base = at === 'P' ? { x: t, y: 0 } : G.mul(mDir(), t);
  return [n, base];
}
function angleDeg([u, v]) {
  return G.angleAt(u, { x: 0, y: 0 }, v);
}

// 扇形（中心 c、向き u と v の間の小さい方の角）
function wedge(c, u, v, color, alpha, rpx = 36) {
  const { ctx } = plane;
  const a1 = Math.atan2(u.y, u.x);
  let d = Math.atan2(v.y, v.x) - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(plane.X(c.x), plane.Y(c.y));
  ctx.arc(plane.X(c.x), plane.Y(c.y), rpx, -a1, -(a1 + d), d > 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha * 3);
  ctx.beginPath();
  ctx.arc(plane.X(c.x), plane.Y(c.y), rpx, -a1, -(a1 + d), d > 0);
  ctx.stroke();
  ctx.restore();
  return a1 + d / 2;
}

function labelAt(c, midAngle, str, color, gap = 54) {
  plane.text(str, c.x, c.y, { dx: Math.cos(midAngle) * gap, dy: -Math.sin(midAngle) * gap, align: 'center', bold: true, size: 16, color });
}

function draw() {
  plane.begin();
  const p = P(), q = Q();
  const color = state.view === 'corr' ? COLORS.main : COLORS.warm;
  // 直線
  plane.line(-1, L_Y, 1, L_Y, { color: COLORS.ink, width: 3 });
  plane.line(0, M_Y, mDir().x, M_Y + mDir().y, { color: parallel() ? COLORS.ink : COLORS.red, width: 3 });
  plane.line(0, 0, nUp().x, nUp().y, { color: COLORS.second, width: 3 });
  const r = plane.r;
  plane.text('ℓ', r.xmin + 0.3, L_Y, { dy: -14, bold: true, size: 18 });
  plane.text('m', r.xmin + 0.3, M_Y + (r.xmin + 0.3) * Math.tan(rad(state.phi)), { dy: -14, bold: true, size: 18, color: parallel() ? COLORS.ink : COLORS.red });
  const nTop = G.add({ x: 0, y: 0 }, G.mul(nUp(), (r.ymax - 0.4) / nUp().y));
  plane.text('n', nTop.x, nTop.y, { dx: 14, bold: true, size: 18, color: COLORS.second });

  // 8つの角
  if (state.all) {
    for (const at of ['P', 'Q']) {
      for (const s of [1, -1]) for (const t of [1, -1]) {
        const [u, v] = dirs(at, [s, t]);
        const m = Math.atan2(u.y + v.y, u.x + v.x);
        const c = at === 'P' ? p : q;
        const val = lesson.answer === 'show' ? `${fmt(angleDeg([u, v]), 0)}°` : '';
        if (val) plane.text(val, c.x, c.y, { dx: Math.cos(m) * 64, dy: -Math.sin(m) * 64, align: 'center', size: 13, color: COLORS.soft, bold: true });
      }
    }
  }

  // 注目する2つの角
  const [ka, kb] = curPair();
  const [ua, va] = dirs('P', ka);
  const [ub, vb] = dirs('Q', kb);
  const ma = wedge(p, ua, va, color, 0.28);
  const mb = wedge(q, ub, vb, COLORS.third, 0.28);
  const show = lesson.answer === 'show';
  labelAt(p, ma, show ? `a ${fmt(angleDeg([ua, va]), 0)}°` : 'a', color);
  labelAt(q, mb, show ? `b ${fmt(angleDeg([ub, vb]), 0)}°` : 'b', COLORS.third);

  // 角 b を a のところへ動かす（同位角は平行移動、錯角は PQ の中点を中心に180°回転）
  if (state.move > 0) {
    const t = state.move;
    let c, u, v;
    if (state.view === 'corr') {
      c = G.lerp(q, p, t); u = ub; v = vb;
    } else {
      const M = G.mid(p, q);
      c = G.rotate(q, M, Math.PI * t);
      u = G.rotate(ub, { x: 0, y: 0 }, Math.PI * t);
      v = G.rotate(vb, { x: 0, y: 0 }, Math.PI * t);
    }
    wedge(c, u, v, COLORS.third, 0.45, 36);
    plane.point(c.x, c.y, { r: 4, color: COLORS.third });
  }

  plane.point(p.x, p.y, { r: 5, color: COLORS.ink, label: 'P', dx: -22, dy: -6 });
  plane.point(q.x, q.y, { r: 5, color: COLORS.ink, label: 'Q', dx: -22, dy: -6 });
  // ドラッグの取っ手
  const h = handleN();
  plane.point(h.x, h.y, { r: 9, color: COLORS.second, halo: 'rgba(35,136,91,0.18)' });
  if (!lesson.lockParallel) {
    const hm = handleM();
    plane.point(hm.x, hm.y, { r: 9, color: parallel() ? COLORS.ink : COLORS.red, halo: 'rgba(31,41,51,0.12)' });
  }
}
const redraw = redrawer(draw);

function handleN() { return G.mul(nUp(), 3.3); }
function handleM() { const x = 4.6; return { x, y: M_Y + x * Math.tan(rad(state.phi)) }; }

function update() {
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
  $('allChk').checked = state.all;
  const [ka, kb] = curPair();
  const a = angleDeg(dirs('P', ka)), b = angleDeg(dirs('Q', kb));
  const word = state.view === 'corr' ? '同位角' : '錯角';
  $('readout').innerHTML = `${word}　∠a ＝ <b></b>　∠b ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  const hidden = lesson.answer !== 'show';
  hideable(bs[0], `${fmt(a, 0)}°`, hidden);
  hideable(bs[1], `${fmt(b, 0)}°`, hidden);
  $('status').innerHTML = parallel()
    ? 'ℓ と m は <b>平行</b>（ℓ // m）'
    : `ℓ と m は平行ではない（m が <b>${fmt(Math.abs(state.phi), 0)}°</b> かたむいている）`;
  $('hint').textContent = state.view === 'corr'
    ? '角 b を直線 n にそって動かすと、角 a にぴったり重なるかな？'
    : '角 b を点 P と Q の中点を中心に 180° 回すと、角 a にぴったり重なるかな？';
  $('parallelBtn').disabled = parallel();
  $('tiltBtn').disabled = lesson.lockParallel;
  $('parallelBtn').hidden = lesson.lockParallel;
  $('tiltBtn').hidden = lesson.lockParallel;
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => {
  state.view = b.dataset.view; state.pair = 0; state.move = 0; update();
}));
$('pairBtn').addEventListener('click', () => { state.pair = (state.pair + 1) % pairList().length; state.move = 0; update(); });
$('allChk').addEventListener('change', (e) => { state.all = e.target.checked; update(); });
$('parallelBtn').addEventListener('click', () => { state.phi = 0; state.move = 0; update(); });
$('tiltBtn').addEventListener('click', () => { state.phi = state.phi > 0 ? -12 : 12; state.move = 0; update(); });

let anim = null;
$('moveBtn').addEventListener('click', () => {
  const from = state.move >= 1 ? 1 : 0, to = 1 - from;
  const start = performance.now();
  cancelAnimationFrame(anim);
  const step = (now) => {
    const k = Math.min(1, (now - start) / 1200);
    state.move = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
    redraw();
    if (k < 1) anim = requestAnimationFrame(step);
    else { state.move = to; update(); }
  };
  anim = requestAnimationFrame(step);
});

draggable(plane, [
  {
    get: handleN,
    set: (x, y) => {
      let a = G.deg(Math.atan2(y, x));
      if (a < 0) a += 180;
      state.alpha = Math.max(30, Math.min(150, Math.round(a)));
      state.move = 0;
    },
  },
  {
    get: handleM,
    set: (x, y) => {
      let a = G.deg(Math.atan2(y - M_Y, Math.max(1, x)));
      a = Math.max(-25, Math.min(25, Math.round(a)));
      state.phi = Math.abs(a) <= 1 ? 0 : a; // 平行の近くでは平行にそろえる
      state.move = 0;
    },
    enabled: () => !lesson.lockParallel,
  },
], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('parallel-angles', (v, { entered }) => {
  if (entered) {
    if (v.view) state.view = v.view;
    if (v.start === 'parallel') state.phi = 0;
    if (v.start === 'tilt') state.phi = 12;
    state.pair = 0;
    state.move = 0;
    state.all = !!v.all;
  }
  lesson.lockParallel = !!v.lockParallel;
  if (lesson.lockParallel) state.phi = 0;
  document.querySelectorAll('#viewSeg button').forEach((b) => { b.disabled = !!v.view && !!v.viewLock && b.dataset.view !== v.view; });
  lesson.answer = v.answer;
  update();
});

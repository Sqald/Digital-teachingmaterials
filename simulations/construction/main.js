'use strict';

/*
 * 基本の作図（中1 B(1) 平面図形）
 * 垂直二等分線・角の二等分線・垂線を、コンパスと定規の手順で1つずつかく。
 * 点を動かしても、手順どおりにかけば同じ性質（等しい長さ・直角・等しい角）が成り立つ。
 */

const { Plane, Sketch, predictTools, draggable, COLORS, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const ARC = '#8a4fd1';

const state = {
  kind: 'bisector',
  stage: 0,
  anim: 1,   // いまの手順のかきかけ（0〜1）
  marks: true,
  A: { x: -3, y: -1.5 }, B: { x: 3, y: 0.5 },          // 垂直二等分線
  O: { x: -4.5, y: -2.5 }, X: { x: 4.5, y: -2.5 }, Y: { x: 2, y: 3.5 }, // 角
  L1: { x: -6, y: -0.5 }, L2: { x: 6, y: 0.5 }, P: { x: -0.5, y: 2.5 }, // 垂線
};

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -5, ymax: 5 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// ---------- 幾何の計算 ----------

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ang = (c, p) => Math.atan2(p.y - c.y, p.x - c.x);

function circles(c1, r1, c2, r2) {
  const d = dist(c1, c2);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d === 0) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = c1.x + (a * (c2.x - c1.x)) / d, my = c1.y + (a * (c2.y - c1.y)) / d;
  const ox = (-(c2.y - c1.y) * h) / d, oy = ((c2.x - c1.x) * h) / d;
  return [{ x: mx + ox, y: my + oy }, { x: mx - ox, y: my - oy }];
}

function circleLine(c, r, p1, p2) {
  const d = sub(p2, p1);
  const L = Math.hypot(d.x, d.y);
  const u = { x: d.x / L, y: d.y / L };
  const t0 = (c.x - p1.x) * u.x + (c.y - p1.y) * u.y;
  const foot = { x: p1.x + u.x * t0, y: p1.y + u.y * t0 };
  const h = dist(c, foot);
  if (h > r) return [];
  const k = Math.sqrt(r * r - h * h);
  return [{ x: foot.x - u.x * k, y: foot.y - u.y * k }, { x: foot.x + u.x * k, y: foot.y + u.y * k }];
}

// ---------- かく部品 ----------

// 中心 c・半径 r の円のうち、targets のまわりだけ弧をかく（p はかきかけの割合）
function arcs(c, r, targets, p = 1, span = 0.38) {
  const { ctx } = plane;
  ctx.save();
  ctx.strokeStyle = ARC;
  ctx.lineWidth = 2;
  for (const t of targets) {
    const a = ang(c, t);
    ctx.beginPath();
    ctx.arc(plane.X(c.x), plane.Y(c.y), Math.max(0, r * plane.sx), -(a - span), -(a - span + 2 * span * p), true);
    ctx.stroke();
  }
  ctx.restore();
  // コンパスの針と半径
  if (p < 1) {
    const t = targets[0];
    const a = ang(c, t) - span + 2 * span * p;
    plane.segment(c.x, c.y, c.x + r * Math.cos(a), c.y + r * Math.sin(a), { color: ARC, width: 1.2, dash: [3, 3] });
  }
}

function pt(p, name, color = COLORS.ink, opts = {}) {
  plane.point(p.x, p.y, { r: opts.r || 5, color, label: name, labelColor: color, ...opts });
}

function tick(a, b, n = 1) {
  // 線分 ab のまん中に、等しい長さの印（短い線 n 本）
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const d = sub(b, a);
  const L = Math.hypot(d.x, d.y);
  const u = { x: d.x / L, y: d.y / L };
  const nrm = { x: -u.y, y: u.x };
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 0.15;
    const c = { x: m.x + u.x * o, y: m.y + u.y * o };
    plane.segment(c.x - nrm.x * 0.18, c.y - nrm.y * 0.18, c.x + nrm.x * 0.18, c.y + nrm.y * 0.18, { color: COLORS.red, width: 2 });
  }
}

function rightMark(at, dir1, dir2) {
  const s = 0.35;
  const u = (d) => { const l = Math.hypot(d.x, d.y); return { x: d.x / l * s, y: d.y / l * s }; };
  const a = u(dir1), b = u(dir2);
  plane.poly([[at.x + a.x, at.y + a.y], [at.x + a.x + b.x, at.y + a.y + b.y], [at.x + b.x, at.y + b.y]], { color: COLORS.red, width: 1.8 });
}

function angleMark(c, p1, p2, r = 0.9, n = 1) {
  const { ctx } = plane;
  let a1 = ang(c, p1), a2 = ang(c, p2);
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  ctx.save();
  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(plane.X(c.x), plane.Y(c.y), (r + i * 0.15) * plane.sx, -a1, -(a1 + d), d > 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- 作図ごとの手順 ----------

const KINDS = {
  bisector: {
    goal: '線分 AB の垂直二等分線をかく',
    steps: ['点 A を中心に、AB の半分より長い半径の円をかく', '点 B を中心に、同じ半径の円をかく', '2つの円の交点を P・Q とする', '直線 PQ をひく'],
    why: 'P・Q はどちらも A・B から等しい距離にある点です。AP＝BP、AQ＝BQ なので、直線 PQ は AB の垂直二等分線になります。',
    draw(st, p) {
      const { A, B } = state;
      const r = dist(A, B) * 0.72;
      const [P, Q] = circles(A, r, B, r);
      plane.segment(A.x, A.y, B.x, B.y, { color: COLORS.ink, width: 3 });
      if (st >= 1) arcs(A, r, [P, Q], st === 1 ? p : 1);
      if (st >= 2) arcs(B, r, [P, Q], st === 2 ? p : 1);
      if (st >= 3) { pt(P, 'P', ARC); pt(Q, 'Q', ARC, { dy: 22 }); }
      if (st >= 4) {
        plane.line(P.x, P.y, Q.x, Q.y, { color: COLORS.warm, width: 3 });
        const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        if (state.marks) {
          tick(A, M, 1); tick(M, B, 1);
          rightMark(M, sub(B, M), sub(P, M));
          plane.segment(A.x, A.y, P.x, P.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
          plane.segment(B.x, B.y, P.x, P.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
          tick(A, P, 2); tick(B, P, 2);
        }
      }
      pt(A, 'A', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)' });
      pt(B, 'B', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)' });
    },
    handles: ['A', 'B'],
  },
  angle: {
    goal: '∠XOY の二等分線をかく',
    steps: ['点 O を中心に円をかき、OX・OY との交点を A・B とする', '点 A を中心に円をかく', '点 B を中心に、同じ半径の円をかく。交点を P とする', '半直線 OP をひく'],
    why: 'OA＝OB、AP＝BP、OP は共通なので、△OAP と △OBP は合同です。だから ∠AOP＝∠BOP になります。',
    draw(st, p) {
      const { O, X, Y } = state;
      const r = Math.min(dist(O, X), dist(O, Y)) * 0.45;
      const u = (q) => { const d = sub(q, O); const l = Math.hypot(d.x, d.y); return { x: O.x + (d.x / l) * r, y: O.y + (d.y / l) * r }; };
      const A = u(X), B = u(Y);
      const s = dist(A, B) * 0.8;
      const cand = circles(A, s, B, s);
      const P = cand.sort((a, b) => dist(b, O) - dist(a, O))[0];
      const far = (q) => { const d = sub(q, O); return { x: O.x + d.x * 3, y: O.y + d.y * 3 }; };
      plane.segment(O.x, O.y, far(X).x, far(X).y, { color: COLORS.ink, width: 3 });
      plane.segment(O.x, O.y, far(Y).x, far(Y).y, { color: COLORS.ink, width: 3 });
      if (st >= 1) { arcs(O, r, [A, B], st === 1 ? p : 1, 0.25); if (st > 1 || p === 1) { pt(A, 'A', ARC); pt(B, 'B', ARC); } }
      if (st >= 2 && P) arcs(A, s, [P], st === 2 ? p : 1);
      if (st >= 3 && P) { arcs(B, s, [P], st === 3 ? p : 1); if (st > 3 || p === 1) pt(P, 'P', ARC); }
      if (st >= 4 && P) {
        const E = far(P);
        plane.segment(O.x, O.y, E.x, E.y, { color: COLORS.warm, width: 3 });
        if (state.marks) { angleMark(O, X, P, 1.1, 1); angleMark(O, P, Y, 1.1, 1); }
      }
      pt(O, 'O', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)', dy: 22 });
      pt(X, 'X', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)' });
      pt(Y, 'Y', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)' });
    },
    handles: ['O', 'X', 'Y'],
  },
  perp: {
    goal: '点 P を通る、直線 ℓ の垂線をかく',
    steps: ['点 P を中心に円をかき、ℓ との交点を A・B とする', '点 A を中心に円をかく', '点 B を中心に、同じ半径の円をかく。交点を Q とする', '直線 PQ をひく'],
    why: '直線 PQ は線分 AB の垂直二等分線になっているので、ℓ に垂直です。',
    draw(st, p) {
      const { L1, L2, P } = state;
      plane.line(L1.x, L1.y, L2.x, L2.y, { color: COLORS.ink, width: 3 });
      plane.text('ℓ', L2.x, L2.y, { dx: 10, dy: -12, bold: true, size: 18 });
      const d0 = Math.abs((L2.x - L1.x) * (L1.y - P.y) - (L1.x - P.x) * (L2.y - L1.y)) / dist(L1, L2);
      const r = Math.max(1.2, d0 * 1.5);
      const [A, B] = circleLine(P, r, L1, L2);
      if (A) {
        const s = dist(A, B) * 0.8;
        const Q = circles(A, s, B, s).sort((a, b) => dist(b, P) - dist(a, P))[0];
        if (st >= 1) { arcs(P, r, [A, B], st === 1 ? p : 1, 0.3); if (st > 1 || p === 1) { pt(A, 'A', ARC, { dy: 22 }); pt(B, 'B', ARC, { dy: 22 }); } }
        if (st >= 2) arcs(A, s, [Q], st === 2 ? p : 1);
        if (st >= 3) { arcs(B, s, [Q], st === 3 ? p : 1); if (st > 3 || p === 1) pt(Q, 'Q', ARC, { dy: 22 }); }
        if (st >= 4) {
          plane.line(P.x, P.y, Q.x, Q.y, { color: COLORS.warm, width: 3 });
          if (state.marks) {
            const H = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
            rightMark(H, sub(B, H), sub(P, H));
          }
        }
      }
      pt(P, 'P', COLORS.main, { r: 7, halo: 'rgba(31,122,209,0.2)' });
      pt(L1, '', COLORS.main, { r: 6, halo: 'rgba(31,122,209,0.2)' });
      pt(L2, '', COLORS.main, { r: 6, halo: 'rgba(31,122,209,0.2)' });
    },
    handles: ['P', 'L1', 'L2'],
  },
};

const kind = () => KINDS[state.kind];

function draw() {
  plane.begin();
  kind().draw(state.stage, state.anim);
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const k = kind();
  document.querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('active', b.dataset.kind === state.kind));
  $('goal').textContent = k.goal;
  $('stepsList').innerHTML = k.steps.map((s, i) => `<li class="${i + 1 < state.stage ? 'done' : i + 1 === state.stage ? 'now' : ''}">${s}</li>`).join('');
  $('prevBtn').disabled = state.stage <= 0;
  $('nextBtn').disabled = state.stage >= k.steps.length;
  $('allBtn').disabled = state.stage >= k.steps.length;
  $('marksChk').checked = state.marks;
  $('why').textContent = state.stage >= k.steps.length ? k.why : 'どうしてこの手順でかけるのか、考えてみよう。';
  redraw();
}

function go(stage, animate) {
  state.stage = Math.max(0, Math.min(kind().steps.length, stage));
  update();
  if (!animate) { state.anim = 1; redraw(); return; }
  const start = performance.now();
  const step = (now) => {
    state.anim = Math.min(1, (now - start) / 900);
    redraw();
    if (state.anim < 1) requestAnimationFrame(step);
  };
  state.anim = 0;
  requestAnimationFrame(step);
}

// ---------- 操作 ----------

document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.kind; sketch.clear(); go(startStage, false); }));
$('prevBtn').addEventListener('click', () => go(state.stage - 1, false));
$('nextBtn').addEventListener('click', () => go(state.stage + 1, true));
$('allBtn').addEventListener('click', () => go(kind().steps.length, false));
$('marksChk').addEventListener('change', (e) => { state.marks = e.target.checked; update(); });

const handle = (key) => ({
  get: () => state[key],
  set: (x, y) => {
    const p = { x: snap(x, 0.5), y: snap(y, 0.5) };
    // 点が重なったり、点 P が直線の上にのったりしないように
    if (key === 'P') {
      const { L1, L2 } = state;
      const cross = (L2.x - L1.x) * (p.y - L1.y) - (L2.y - L1.y) * (p.x - L1.x);
      if (Math.abs(cross) / dist(L1, L2) < 0.5) return;
    }
    const others = kind().handles.filter((h) => h !== key).map((h) => state[h]);
    if (others.some((o) => dist(o, p) < 1)) return;
    state[key] = p;
  },
  enabled: () => kind().handles.includes(key) && !sketch.enabled,
});
draggable(plane, ['A', 'B', 'O', 'X', 'Y', 'P', 'L1', 'L2'].map(handle), () => redraw());

let startStage = 0;
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('construction', (v, { entered }) => {
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.disabled = !!v.kind && !!v.kindLock && b.dataset.kind !== v.kind; });
  startStage = v.process === 'all' ? 99 : 0;
  if (entered) {
    if (v.kind) state.kind = v.kind;
    state.marks = !!v.marks;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    go(startStage, false);
  }
  predict.apply(v.predict, entered);
  update();
});

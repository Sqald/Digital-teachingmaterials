'use strict';

/*
 * 2次曲線（数学C (2) 平面上の曲線）
 * 放物線 y² ＝ 4px：焦点 F(p, 0) と準線 x ＝ −p からの距離が等しい点の軌跡（PF ＝ PH）。
 * 楕円 x²/a² ＋ y²/b² ＝ 1（a ＞ b）：2つの焦点 F(c, 0)・F′(−c, 0) からの距離の和が 2a（c ＝ √(a² − b²)）。
 * 双曲線 x²/a² − y²/b² ＝ 1：2つの焦点からの距離の差が 2a（c ＝ √(a² ＋ b²)）。漸近線 y ＝ ±(b/a)x。
 * P は媒介変数 t で動かす：放物線 (pt², 2pt)、楕円 (a cos t, b sin t)、双曲線 (±a/cos t, b tan t)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const RANGE = { parabola: [-2.2, 2.2], ellipse: [0, 2 * Math.PI], hyperbola: [-1.25, 1.25] };
const state = { kind: 'ellipse', p: 1, a: 4, b: 3, t: 0.9, branch: 1, trace: [], curve: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -5.5, ymax: 5.5 });
const SL = {
  parabola: [['p', 0.5, 3, 0.5]],
  ellipse: [['a', 1, 6, 0.5], ['b', 0.5, 6, 0.5]],
  hyperbola: [['a', 0.5, 4, 0.5], ['b', 0.5, 4, 0.5]],
};

function geo() {
  const { kind, p, a, b } = state;
  if (kind === 'parabola') return { F1: { x: p, y: 0 } };
  if (kind === 'ellipse') {
    const big = Math.max(a, b), small = Math.min(a, b);
    const c = Math.sqrt(big * big - small * small);
    // a ＜ b のときは焦点が y 軸の上
    return a >= b ? { F1: { x: c, y: 0 }, F2: { x: -c, y: 0 }, c, major: 2 * a } : { F1: { x: 0, y: c }, F2: { x: 0, y: -c }, c, major: 2 * b };
  }
  const c = Math.sqrt(a * a + b * b);
  return { F1: { x: c, y: 0 }, F2: { x: -c, y: 0 }, c };
}
function at(t, branch = state.branch) {
  const { kind, p, a, b } = state;
  if (kind === 'parabola') return { x: p * t * t, y: 2 * p * t };
  if (kind === 'ellipse') return { x: a * Math.cos(t), y: b * Math.sin(t) };
  return { x: (branch * a) / Math.cos(t), y: b * Math.tan(t) * branch };
}

function curve(branch) {
  const [lo, hi] = state.kind === 'hyperbola' ? [-1.45, 1.45] : state.kind === 'parabola' ? [-4, 4] : RANGE.ellipse;
  const pts = [];
  for (let i = 0; i <= 300; i++) { const q = at(lo + ((hi - lo) * i) / 300, branch); pts.push([q.x, q.y]); }
  return pts;
}

function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const g = geo();
  const { kind, a, b, p } = state;
  if (kind === 'hyperbola') {
    plane.line(0, 0, a, b, { color: COLORS.soft, width: 1.5, dash: [6, 4] });
    plane.line(0, 0, a, -b, { color: COLORS.soft, width: 1.5, dash: [6, 4] });
    plane.rect(-a, -b, a, b, { stroke: 'rgba(91,102,114,0.4)', width: 1, dash: [3, 3] });
  }
  if (kind === 'parabola') plane.segment(-p, plane.r.ymin, -p, plane.r.ymax, { color: COLORS.third, width: 2.5 });
  if (state.curve) {
    plane.poly(curve(1), { color: COLORS.main, width: 3, clip: true });
    if (kind === 'hyperbola') plane.poly(curve(-1), { color: COLORS.main, width: 3, clip: true });
  }
  if (state.trace.length > 1) {
    // 軌跡（双曲線は枝ごとに分ける。NaN が枝の切れ目）
    let seg = [];
    for (const q of state.trace) {
      if (!Number.isFinite(q.x)) { plane.poly(seg, { color: COLORS.red, width: 3.5, clip: true }); seg = []; continue; }
      seg.push([q.x, q.y]);
    }
    plane.poly(seg, { color: COLORS.red, width: 3.5, clip: true });
  }
  const P = at(state.t);
  if (kind === 'parabola') {
    plane.segment(P.x, P.y, -p, P.y, { color: COLORS.third, width: 2.5 });
    plane.segment(P.x, P.y, g.F1.x, g.F1.y, { color: COLORS.warm, width: 2.5 });
    plane.point(-p, P.y, { r: 4.5, color: COLORS.third, label: 'H', labelColor: COLORS.third, dx: -14, align: 'right' });
  } else {
    plane.segment(P.x, P.y, g.F1.x, g.F1.y, { color: COLORS.warm, width: 2.5 });
    plane.segment(P.x, P.y, g.F2.x, g.F2.y, { color: COLORS.second, width: 2.5 });
  }
  plane.point(g.F1.x, g.F1.y, { r: 6, color: COLORS.warm, label: 'F', labelColor: COLORS.warm, dy: 22 });
  if (g.F2) plane.point(g.F2.x, g.F2.y, { r: 6, color: COLORS.second, label: 'F′', labelColor: COLORS.second, dy: 22 });
  plane.point(P.x, P.y, { r: 7.5, color: COLORS.red, halo: 'rgba(208,64,43,0.15)', label: 'P', labelColor: COLORS.red });
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st] of SL[state.kind]) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => {
      state[k] = Number(e.target.value);
      state.trace = [];
      update();
    });
    $('sliders').append(row);
  }
}

const sq = (v) => fmt(v * v, 2);
function update() {
  document.querySelectorAll('#kindSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.k === state.kind));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    row.querySelector('input').value = state[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = fmt(state[k], 1);
  }
  $('curveChk').checked = state.curve;
  const g = geo();
  const P = at(state.t);
  const hidden = lesson.answer !== 'show';
  const { kind, p, a, b } = state;
  const d1 = Math.hypot(P.x - g.F1.x, P.y - g.F1.y);
  const d2 = g.F2 ? Math.hypot(P.x - g.F2.x, P.y - g.F2.y) : Math.abs(P.x + p);
  if (kind === 'parabola') {
    $('formula').innerHTML = `<i>y</i><sup>2</sup> ＝ ${fmt(4 * p, 1)}<i>x</i>`;
    $('readout').innerHTML = `焦点 F(${fmt(p, 1)}, 0)　準線 x ＝ ${fmt(-p, 1)}<br>PF ＝ ${fmt(d1, 2)}　PH ＝ ${fmt(d2, 2)}<br>PF と PH の関係：<b></b>`;
    hideable($('readout').querySelector('b'), 'いつも等しい（PF ＝ PH）', hidden);
    $('note').textContent = '焦点 F と準線（紫の直線）から等しい距離にある点の集まりが放物線。';
  } else if (kind === 'ellipse') {
    $('formula').innerHTML = `<span class="frac"><span><i>x</i>²</span><span>${sq(a)}</span></span> ＋ <span class="frac"><span><i>y</i>²</span><span>${sq(b)}</span></span> ＝ 1`;
    const circle = Math.abs(a - b) < 1e-9;
    $('readout').innerHTML = `焦点 ${circle ? '2つが原点で重なる（円）' : `F(${fmt(g.F1.x, 2)}, ${fmt(g.F1.y, 2)})・F′(${fmt(g.F2.x, 2)}, ${fmt(g.F2.y, 2)})`}<br>PF ＝ ${fmt(d1, 2)}　PF′ ＝ ${fmt(d2, 2)}<br>PF ＋ PF′ ＝ <b></b>`;
    hideable($('readout').querySelector('b'), `${fmt(d1 + d2, 2)}（いつも長軸の長さ ${fmt(g.major, 1)}）`, hidden);
    $('note').textContent = '2つのピンに糸をかけ、ぴんと張って鉛筆を動かすと楕円がかける。糸の長さが PF ＋ PF′。';
  } else {
    $('formula').innerHTML = `<span class="frac"><span><i>x</i>²</span><span>${sq(a)}</span></span> − <span class="frac"><span><i>y</i>²</span><span>${sq(b)}</span></span> ＝ 1`;
    $('readout').innerHTML = `焦点 F(${fmt(g.c, 2)}, 0)・F′(${fmt(-g.c, 2)}, 0)<br>PF ＝ ${fmt(d1, 2)}　PF′ ＝ ${fmt(d2, 2)}<br>|PF − PF′| ＝ <b></b><br>漸近線 y ＝ ±${fmt(b / a, 2)}x`;
    hideable($('readout').querySelector('b'), `${fmt(Math.abs(d1 - d2), 2)}（いつも 2a ＝ ${fmt(2 * a, 1)}）`, hidden);
    $('note').textContent = '2つの焦点からの距離の差が一定の点の集まり。2つの枝があり、遠くでは漸近線（点線）に近づく。';
  }
  redraw();
}

// ---------- 操作 ----------
let anim = null;
function stop() { if (anim) cancelAnimationFrame(anim); anim = null; }
$('traceBtn').addEventListener('click', () => {
  stop();
  state.trace = [];
  const [lo, hi] = RANGE[state.kind];
  const branches = state.kind === 'hyperbola' ? [1, -1] : [1];
  let bi = 0;
  state.branch = branches[0];
  state.t = lo;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    state.t += dt * (hi - lo) / 4;
    if (state.t > hi) {
      bi++;
      if (bi >= branches.length) { state.t = hi; update(); anim = null; return; }
      state.branch = branches[bi];
      state.t = lo;
      state.trace.push({ x: NaN, y: NaN });
    }
    const q = at(state.t);
    state.trace.push(q);
    update();
    anim = requestAnimationFrame(tick);
  };
  anim = requestAnimationFrame(tick);
});
$('clearBtn').addEventListener('click', () => { stop(); state.trace = []; update(); });
$('curveChk').addEventListener('change', (e) => { state.curve = e.target.checked; update(); });
document.querySelectorAll('#kindSeg button').forEach((bt) => bt.addEventListener('click', () => { stop(); setKind(bt.dataset.k); update(); }));
function setKind(k) {
  state.kind = k;
  state.trace = [];
  state.branch = 1;
  state.t = k === 'ellipse' ? 0.9 : 0.6;
  if (k === 'ellipse') { state.a = 4; state.b = 3; }
  if (k === 'hyperbola') { state.a = 2; state.b = 1.5; }
  buildSliders();
}
// P のドラッグ：いちばん近い t をさがす
draggable(plane, [{
  get: () => at(state.t),
  set: (x, y) => {
    stop();
    const [lo, hi] = RANGE[state.kind];
    let best = state.t, bd = Infinity, bb = state.branch;
    for (const br of state.kind === 'hyperbola' ? [1, -1] : [1]) {
      for (let i = 0; i <= 400; i++) {
        const t = lo + ((hi - lo) * i) / 400;
        const q = at(t, br);
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < bd) { bd = d; best = t; bb = br; }
      }
    }
    state.t = best; state.branch = bb;
  },
}], () => update());
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('conic-sections', (v, { entered }) => {
  if (entered) {
    stop();
    if (v.kind) setKind(v.kind);
    for (const k of ['p', 'a', 'b']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && Number.isFinite(x) && x > 0) state[k] = x;
    }
    state.curve = !!v.curve;
  }
  document.querySelectorAll('#kindSeg button').forEach((bt) => { bt.disabled = !!v.kind && !!v.kindLock && bt.dataset.k !== v.kind; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

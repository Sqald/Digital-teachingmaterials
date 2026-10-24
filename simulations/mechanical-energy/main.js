'use strict';

/*
 * 力学的エネルギーの保存（中3 理1-(5)・(7)）
 * ふりこやジェットコースターで、位置エネルギーと運動エネルギーが移り変わる。
 * まさつがなければ合計（力学的エネルギー）は一定で、はじめと同じ高さまで上がる。
 * くぎに糸をかけても、おもりは同じ高さまで上がる。
 */

const { Plane, Sketch, draggable, COLORS, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const G = 9.8;
const DAMP = 0.22; // まさつ・空気の抵抗の強さ

// ふりこ
const PIVOT = { x: 0, y: 2.6 };
const LEN = 2.2;
const PEG_DEPTH = 1.1;
const LOW = PIVOT.y - LEN; // いちばん低い位置の高さ

// コースターのレール（点を通るなめらかな曲線）
const TRACK = (() => {
  const P = [[-4.6, 4.2], [-4.1, 3.6], [-3, 1.7], [-1.6, 0.3], [-0.2, 1.3], [0.8, 1.9], [2, 0.6], [3.2, 1.4], [4.1, 3.4], [4.6, 4.2]];
  const pts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  pts.push({ x: P[P.length - 1][0], y: P[P.length - 1][1] });
  let s = 0;
  pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); p.s = s; });
  return { pts, length: s, low: Math.min(...pts.map((p) => p.y)) };
})();

function trackAt(s) {
  const pts = TRACK.pts;
  s = Math.max(0, Math.min(TRACK.length, s));
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= s) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi];
  const t = (s - a.s) / (b.s - a.s || 1);
  const ds = b.s - a.s || 1;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, sin: (b.y - a.y) / ds, cos: (b.x - a.x) / ds };
}

const state = {
  mode: 'pendulum',
  running: false,
  speed: 1,
  friction: false,
  peg: false,
  line: true,
  // ふりこ
  th0: -50,     // はなす角度 [°]（左がマイナス）
  th: 0, om: 0, onPeg: false,
  // コースター
  s0: 0.9, s: 0, v: 0,
  e0: 1, loss: 0,
};
const lesson = { bars: 'show' };

const plane = new Plane($('plane'), { xmin: -4.8, xmax: 4.8, ymin: -0.3, ymax: 4.6 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

// ---------- 位置と高さ ----------

function ballPos() {
  if (state.mode === 'coaster') return trackAt(state.s);
  if (state.onPeg) {
    const l2 = LEN - PEG_DEPTH;
    return { x: PIVOT.x + l2 * Math.sin(state.th), y: PIVOT.y - PEG_DEPTH - l2 * Math.cos(state.th) };
  }
  return { x: PIVOT.x + LEN * Math.sin(state.th), y: PIVOT.y - LEN * Math.cos(state.th) };
}
const lowest = () => (state.mode === 'coaster' ? TRACK.low : LOW);
const height = () => ballPos().y - lowest();
function speed() {
  if (state.mode === 'coaster') return Math.abs(state.v);
  return Math.abs(state.om) * (state.onPeg ? LEN - PEG_DEPTH : LEN);
}
// 質量 1 あたりのエネルギー
const potential = () => G * height();
const kinetic = () => 0.5 * speed() ** 2;

function resetMotion() {
  state.running = false;
  // くぎを使うときは、左からはなす（くぎは真下の右側で糸にかかる）
  if (state.peg) state.th0 = -Math.max(10, Math.abs(state.th0));
  state.th = (state.th0 * Math.PI) / 180;
  state.om = 0;
  state.onPeg = false;
  state.s = state.s0;
  state.v = 0;
  state.loss = 0;
  state.e0 = potential() + kinetic();
  update();
}

// ---------- 動き ----------

function stepPendulum(dt) {
  const c = state.friction ? DAMP : 0;
  const before = state.th;
  if (!state.onPeg) {
    state.om += (-(G / LEN) * Math.sin(state.th) - c * state.om) * dt;
    state.th += state.om * dt;
    // 糸が真下をこえて右へ行くとき、くぎにかかる
    if (state.peg && before < 0 && state.th >= 0) {
      state.onPeg = true;
      state.om *= LEN / (LEN - PEG_DEPTH);
      state.th = 0;
    }
  } else {
    const l2 = LEN - PEG_DEPTH;
    state.om += (-(G / l2) * Math.sin(state.th) - c * state.om) * dt;
    state.th += state.om * dt;
    if (state.th < 0) {
      state.onPeg = false;
      state.om *= l2 / LEN;
      state.th = 0;
    }
  }
}

function stepCoaster(dt) {
  const c = state.friction ? DAMP : 0;
  const p = trackAt(state.s);
  state.v += (-G * p.sin - c * state.v) * dt;
  state.s += state.v * dt;
  if (state.s <= 0 || state.s >= TRACK.length) { state.s = Math.max(0, Math.min(TRACK.length, state.s)); state.v = -state.v; }
}

let last = 0;
function loop(now) {
  if (!state.running) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) * state.speed;
  last = now;
  const n = 40;
  const before = potential() + kinetic();
  for (let i = 0; i < n; i++) {
    if (state.mode === 'coaster') stepCoaster(dt / n);
    else stepPendulum(dt / n);
  }
  // まさつがないときは、計算の誤差でエネルギーが変わらないようにそろえる
  const after = potential() + kinetic();
  if (!state.friction) fixEnergy(state.e0 - state.loss);
  else state.loss += Math.max(0, before - after);
  update();
  requestAnimationFrame(loop);
}

function fixEnergy(target) {
  const k = target - potential();
  const v = Math.sqrt(Math.max(0, 2 * k));
  if (state.mode === 'coaster') state.v = Math.sign(state.v || 1) * v;
  else state.om = Math.sign(state.om || 1) * v / (state.onPeg ? LEN - PEG_DEPTH : LEN);
}

// ---------- 描画 ----------

function draw() {
  plane.setView(state.mode === 'coaster'
    ? { xmin: -4.8, xmax: 4.8, ymin: -0.5, ymax: 4.6 }
    : { xmin: -3, xmax: 3, ymin: -0.2, ymax: 3 });
  plane.begin();
  const r = plane.r;
  const P = ballPos();
  // 床と高さの目安
  plane.rect(r.xmin, lowest() - 0.25, r.xmax, r.ymin, { fill: '#ece7dc' });
  plane.segment(r.xmin, lowest() - 0.25, r.xmax, lowest() - 0.25, { color: '#a99f88', width: 2 });
  if (state.line) {
    const h0 = lowest() + state.e0 / G;
    plane.segment(r.xmin, h0, r.xmax, h0, { color: COLORS.third, width: 1.8, dash: [8, 6] });
    plane.text('はじめの高さ', r.xmax, h0, { align: 'right', dy: -10, color: COLORS.third, size: 13, bold: true });
  }

  if (state.mode === 'coaster') {
    plane.poly(TRACK.pts.map((p) => [p.x, p.y]), { color: '#5b6672', width: 5 });
    const start = trackAt(state.s0);
    if (!state.running && state.s === state.s0) plane.text('ドラッグで位置を変える', start.x, start.y, { dy: -26, align: 'center', color: COLORS.soft, size: 12 });
    plane.point(P.x + -P.sin * 0.22, P.y + P.cos * 0.22, { r: 13, color: COLORS.red });
  } else {
    // 天井・くぎ・糸
    plane.rect(-1.2, PIVOT.y, 1.2, PIVOT.y + 0.15, { fill: '#8a96a3' });
    const peg = { x: PIVOT.x, y: PIVOT.y - PEG_DEPTH };
    if (state.peg) plane.point(peg.x, peg.y, { r: 5, color: COLORS.ink, label: 'くぎ', align: 'right', dx: -10, dy: 4 });
    if (state.onPeg) {
      plane.segment(PIVOT.x, PIVOT.y, peg.x, peg.y, { color: COLORS.ink, width: 1.5 });
      plane.segment(peg.x, peg.y, P.x, P.y, { color: COLORS.ink, width: 1.5 });
    } else plane.segment(PIVOT.x, PIVOT.y, P.x, P.y, { color: COLORS.ink, width: 1.5 });
    plane.segment(0, PIVOT.y, 0, LOW - 0.15, { color: COLORS.grid, width: 1, dash: [3, 4] });
    plane.point(P.x, P.y, { r: 15, color: COLORS.red });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function setBar(id, v) {
  $(id).style.height = `${Math.max(0, Math.min(1, v / (state.e0 || 1))) * 100}%`;
}

function update() {
  const U = potential(), K = kinetic();
  setBar('barU', U);
  setBar('barK', K);
  setBar('barE', U + K);
  setBar('barL', state.loss);
  $('lossCol').style.visibility = state.friction ? 'visible' : 'hidden';
  $('barsWrap').classList.toggle('covered', lesson.bars === 'hide');
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === state.speed));
  $('runBtn').textContent = state.running ? '❚❚ 止める' : '▶ 手をはなす';
  $('frictionChk').checked = state.friction;
  $('pegChk').checked = state.peg;
  $('pegLabel').hidden = state.mode !== 'pendulum';
  $('lineChk').checked = state.line;
  $('stageNote').textContent = state.running ? '' : (state.mode === 'pendulum' ? 'おもりをドラッグして、はなす位置を決められます。' : '玉をドラッグして、はなす位置を決められます。');
  $('hint').textContent = state.friction
    ? 'まさつや空気の抵抗があると、力学的エネルギーの一部が熱や音などに変わり、だんだん低くしか上がらなくなります。'
    : state.mode === 'pendulum' && state.peg
      ? 'くぎに糸がかかっても、おもりは、はじめと同じ高さまで上がります。'
      : '高い位置では位置エネルギーが大きく、低い位置では運動エネルギーが大きくなります。';
  redraw();
}

// ---------- 操作 ----------

$('runBtn').addEventListener('click', () => {
  state.running = !state.running;
  if (state.running) { last = performance.now(); requestAnimationFrame(loop); }
  update();
});
$('resetBtn').addEventListener('click', resetMotion);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; sketch.clear(); resetMotion(); }));
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.speed); update(); }));
$('frictionChk').addEventListener('change', (e) => { state.friction = e.target.checked; resetMotion(); });
$('pegChk').addEventListener('change', (e) => { state.peg = e.target.checked; resetMotion(); });
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; update(); });

draggable(plane, [{
  get: ballPos,
  set: (x, y) => {
    if (state.mode === 'pendulum') {
      const a = Math.atan2(x - PIVOT.x, PIVOT.y - y) * 180 / Math.PI;
      state.th0 = Math.max(-80, Math.min(80, snap(a, 5)));
    } else {
      // いちばん近いレール上の点
      let best = TRACK.pts[0];
      for (const p of TRACK.pts) if (Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y)) best = p;
      state.s0 = Math.max(0.6, Math.min(TRACK.length - 0.6, best.s));
    }
    resetMotion();
  },
  enabled: () => !state.running && !sketch.enabled && !positionLocked,
}], () => update());

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

let positionLocked = false;
new ResizeObserver(redraw).observe($('plane'));
resetMotion();

// ---------- 授業の流れ ----------
window.Steps.init('mechanical-energy', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.friction !== 'free') state.friction = v.friction === 'on';
    if (v.peg !== 'free') state.peg = v.peg === 'on';
    state.line = !!v.heightLine;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    resetMotion();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('frictionChk').disabled = v.friction !== 'free';
  $('pegChk').disabled = v.peg !== 'free';
  positionLocked = !!v.positionLock;
  lesson.bars = v.bars;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

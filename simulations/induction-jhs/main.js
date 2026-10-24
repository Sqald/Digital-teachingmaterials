'use strict';

/*
 * 電磁誘導（中2 理1-(3) 電流と磁界）
 * 磁石をコイルに出し入れすると、コイルの中の磁界が変化して誘導電流が流れ、検流計の針がふれる。
 * 磁石を速く動かす・巻数を多くすると電流は大きくなる。近づけるときと遠ざけるときで向きが反対。
 * コイルには、磁石の動きをさまたげる向きの極ができる。
 */

const { Plane, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const N_COLOR = '#d0402b';
const S_COLOR = '#1f7ad1';
const COIL = { x: 2.2, half: 1.3, r: 1 };
const MAG_LEN = 3;
const XMIN = -6.2, XMAX = 6.2; // 磁石の中心が動ける範囲

const state = {
  pole: 1,       // コイルに向けている極（右はし）：N=1
  turns: 100,
  xm: -4.5,      // 磁石の中心
  v: 0,          // 自動で動かすときの速さ
  speed: 2,
  target: null,  // 自動で動かすときの目的地
  I: 0,          // 誘導電流（右にふれる向きが＋）
  needle: 0,
  poles: false,
  guess: null,
  history: [],   // [時刻, 電流]
};
const lesson = { needle: 'show', graph: 'show' };

const plane = new Plane($('plane'), { xmin: -8, xmax: 6.5, ymin: -4.6, ymax: 2.6 });

// 磁石の中心が x のときにコイルを通る磁界（磁石の右はしが N なら＋）
function flux(x) {
  const d = (COIL.x - x) / 1.7;
  return state.pole / (1 + d * d) ** 1.5;
}

// ---------- 描画 ----------

function drawMagnet() {
  const x0 = state.xm - MAG_LEN / 2, x1 = state.xm + MAG_LEN / 2;
  const right = state.pole > 0 ? ['N', N_COLOR] : ['S', S_COLOR];
  const left = state.pole > 0 ? ['S', S_COLOR] : ['N', N_COLOR];
  plane.rect(x0, -0.32, state.xm, 0.32, { fill: left[1] });
  plane.rect(state.xm, -0.32, x1, 0.32, { fill: right[1] });
  plane.text(left[0], (x0 + state.xm) / 2, 0, { color: '#fff', bold: true, size: 18, align: 'center', bg: false });
  plane.text(right[0], (x1 + state.xm) / 2, 0, { color: '#fff', bold: true, size: 18, align: 'center', bg: false });
}

function drawCoil(back) {
  const { ctx } = plane;
  const loops = state.turns === 50 ? 6 : state.turns === 100 ? 10 : 16;
  const x0 = COIL.x - COIL.half, x1 = COIL.x + COIL.half;
  ctx.save();
  ctx.strokeStyle = '#b87333';
  ctx.lineWidth = 3;
  for (let i = 0; i < loops; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / loops;
    ctx.beginPath();
    // うしろ半分（磁石より先にかく）／前半分（あとにかく）
    ctx.ellipse(plane.X(x), plane.Y(0), 0.22 * plane.sx, COIL.r * plane.sy, 0, back ? Math.PI / 2 : -Math.PI / 2, back ? Math.PI * 1.5 : Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeter() {
  const c = { x: COIL.x, y: -3.2 };
  // 導線
  plane.poly([[COIL.x - COIL.half, -COIL.r], [COIL.x - COIL.half, -2.2], [c.x - 0.9, -2.2], [c.x - 0.9, -2.6]], { color: COLORS.ink, width: 2 });
  plane.poly([[COIL.x + COIL.half, -COIL.r], [COIL.x + COIL.half, -2.2], [c.x + 0.9, -2.2], [c.x + 0.9, -2.6]], { color: COLORS.ink, width: 2 });
  plane.rect(c.x - 1.4, -4.4, c.x + 1.4, -2.6, { fill: '#fff', stroke: COLORS.ink, width: 2.5 });
  plane.text('検流計', c.x, -4.4, { align: 'center', dy: 12, size: 13, color: COLORS.soft });
  const { ctx } = plane;
  const ox = plane.X(c.x), oy = plane.Y(-4.2);
  const R = 1.35 * plane.sy;
  ctx.save();
  ctx.strokeStyle = COLORS.soft;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox, oy, R, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  for (let k = -3; k <= 3; k++) {
    const a = -Math.PI / 2 + k * 0.17;
    ctx.beginPath();
    ctx.moveTo(ox + R * Math.cos(a), oy + R * Math.sin(a));
    ctx.lineTo(ox + (R - (k === 0 ? 10 : 6)) * Math.cos(a), oy + (R - (k === 0 ? 10 : 6)) * Math.sin(a));
    ctx.stroke();
  }
  ctx.fillText('0', ox, oy - R - 6);
  if (lesson.needle === 'show') {
    const a = -Math.PI / 2 + state.needle * 0.55;
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + (R - 4) * Math.cos(a), oy + (R - 4) * Math.sin(a));
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(230,233,237,0.95)';
    ctx.fillRect(ox - R, oy - R - 20, 2 * R, R + 16);
    ctx.fillStyle = COLORS.soft;
    ctx.fillText('針は隠してあります', ox, oy - R / 2);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(ox, oy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function draw() {
  plane.begin();
  drawCoil(true);
  drawMagnet();
  drawCoil(false);
  drawMeter();
  // コイルにできる極（磁石の動きをさまたげる向き）
  if (state.poles && lesson.needle === 'show' && Math.abs(state.I) > 0.08) {
    const leftPole = state.I > 0 ? 'N' : 'S';
    const rightPole = leftPole === 'N' ? 'S' : 'N';
    plane.text(leftPole, COIL.x - COIL.half, COIL.r, { dy: -16, align: 'center', bold: true, size: 20, color: leftPole === 'N' ? N_COLOR : S_COLOR });
    plane.text(rightPole, COIL.x + COIL.half, COIL.r, { dy: -16, align: 'center', bold: true, size: 20, color: rightPole === 'N' ? N_COLOR : S_COLOR });
  }
}

// ---------- グラフ ----------

const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 8, ymin: -1.3, ymax: 1.3, yStep: 0.5, xStep: 1, xLabel: '時間', yLabel: '電流', pad: { l: 30, r: 10, t: 16, b: 20 } });

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph !== 'show' || !state.history.length) return;
  const now = state.history[state.history.length - 1][0];
  const t0 = Math.max(0, now - 8);
  graph.poly(state.history.filter(([t]) => t >= t0).map(([t, i]) => [t - t0, Math.max(-1.25, Math.min(1.25, i))]), { color: COLORS.red, width: 2.5 });
}

// ---------- 動き ----------

let last = performance.now();
let time = 0;
let prevFlux = flux(state.xm);
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  time += dt;
  if (state.target !== null) {
    const dir = Math.sign(state.target - state.xm);
    state.xm += dir * state.speed * dt;
    if (Math.sign(state.target - state.xm) !== dir) { state.xm = state.target; state.target = null; }
  }
  const f = flux(state.xm);
  const dPhi = dt > 0 ? (f - prevFlux) / dt : 0;
  prevFlux = f;
  // 誘導電流 ∝ 巻数 × 磁界の変化の速さ（増えるのをさまたげる向き）。右にふれる向きを＋とする
  state.I = (state.turns / 100) * dPhi * 0.22;
  const target = Math.max(-1.2, Math.min(1.2, state.I));
  state.needle += (target - state.needle) * Math.min(1, dt * 12);
  state.history.push([time, state.I]);
  if (state.history.length > 2000) state.history.shift();
  draw();
  drawGraph();
  renderGuess();
  requestAnimationFrame(loop);
}

function renderGuess() {
  const res = $('guessResult');
  if (state.guess === null) { res.textContent = ''; return; }
  const name = { '-1': '左', 0: 'ふれない', 1: '右' }[state.guess];
  res.textContent = `予想：${name}`;
  res.className = 'result';
}

function update() {
  const sel = (id, key) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle('active', String(state[key]) === b.dataset[key]));
  sel('poleSeg', 'pole');
  sel('turnsSeg', 'turns');
  sel('speedSeg', 'speed');
  document.querySelectorAll('#guessSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.guess) === state.guess));
  $('polesChk').checked = state.poles;
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  prevFlux = flux(state.xm);
}

// ---------- 操作 ----------

const bind = (id, key) => document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener('click', () => {
  state[key] = Number(b.dataset[key]);
  update();
}));
bind('poleSeg', 'pole');
bind('turnsSeg', 'turns');
bind('speedSeg', 'speed');
bind('guessSeg', 'guess');
$('polesChk').addEventListener('change', (e) => { state.poles = e.target.checked; });
$('inBtn').addEventListener('click', () => { state.target = COIL.x - COIL.half - MAG_LEN / 2 + 0.6; });
$('outBtn').addEventListener('click', () => { state.target = XMIN + 0.5; });
$('throughBtn').addEventListener('click', () => { state.target = XMAX - 1.2; });
$('stopBtn').addEventListener('click', () => { state.target = null; });

// 磁石のドラッグ
const cv = $('plane');
let drag = null;
cv.addEventListener('pointerdown', (e) => {
  const p = plane.eventPos(e);
  if (Math.abs(p.x - state.xm) < MAG_LEN / 2 + 0.3 && Math.abs(p.y) < 0.8) {
    drag = { dx: state.xm - p.x };
    state.target = null;
    cv.setPointerCapture(e.pointerId);
  }
});
cv.addEventListener('pointermove', (e) => {
  const p = plane.eventPos(e);
  if (drag) state.xm = Math.max(XMIN, Math.min(XMAX, p.x + drag.dx));
  else cv.style.cursor = Math.abs(p.x - state.xm) < MAG_LEN / 2 && Math.abs(p.y) < 0.6 ? 'grab' : '';
});
const end = () => { drag = null; };
cv.addEventListener('pointerup', end);
cv.addEventListener('pointercancel', end);

new ResizeObserver(() => { draw(); drawGraph(); }).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

// ---------- 授業の流れ ----------
window.Steps.init('induction-jhs', (v, { entered }) => {
  if (entered) {
    if (v.pole) state.pole = Number(v.pole);
    if (v.turns) state.turns = Number(v.turns);
    state.poles = !!v.poles;
    state.guess = null;
    state.target = null;
    state.xm = -4.5;
  }
  document.querySelectorAll('#poleSeg button').forEach((b) => { b.disabled = !!v.poleLock && Number(b.dataset.pole) !== state.pole; });
  document.querySelectorAll('#turnsSeg button').forEach((b) => { b.disabled = !!v.turnsLock && Number(b.dataset.turns) !== state.turns; });
  $('guessBox').hidden = !v.guess;
  lesson.needle = v.needle;
  lesson.graph = v.graph;
  update();
});

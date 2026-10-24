'use strict';

/*
 * 電流が磁界から受ける力（中2 理1-(3) 電流と磁界）
 * 磁石の磁界の中に導線を置いて電流を流すと、導線は力を受ける。
 * 電流や磁石の向きを反対にすると、力の向きも反対になる。
 * 磁石の磁界と電流の磁界を合わせると、磁力線が混んだ側から空いた側へおされるように見える。
 * モーター：整流子があると、半回転ごとに電流の向きが変わって回り続ける。
 */

const { Plane, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const N_COLOR = '#d0402b';
const S_COLOR = '#1f7ad1';
const FIELD = '#5b6672';

const state = {
  mode: 'wire',
  cur: 1,     // 1：手前向き ⊙　−1：奥向き ⊗
  mag: 1,     // 1：左が N（磁界は右向き）
  I: 2,
  field: 'both',
  comm: true,
  guess: 0,
  // 導線のふれ・モーターの回転
  swing: 0,
  th: 0.3, om: 0,
};
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -5.2, xmax: 5.2, ymin: -3.6, ymax: 3.6 });
const forceDir = () => state.cur * state.mag; // 上向きが +1

// ---------- 磁界 ----------

const wireY = () => (state.mode === 'wire' ? state.swing : 0);

function fieldAt(x, y) {
  y -= wireY();
  const B0 = state.field === 'wire' ? 0 : state.mag;
  const r2 = x * x + y * y;
  const k = state.field === 'magnet' ? 0 : 0.55 * state.I * state.cur;
  return { x: B0 + (-y * k) / r2, y: (x * k) / r2 };
}

function traceLine(x, y, maxSteps = 900) {
  const pts = [[x, y]];
  const h = 0.04;
  for (let i = 0; i < maxSteps; i++) {
    const b1 = fieldAt(x, y);
    const l1 = Math.hypot(b1.x, b1.y) || 1;
    const mx = x + (b1.x / l1) * h / 2, my = y + (b1.y / l1) * h / 2;
    const b2 = fieldAt(mx, my);
    const l2 = Math.hypot(b2.x, b2.y) || 1;
    x += (b2.x / l2) * h;
    y += (b2.y / l2) * h;
    if (Math.abs(x) > 4.05 || Math.abs(y) > 3.5 || x * x + (y - wireY()) ** 2 < 0.09) break;
    pts.push([x, y]);
  }
  return pts;
}

function arrowOnLine(pts, color) {
  if (pts.length < 10) return;
  const i = Math.floor(pts.length / 2);
  const [x1, y1] = pts[i - 4], [x2, y2] = pts[i + 4];
  plane.vector(x1, y1, x2, y2, { color, width: 1.5, head: 9 });
}

function drawField(wireAt) {
  if (state.field === 'none') return;
  const color = 'rgba(91,102,114,0.75)';
  if (state.field === 'wire' && state.I > 0) {
    // 電流のまわりの同心円
    for (const r of [0.7, 1.3, 2, 2.8]) {
      plane.circle(wireAt.x, wireAt.y, r, { color, width: 1.4 });
      const a = -Math.PI / 2;
      const p = { x: wireAt.x + r * Math.cos(a), y: wireAt.y + r * Math.sin(a) };
      plane.vector(p.x - 0.12 * state.cur, p.y, p.x + 0.12 * state.cur, p.y, { color, width: 1.5, head: 9 });
    }
    return;
  }
  const startX = state.mag > 0 ? -4 : 4;
  for (let y = -2.8; y <= 2.81; y += 0.35) {
    const pts = traceLine(startX, y + 0.001);
    plane.poly(pts, { color, width: 1.4 });
    arrowOnLine(pts, color);
  }
}

// ---------- 描画 ----------

function magnets() {
  const left = state.mag > 0 ? ['N', N_COLOR] : ['S', S_COLOR];
  const right = state.mag > 0 ? ['S', S_COLOR] : ['N', N_COLOR];
  plane.rect(-5.2, -3, -4.1, 3, { fill: left[1] });
  plane.rect(4.1, -3, 5.2, 3, { fill: right[1] });
  plane.text(left[0], -4.65, 0, { color: '#fff', bold: true, size: 30, align: 'center', bg: false });
  plane.text(right[0], 4.65, 0, { color: '#fff', bold: true, size: 30, align: 'center', bg: false });
}

function wireSymbol(x, y, cur, r = 0.32) {
  plane.circle(x, y, r, { fill: '#fff', color: COLORS.ink, width: 2.5 });
  if (state.I === 0) return;
  if (cur > 0) plane.circle(x, y, 0.07, { fill: COLORS.ink });
  else {
    const d = r * 0.6;
    plane.segment(x - d, y - d, x + d, y + d, { color: COLORS.ink, width: 2.5 });
    plane.segment(x - d, y + d, x + d, y - d, { color: COLORS.ink, width: 2.5 });
  }
}

function drawWire() {
  const P = { x: 0, y: state.swing };
  drawField(P);
  magnets();
  wireSymbol(P.x, P.y, state.cur, 0.36);
  if (lesson.answer === 'show' && state.I > 0) {
    const L = 0.6 + state.I * 0.5;
    plane.vector(0, P.y + 0.42 * forceDir(), 0, P.y + (0.42 + L) * forceDir(), { color: COLORS.warm, width: 5, head: 16 });
    plane.text('力', 0.3, P.y + (0.42 + L * 0.6) * forceDir(), { color: COLORS.warm, bold: true, size: 18 });
  }
}

function coilCurrents() {
  // 2つの辺 A・B の電流（⊙=+1）。整流子があると、左側の辺がいつも同じ向き
  const ax = 2 * Math.cos(state.th);
  let cA = state.cur;
  if (state.comm) cA = ax <= 0 ? state.cur : -state.cur;
  return { cA, cB: -cA };
}

function drawMotor() {
  if (state.field !== 'none') {
    const color = 'rgba(91,102,114,0.5)';
    for (let y = -3; y <= 3.01; y += 0.6) {
      plane.segment(-4, y, 4, y, { color, width: 1.2 });
      plane.vector(-0.3 * state.mag + 2.6, y, 0.3 * state.mag + 2.6, y, { color, width: 1.2, head: 8 });
    }
  }
  magnets();
  const A = { x: 2 * Math.cos(state.th), y: 2 * Math.sin(state.th) };
  const B = { x: -A.x, y: -A.y };
  const { cA, cB } = coilCurrents();
  plane.segment(A.x, A.y, B.x, B.y, { color: '#b87333', width: 6 });
  // 整流子（回転する半円）とブラシ（止まっている）
  const { ctx } = plane;
  ctx.save();
  for (const [k, color] of [[0, '#c98b3a'], [1, '#8a6a33']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    const a0 = -(state.th + Math.PI / 2) - k * Math.PI;
    if (state.comm) ctx.arc(plane.X(0), plane.Y(0), 0.45 * plane.sx, a0 + 0.2, a0 + Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
  if (state.comm) {
    plane.rect(-0.95, -0.12, -0.62, 0.12, { fill: '#3d4852' });
    plane.rect(0.62, -0.12, 0.95, 0.12, { fill: '#3d4852' });
  }
  plane.circle(0, 0, 0.12, { fill: COLORS.ink });
  wireSymbol(A.x, A.y, cA);
  wireSymbol(B.x, B.y, cB);
  plane.text('A', A.x, A.y, { dx: 18, dy: -16, bold: true });
  if (lesson.answer === 'show' && state.I > 0) {
    for (const [p, c] of [[A, cA], [B, cB]]) {
      const f = c * state.mag;
      const L = 0.5 + state.I * 0.35;
      plane.vector(p.x, p.y + 0.36 * f, p.x, p.y + (0.36 + L) * f, { color: COLORS.warm, width: 4, head: 14 });
    }
  }
}

function draw() {
  plane.begin();
  if (state.mode === 'wire') drawWire();
  else drawMotor();
}
const redraw = redrawer(draw);

// ---------- 動き ----------

let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.mode === 'wire') {
    const target = lesson.answer === 'show' ? forceDir() * state.I * 0.35 : 0;
    state.swing += (target - state.swing) * Math.min(1, dt * 6);
  } else {
    const { cA, cB } = coilCurrents();
    const ax = 2 * Math.cos(state.th);
    const torque = (ax * cA * state.mag + -ax * cB * state.mag) * state.I;
    state.om += (torque * 1.2 - state.om * 0.35) * dt;
    state.th += state.om * dt;
  }
  draw();
  requestAnimationFrame(loop);
}

function update() {
  const wire = state.mode === 'wire';
  const sel = (id, key) => document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle('active', String(state[key]) === b.dataset[key]));
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  sel('curSeg', 'cur');
  sel('magSeg', 'mag');
  sel('fieldSeg', 'field');
  document.querySelectorAll('#guessSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.guess) === state.guess));
  $('iRange').value = state.I;
  $('iVal').textContent = state.I === 0 ? '0（切）' : `×${fmt(state.I, 1)}`;
  $('commLabel').hidden = wire;
  $('commChk').checked = state.comm;
  document.querySelector('#fieldSeg [data-field="wire"]').hidden = !wire;
  document.querySelector('#fieldSeg [data-field="both"]').hidden = !wire;
  if (!wire && (state.field === 'wire' || state.field === 'both')) state.field = 'magnet';
  $('curSeg').querySelector('[data-cur="1"]').textContent = wire ? '⊙ 手前に向かって流れる' : '⊙ A の辺は手前向き（はじめ）';
  const res = $('guessResult');
  if (!state.guess) res.textContent = '';
  else if (lesson.answer !== 'show') res.textContent = `予想：${state.guess > 0 ? '上' : '下'}`;
  else {
    const ok = state.guess === forceDir();
    res.textContent = ok ? '予想どおり！' : '予想とちがった';
    res.className = `result ${ok ? 'ok' : 'ng'}`;
  }
  $('stageNote').textContent = wire
    ? '導線を横から見た図です（⊙ は手前へ、⊗ は奥へ電流が流れる）。'
    : 'コイルを回転の軸の方向から見た図です。';
  $('hint').textContent = wire
    ? (state.field === 'both'
      ? '磁界が強め合って磁力線が混んだ側から、弱め合って空いた側へ、導線はおされるように力を受けます。'
      : '電流の向きか磁石の向きを反対にすると、力の向きはどうなるかな？')
    : (state.comm
      ? '整流子とブラシで、コイルが半回転するごとに電流の向きが入れかわるので、同じ向きに回り続けます。'
      : '整流子がないと、電流の向きが変わらないので、コイルは行ったり来たりして止まってしまいます。');
  redraw();
}

// ---------- 操作 ----------

const bind = (id, key, conv) => document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener('click', () => {
  state[key] = conv(b.dataset[key]);
  update();
}));
bind('modeSeg', 'mode', String);
bind('curSeg', 'cur', Number);
bind('magSeg', 'mag', Number);
bind('fieldSeg', 'field', String);
bind('guessSeg', 'guess', Number);
$('iRange').addEventListener('input', (e) => { state.I = Number(e.target.value); update(); });
$('commChk').addEventListener('change', (e) => { state.comm = e.target.checked; update(); });

new ResizeObserver(redraw).observe($('plane'));
update();
requestAnimationFrame(loop);

// ---------- 授業の流れ ----------
window.Steps.init('current-magnetic', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.current) state.cur = Number(v.current);
    if (v.magnet) state.mag = Number(v.magnet);
    if (v.field) state.field = v.field;
    if (v.commutator !== 'free') state.comm = v.commutator !== 'off';
    state.guess = 0;
    state.om = 0;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  document.querySelectorAll('#curSeg button, #magSeg button').forEach((b) => { b.disabled = !!v.dirLock; });
  $('commChk').disabled = v.commutator !== 'free';
  $('guessBox').hidden = !v.guess;
  lesson.answer = v.answer;
  update();
});

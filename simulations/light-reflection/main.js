'use strict';

/*
 * 光の反射と鏡にうつる像（中1 理1-(1)）
 * 光の反射：光源と鏡に当たる点を動かすと、入射角＝反射角になる。
 * 鏡にうつる像：像は鏡について物体と対称の位置にでき、目には像から光がまっすぐ来たように見える。
 */

const { Plane, Sketch, draggable, COLORS, snap, redrawer } = window.Plot;
const O = window.Optics;
const $ = (id) => document.getElementById(id);

const LIGHT = '#e8a100';

const state = {
  mode: 'ray',
  tilt: 0,
  S: { x: -4.5, y: 4 },  // 光源
  t: 0,                  // 鏡に当たる点（鏡の中心からの距離）
  A: { x: -3, y: 1.5 },  // 物体
  E: { x: -5.5, y: 4 },  // 目
  show: { reflect: true, angle: true, ghost: false, image: true, path: true, range: false },
  grid: false,
};
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -4.5, ymax: 7 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

// 鏡（光の反射モード）：原点を中心に tilt だけ傾いた長さ12の鏡
const mirrorDir = () => O.fromAngle(O.rad(state.tilt));
const mirrorNormal = () => { const u = mirrorDir(); return { x: -u.y, y: u.x }; };
const hitPoint = () => O.mul(mirrorDir(), state.t);
const MIRROR_V = { x: 0, y0: -0.5, y1: 5 }; // 鏡にうつる像モードの鏡（たて）

const answerShown = (key) => lesson.answer === 'show' && state.show[key];

// ---------- 光の反射 ----------

function drawRay() {
  const u = mirrorDir();
  const n = mirrorNormal();
  const H = hitPoint();
  const S = state.S;
  O.mirror(plane, O.mul(u, -6), O.mul(u, 6), { back: O.mul(n, -1) });

  const d = O.unit(O.sub(H, S));
  const r = O.reflect(d, n);
  // 法線
  const nEnd = O.add(H, O.mul(n, 4.2));
  plane.segment(H.x, H.y, nEnd.x, nEnd.y, { color: COLORS.soft, width: 1.5, dash: [6, 5] });
  plane.text('法線', nEnd.x, nEnd.y, { color: COLORS.soft, align: 'center', dy: -10, size: 13 });

  if (answerShown('ghost')) {
    const G = O.sub(S, O.mul(n, 2 * O.dot(S, n)));
    plane.segment(G.x, G.y, H.x, H.y, { color: LIGHT, width: 2, dash: [7, 6] });
    plane.segment(S.x, S.y, G.x, G.y, { color: COLORS.grid, width: 1.5, dash: [3, 4] });
    plane.point(G.x, G.y, { r: 8, color: '#f3c75a', label: '光源の像', labelColor: COLORS.soft });
  }

  plane.vector(S.x, S.y, H.x, H.y, { color: LIGHT, width: 4, mid: 0.55 });
  if (answerShown('reflect')) {
    const end = O.rayEnd(plane, H, r);
    plane.vector(H.x, H.y, end.x, end.y, { color: LIGHT, width: 4, mid: 0.4 });
  }

  const ai = Math.round(O.deg(Math.acos(Math.min(1, O.dot(O.unit(O.sub(S, H)), n)))));
  const aN = Math.atan2(n.y, n.x);
  if (state.show.angle) {
    O.angleArc(plane, H, aN, Math.atan2(S.y - H.y, S.x - H.x), { color: COLORS.main, label: `${ai}°`, r: 56 });
    if (answerShown('reflect')) O.angleArc(plane, H, aN, Math.atan2(r.y, r.x), { color: COLORS.red, label: `${ai}°`, r: 56 });
  }

  plane.point(S.x, S.y, { r: 11, color: '#f3b200', halo: 'rgba(243,178,0,0.25)', label: '光源', labelColor: COLORS.ink });
  plane.point(H.x, H.y, { r: 7, color: COLORS.ink, halo: 'rgba(31,41,51,0.12)' });

  const hideAns = !answerShown('reflect');
  $('rayReadout').innerHTML = `入射角 <b style="color:${COLORS.main}">${ai}°</b>　反射角 <b style="color:${COLORS.red}">${hideAns ? '？' : `${ai}°`}</b>`;
}

// ---------- 鏡にうつる像 ----------

function drawImage() {
  const { A, E } = state;
  const M = MIRROR_V;
  const A2 = { x: -A.x, y: A.y };
  const { ctx } = plane;

  // 鏡のおく（像の世界）をうすく塗る
  plane.rect(0, plane.r.ymin, plane.r.xmax, plane.r.ymax, { fill: 'rgba(93,120,145,0.07)' });
  plane.text('鏡のおく', 4, 6.4, { color: COLORS.soft, align: 'center', size: 13 });

  if (answerShown('range')) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(plane.X(plane.r.xmin), plane.Y(plane.r.ymax), plane.X(0) - plane.X(plane.r.xmin), plane.Y(plane.r.ymin) - plane.Y(plane.r.ymax));
    ctx.clip();
    const far = (P) => O.add(A2, O.mul(O.sub(P, A2), 60));
    plane.poly([[A2.x, A2.y], [far({ x: 0, y: M.y1 }).x, far({ x: 0, y: M.y1 }).y], [far({ x: 0, y: M.y0 }).x, far({ x: 0, y: M.y0 }).y]],
      { fill: 'rgba(35,136,91,0.12)', close: true });
    ctx.restore();
  }

  O.mirror(plane, { x: 0, y: M.y0 }, { x: 0, y: M.y1 }, { back: { x: 1, y: 0 } });

  // 物体と像を結ぶ線（鏡に垂直・距離が等しい）
  if (answerShown('image')) {
    plane.segment(A.x, A.y, A2.x, A2.y, { color: COLORS.soft, width: 1.5, dash: [3, 4] });
    const dist = Math.abs(A.x);
    plane.text(`${dist}`, A.x / 2, A.y, { color: COLORS.soft, align: 'center', dy: 12, size: 13 });
    plane.text(`${dist}`, A2.x / 2, A2.y, { color: COLORS.soft, align: 'center', dy: 12, size: 13 });
    candle(A2, true);
  }

  const t = A2.x / (A2.x - E.x);
  const P = { x: 0, y: A2.y + (E.y - A2.y) * t };
  const seen = P.y >= M.y0 && P.y <= M.y1;
  if (answerShown('path') && seen) {
    plane.vector(A.x, A.y, P.x, P.y, { color: LIGHT, width: 3.5, mid: 0.55 });
    plane.vector(P.x, P.y, E.x, E.y, { color: LIGHT, width: 3.5, mid: 0.55 });
    plane.segment(P.x, P.y, A2.x, A2.y, { color: LIGHT, width: 2, dash: [7, 6] });
  }
  candle(A, false);
  eye(E);

  $('imageReadout').innerHTML = lesson.answer !== 'show'
    ? '像はどこにできるかな？'
    : seen
      ? '目には、鏡のおくの像から光がまっすぐ来たように見えます。'
      : 'この位置からは、鏡にうつった像は見えません。';
}

function candle(p, ghost) {
  const c = ghost ? 'rgba(208,64,43,0.45)' : COLORS.red;
  plane.rect(p.x - 0.18, p.y - 1.1, p.x + 0.18, p.y - 0.15, { fill: ghost ? 'rgba(255,255,255,0.5)' : '#fff', stroke: c, width: 2, dash: ghost ? [4, 3] : null });
  plane.point(p.x, p.y, { r: 9, color: ghost ? 'rgba(243,178,0,0.5)' : '#f3b200', label: ghost ? '像' : '物体', labelColor: ghost ? COLORS.soft : COLORS.ink });
}

function eye(p) {
  const { ctx } = plane;
  ctx.save();
  ctx.strokeStyle = COLORS.ink;
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(plane.X(p.x), plane.Y(p.y), 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(plane.X(p.x), plane.Y(p.y), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  plane.text('目', p.x, p.y, { dy: -20, align: 'center', bold: true });
}

function draw() {
  plane.begin();
  if (state.grid) plane.grid();
  if (state.mode === 'ray') drawRay();
  else drawImage();
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const ray = state.mode === 'ray';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('rayPanel').hidden = !ray;
  $('imagePanel').hidden = ray;
  $('tiltRange').value = state.tilt;
  $('tiltVal').textContent = `${state.tilt}°`;
  const hidden = lesson.answer !== 'show';
  [['reflectChk', 'reflect'], ['angleChk', 'angle'], ['ghostChk', 'ghost'], ['imageChk', 'image'], ['pathChk', 'path'], ['rangeChk', 'range']].forEach(([id, key]) => {
    $(id).checked = state.show[key] && (key === 'angle' || !hidden);
    $(id).disabled = hidden && key !== 'angle';
  });
  $('gridChk').checked = state.grid;
  $('stageNote').textContent = ray
    ? '光源 ● と、鏡に当たる点 ● をドラッグできます。'
    : '物体（ろうそく）と目をドラッグできます。';
  $('hint').textContent = ray
    ? '鏡の面に垂直な線（法線）と入射光のつくる角を入射角、法線と反射光のつくる角を反射角といいます。'
    : '鏡にうつる像は、鏡をはさんで物体と対称な位置にできます。';
  if (hidden) $('hint').textContent = ray ? '反射した光はどの向きに進むかな？　予想してかいてみよう。' : '像はどこにできるかな？　目にはどんな道すじで光が届くかな？';
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode;
  sketch.clear();
  update();
}));
$('tiltRange').addEventListener('input', (e) => { state.tilt = Number(e.target.value); clampSource(); update(); });
[['reflectChk', 'reflect'], ['angleChk', 'angle'], ['ghostChk', 'ghost'], ['imageChk', 'image'], ['pathChk', 'path'], ['rangeChk', 'range']].forEach(([id, key]) => {
  $(id).addEventListener('change', (e) => { state.show[key] = e.target.checked; update(); });
});
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });

// 光源は鏡の表側に置く
function clampSource() {
  const n = mirrorNormal();
  const k = O.dot(state.S, n);
  if (k < 0.6) state.S = O.add(state.S, O.mul(n, 0.6 - k));
}

const ray = () => state.mode === 'ray' && !sketch.enabled;
const img = () => state.mode === 'image' && !sketch.enabled;
draggable(plane, [
  { get: () => state.S, set: (x, y) => { state.S = { x: snap(x, 0.5), y: snap(y, 0.5) }; clampSource(); }, enabled: ray },
  {
    get: hitPoint,
    set: (x, y) => { state.t = Math.max(-5.5, Math.min(5.5, snap(O.dot({ x, y }, mirrorDir()), 0.5))); },
    enabled: ray,
  },
  { get: () => state.A, set: (x, y) => { state.A = { x: Math.min(-0.5, snap(x, 0.5)), y: Math.max(1, snap(y, 0.5)) }; }, enabled: img },
  { get: () => state.E, set: (x, y) => { state.E = { x: Math.min(-0.5, snap(x, 0.5)), y: snap(y, 0.5) }; }, enabled: img },
], () => update());

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('light-reflection', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const tilt = v.tilt === null || v.tilt === '' ? NaN : Number(v.tilt);
    if (Number.isFinite(tilt)) { state.tilt = Math.max(-40, Math.min(40, tilt)); clampSource(); }
    state.show.angle = !!v.angles;
    state.show.reflect = state.show.image = state.show.path = true;
    state.show.ghost = state.show.range = false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('tiltRange').disabled = !!v.tiltLock;
  lesson.answer = v.answer;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

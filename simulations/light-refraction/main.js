'use strict';

/*
 * 光の屈折と全反射（中1 理1-(1)）
 * 空気と水（ガラス）の境界で光が折れ曲がる。水 → 空気では、入射角が大きくなると全反射する。
 * プリズムでは、色によって屈折のしかたがちがうので白い光が色に分かれる。
 */

const { Plane, Sketch, draggable, COLORS, redrawer } = window.Plot;
const O = window.Optics;
const $ = (id) => document.getElementById(id);

const LIGHT = '#e8a100';
const MEDIA = {
  water: { name: '水', n: 1.33, fill: 'rgba(74,155,222,0.18)' },
  glass: { name: 'ガラス', n: 1.5, fill: 'rgba(120,170,170,0.22)' },
};
const SPECTRUM = [
  ['赤', '#e53935', 1.5], ['だいだい', '#fb8c00', 1.512], ['黄', '#d9a800', 1.524], ['緑', '#43a047', 1.536],
  ['青', '#1e88e5', 1.55], ['あい', '#3949ab', 1.564], ['紫', '#8e24aa', 1.58],
];

const state = {
  mode: 'boundary',
  dir: 'down',
  medium: 'water',
  angle: 40,
  prism: 8,
  show: { refract: true, angle: true, colors: true },
};
const lesson = { answer: 'show', critical: true };

const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -5, ymax: 5 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

const med = () => MEDIA[state.medium];
const showAnswer = (key) => lesson.answer === 'show' && state.show[key];
const criticalAngle = () => O.deg(Math.asin(1 / med().n));

// 光源の位置（入射角から）
function source() {
  const a = O.rad(state.angle);
  const s = state.dir === 'down' ? 1 : -1;
  return { x: -5 * Math.sin(a), y: s * 5 * Math.cos(a) };
}

// ---------- 境界面 ----------

function drawBoundary() {
  const r = plane.r;
  const lowerFill = med().fill;
  plane.rect(r.xmin, 0, r.xmax, r.ymin, { fill: lowerFill });
  plane.segment(r.xmin, 0, r.xmax, 0, { color: '#5d7891', width: 2 });
  plane.text('空気', r.xmin + 0.4, 0.5, { color: COLORS.soft, bold: true, size: 15 });
  plane.text(med().name, r.xmin + 0.4, -0.5, { color: COLORS.soft, bold: true, size: 15 });

  const Hp = { x: 0, y: 0 };
  plane.segment(0, -4.6, 0, 4.6, { color: COLORS.soft, width: 1.5, dash: [6, 5] });
  plane.text('法線', 0, 4.6, { color: COLORS.soft, align: 'center', dy: -8, size: 13 });

  const S = source();
  const d = O.unit(O.sub(Hp, S));
  const n1 = state.dir === 'down' ? 1 : med().n;
  const n2 = state.dir === 'down' ? med().n : 1;
  const t = O.refract(d, { x: 0, y: 1 }, n1, n2);
  const refl = O.reflect(d, { x: 0, y: 1 });
  const total = !t;

  plane.vector(S.x, S.y, 0, 0, { color: LIGHT, width: 4, mid: 0.55 });
  // 反射光（屈折するときもいくらか反射する。全反射ならすべて）
  if (lesson.answer === 'show') {
    const e = O.rayEnd(plane, Hp, refl);
    plane.vector(0, 0, e.x, e.y, { color: total ? LIGHT : 'rgba(232,161,0,0.3)', width: total ? 4 : 2.5, mid: 0.45 });
  }
  if (!total && showAnswer('refract')) {
    const e = O.rayEnd(plane, Hp, t);
    plane.vector(0, 0, e.x, e.y, { color: LIGHT, width: 4, mid: 0.45 });
  }

  const sideN = state.dir === 'down' ? Math.PI / 2 : -Math.PI / 2;
  const ang = (v) => Math.atan2(v.y, v.x);
  let rText = '？';
  if (state.show.angle) {
    O.angleArc(plane, Hp, sideN, ang(S), { color: COLORS.main, label: `${state.angle}°`, r: 42 });
  }
  if (!total) {
    const ra = O.deg(Math.acos(Math.abs(t.y)));
    if (showAnswer('refract')) {
      rText = `${Math.round(ra)}°`;
      if (state.show.angle) O.angleArc(plane, Hp, -sideN, ang(t), { color: COLORS.red, label: rText, r: 54 });
    }
  }
  plane.point(S.x, S.y, { r: 11, color: '#f3b200', halo: 'rgba(243,178,0,0.25)', label: '光源', labelColor: COLORS.ink });

  let msg = `入射角 <b style="color:${COLORS.main}">${state.angle}°</b>　`;
  if (lesson.answer !== 'show') msg += '屈折角 <b>？</b>';
  else if (total) msg += '<b style="color:#b4471a">全反射</b>（境界面ですべて反射）';
  else msg += `屈折角 <b style="color:${COLORS.red}">${rText}</b>`;
  if (state.dir === 'up' && lesson.critical && lesson.answer === 'show') {
    msg += `<br><small>${med().name} → 空気 では、入射角が約 ${Math.round(criticalAngle())}° をこえると全反射します</small>`;
  }
  $('readout').innerHTML = msg;
}

// ---------- プリズム ----------

const PRISM = (() => {
  const h = (6 * Math.sqrt(3)) / 2;
  const cy = -0.6;
  return [{ x: -3, y: cy - h / 3 }, { x: 3, y: cy - h / 3 }, { x: 0, y: cy + (2 * h) / 3 }];
})();

function drawPrism() {
  plane.poly(PRISM.map((p) => [p.x, p.y]), { close: true, fill: 'rgba(120,170,200,0.18)', color: '#5d7891', width: 2 });
  const M = { x: (PRISM[0].x + PRISM[2].x) / 2, y: (PRISM[0].y + PRISM[2].y) / 2 };
  const d = O.fromAngle(O.rad(state.prism));
  const start = O.sub(M, O.mul(d, 9));
  plane.segment(start.x, start.y, M.x, M.y, { color: '#8a96a3', width: 5 });
  plane.vector(start.x, start.y, M.x, M.y, { color: '#8a96a3', width: 5, mid: 0.5 });
  plane.text('白い光', start.x + d.x * 5.5, start.y + d.y * 5.5, { color: COLORS.soft, bold: true, dy: -16, align: 'center' });

  if (!showAnswer('colors')) return;
  for (const [, color, n] of SPECTRUM) {
    const tr = O.trace(PRISM, start, d, n);
    const pts = tr.pts.slice(1);
    plane.poly(pts.map((p) => [p.x, p.y]), { color, width: 2 });
    if (tr.out) {
      const last = pts[pts.length - 1];
      const e = O.rayEnd(plane, last, tr.dir);
      plane.segment(last.x, last.y, e.x, e.y, { color, width: 3 });
    }
  }
}

function draw() {
  plane.begin();
  if (state.mode === 'boundary') drawBoundary();
  else drawPrism();
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  const b = state.mode === 'boundary';
  document.querySelectorAll('#modeSeg button').forEach((x) => x.classList.toggle('active', x.dataset.mode === state.mode));
  document.querySelectorAll('#dirSeg button').forEach((x) => x.classList.toggle('active', x.dataset.dir === state.dir));
  document.querySelectorAll('#mediumSeg button').forEach((x) => x.classList.toggle('active', x.dataset.medium === state.medium));
  document.querySelectorAll('.medium-name').forEach((x) => { x.textContent = med().name; });
  $('boundaryPanel').hidden = !b;
  $('prismPanel').hidden = b;
  $('angleRange').value = state.angle;
  $('angleVal').textContent = `${state.angle}°`;
  $('prismRange').value = state.prism;
  $('prismVal').textContent = `${state.prism}°`;
  const hidden = lesson.answer !== 'show';
  $('refractChk').checked = state.show.refract && !hidden;
  $('refractChk').disabled = hidden;
  $('colorChk').checked = state.show.colors && !hidden;
  $('colorChk').disabled = hidden;
  $('angleChk').checked = state.show.angle;
  $('stageNote').textContent = b ? '光源 ● をドラッグしても入射角を変えられます。' : '';
  $('hint').textContent = b
    ? (state.dir === 'down'
      ? '空気から水やガラスに進むとき、屈折角は入射角より小さくなります。'
      : '水やガラスから空気に進むとき、屈折角は入射角より大きくなります。入射角を大きくしていくと？')
    : 'プリズムを通った光は、2回屈折して進みます。';
  if (hidden) $('hint').textContent = '光はどのように進むかな？　予想してかいてみよう。';
  redraw();
}

// ---------- 操作 ----------

const bindSeg = (sel, key, attr) => document.querySelectorAll(`${sel} button`).forEach((x) => x.addEventListener('click', () => {
  state[key] = x.dataset[attr];
  sketch.clear();
  update();
}));
bindSeg('#modeSeg', 'mode', 'mode');
bindSeg('#dirSeg', 'dir', 'dir');
bindSeg('#mediumSeg', 'medium', 'medium');
$('angleRange').addEventListener('input', (e) => { state.angle = Number(e.target.value); update(); });
$('prismRange').addEventListener('input', (e) => { state.prism = Number(e.target.value); update(); });
$('refractChk').addEventListener('change', (e) => { state.show.refract = e.target.checked; update(); });
$('angleChk').addEventListener('change', (e) => { state.show.angle = e.target.checked; update(); });
$('colorChk').addEventListener('change', (e) => { state.show.colors = e.target.checked; update(); });

draggable(plane, [{
  get: source,
  set: (x, y) => {
    if (angleLocked) return;
    const up = state.dir === 'down' ? 1 : -1;
    const a = Math.round(O.deg(Math.atan2(Math.max(0, -x), Math.max(0.001, up * y))));
    state.angle = Math.max(0, Math.min(89, a));
  },
  enabled: () => state.mode === 'boundary' && !sketch.enabled,
}], () => update());

function setPredictMode(on) {
  sketch.enabled = on;
  $('predictBtn').setAttribute('aria-pressed', String(on));
  $('plane').style.cursor = on ? 'crosshair' : '';
}
$('predictBtn').addEventListener('click', () => setPredictMode(!sketch.enabled));
$('clearPredictBtn').addEventListener('click', () => sketch.clear());

let angleLocked = false;
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('light-refraction', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.medium) state.medium = v.medium;
    if (v.dir) state.dir = v.dir;
    const a = v.angle === null || v.angle === '' ? NaN : Number(v.angle);
    if (Number.isFinite(a)) state.angle = Math.max(0, Math.min(89, Math.round(a)));
    state.show.angle = !!v.angles;
    state.show.refract = state.show.colors = true;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((x) => { x.disabled = !!v.mode && !!v.modeLock && x.dataset.mode !== v.mode; });
  document.querySelectorAll('#dirSeg button, #mediumSeg button').forEach((x) => { x.disabled = !!v.lock; });
  angleLocked = !!v.angleLock;
  $('angleRange').disabled = angleLocked;
  lesson.answer = v.answer;
  lesson.critical = !!v.critical;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

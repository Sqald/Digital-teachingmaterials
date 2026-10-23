'use strict';

/*
 * 図形の移動（中1 B(1) 平面図形）
 * 平行移動：矢印の向きに、矢印の長さだけ動かす。対応する点を結ぶ線分は平行で長さが等しい。
 * 回転移動：点 O を中心に、決まった角度だけ回す。OA ＝ OA′、∠AOA′ は回転の角。180° は点対称移動。
 * 対称移動：直線 ℓ を折り目として折り返す。対応する点を結ぶ線分は ℓ と垂直に交わり、ℓ で2等分される。
 */

const { Plane, Sketch, predictTools, draggable, COLORS, snap, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const SHAPES = {
  tri: [[0, 0], [3, 0], [1, 2]],
  flag: [[0, 0], [0, 3], [2, 2.5], [0, 2]],
  arrow: [[0, 0], [2, 0], [2, -0.5], [3, 0.5], [2, 1.5], [2, 1], [0, 1]],
};
const NAMES = 'ABCDEFG';

const state = {
  mode: 'translate',
  shape: 'tri',
  pos: { x: -5, y: 1 },      // もとの図形の位置
  vec: { x: 6, y: 2 },       // 平行移動の矢印（始点は pos）
  O: { x: 0, y: 0 },         // 回転の中心
  angle: 90,
  L1: { x: 1, y: -4 }, L2: { x: 1, y: 4 }, // 対称の軸 ℓ
  image: true,
  guide: true,
  t: 1,                      // 動かして見せるときの進み具合
};
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -6, ymax: 6, xStep: 1, yStep: 1 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const original = () => SHAPES[state.shape].map(([x, y]) => ({ x: x + state.pos.x, y: y + state.pos.y }));

// 進み具合 t（0〜1）のときの点の位置
function move(p, t) {
  if (state.mode === 'translate') return { x: p.x + state.vec.x * t, y: p.y + state.vec.y * t };
  if (state.mode === 'rotate') {
    const a = (state.angle * Math.PI / 180) * t;
    const dx = p.x - state.O.x, dy = p.y - state.O.y;
    return { x: state.O.x + dx * Math.cos(a) - dy * Math.sin(a), y: state.O.y + dx * Math.sin(a) + dy * Math.cos(a) };
  }
  // 対称移動：軸に垂直な方向に、反対側までまっすぐ動かす
  const { L1, L2 } = state;
  const ux = L2.x - L1.x, uy = L2.y - L1.y;
  const l = Math.hypot(ux, uy) || 1;
  const nx = -uy / l, ny = ux / l;
  const d = (p.x - L1.x) * nx + (p.y - L1.y) * ny;
  return { x: p.x - 2 * d * nx * t, y: p.y - 2 * d * ny * t };
}

function polygon(pts, opts) {
  plane.poly(pts.map((p) => [p.x, p.y]), { close: true, ...opts });
}

function draw() {
  plane.begin();
  plane.grid();
  const A = original();
  const showImg = lesson.answer === 'show' && state.image;
  const B = A.map((p) => move(p, state.t));

  // 移動のしかた（矢印・中心・軸）
  if (state.mode === 'translate') {
    plane.vector(state.pos.x, state.pos.y - 1.2, state.pos.x + state.vec.x, state.pos.y + state.vec.y - 1.2, { color: COLORS.warm, width: 3.5, head: 14 });
  } else if (state.mode === 'reflect') {
    plane.line(state.L1.x, state.L1.y, state.L2.x, state.L2.y, { color: COLORS.warm, width: 2.5 });
    plane.text('ℓ', state.L2.x, state.L2.y, { dx: 10, color: COLORS.warm, bold: true, size: 18 });
  }

  polygon(A, { fill: 'rgba(31,122,209,0.18)', color: COLORS.main, width: 2.5 });
  A.forEach((p, i) => plane.text(NAMES[i], p.x, p.y, { color: COLORS.main, bold: true, dx: -12, dy: -10 }));

  if (showImg) {
    if (state.guide) {
      A.forEach((p, i) => {
        const q = B[i];
        if (state.mode === 'rotate') {
          plane.segment(state.O.x, state.O.y, p.x, p.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
          plane.segment(state.O.x, state.O.y, q.x, q.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
        } else {
          plane.segment(p.x, p.y, q.x, q.y, { color: COLORS.soft, width: 1.4, dash: [4, 4] });
          if (state.mode === 'reflect' && state.t === 1) {
            const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
            plane.point(m.x, m.y, { r: 3.5, color: COLORS.warm });
          }
        }
      });
    }
    polygon(B, { fill: 'rgba(226,112,58,0.18)', color: COLORS.red, width: 2.5 });
    B.forEach((p, i) => plane.text(`${NAMES[i]}′`, p.x, p.y, { color: COLORS.red, bold: true, dx: 10, dy: -10 }));
  }

  if (state.mode === 'rotate') plane.point(state.O.x, state.O.y, { r: 7, color: COLORS.warm, label: 'O', labelColor: COLORS.warm, halo: 'rgba(226,112,58,0.18)' });
  // ドラッグできる点
  plane.point(state.pos.x, state.pos.y, { r: 6, color: COLORS.main, halo: 'rgba(31,122,209,0.2)' });
  if (state.mode === 'translate') plane.point(state.pos.x + state.vec.x, state.pos.y + state.vec.y - 1.2, { r: 6, color: COLORS.warm, halo: 'rgba(226,112,58,0.2)' });
  if (state.mode === 'reflect') {
    plane.point(state.L1.x, state.L1.y, { r: 6, color: COLORS.warm, halo: 'rgba(226,112,58,0.2)' });
    plane.point(state.L2.x, state.L2.y, { r: 6, color: COLORS.warm, halo: 'rgba(226,112,58,0.2)' });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#shapeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.shape === state.shape));
  $('angleRow').hidden = state.mode !== 'rotate';
  $('angleRange').value = state.angle;
  $('angleVal').textContent = `${state.angle}°`;
  const hidden = lesson.answer !== 'show';
  $('imageChk').checked = state.image && !hidden;
  $('imageChk').disabled = hidden;
  $('guideChk').checked = state.guide;
  $('playBtn').disabled = hidden;
  const notes = {
    translate: '青い点で図形を、オレンジの点で矢印の先を動かせます。',
    rotate: '青い点で図形を、点 O で回転の中心を動かせます。',
    reflect: '青い点で図形を、オレンジの2点で直線 ℓ を動かせます。',
  };
  $('stageNote').textContent = notes[state.mode];
  const read = {
    translate: `矢印の向きに、横 ${state.vec.x}・たて ${state.vec.y} だけ動かす`,
    rotate: `点 O を中心に ${Math.abs(state.angle)}° ${state.angle >= 0 ? '左回り（反時計回り）' : '右回り（時計回り）'}に回す${Math.abs(state.angle) === 180 ? '（点対称移動）' : ''}`,
    reflect: '直線 ℓ を折り目として折り返す',
  };
  $('readout').textContent = read[state.mode];
  const hints = {
    translate: '対応する点を結ぶ線分は、どれも平行で、長さが等しくなります。',
    rotate: '対応する点は、回転の中心からの距離が等しく、∠AOA′ はどれも回転の角に等しくなります。',
    reflect: '対応する点を結ぶ線分は、対称の軸 ℓ と垂直に交わり、その交点で2等分されます。',
  };
  $('hint').textContent = hidden ? '移動した図形はどこにできるかな？　方眼に予想をかいてみよう。' : hints[state.mode];
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.t = 1; sketch.clear(); update(); }));
document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.shape = b.dataset.shape; update(); }));
$('angleRange').addEventListener('input', (e) => { state.angle = Number(e.target.value); update(); });
$('imageChk').addEventListener('change', (e) => { state.image = e.target.checked; update(); });
$('guideChk').addEventListener('change', (e) => { state.guide = e.target.checked; update(); });

$('playBtn').addEventListener('click', () => {
  const start = performance.now();
  state.image = true;
  const step = (now) => {
    state.t = Math.min(1, (now - start) / 1600);
    update();
    if (state.t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

let locked = false;
const free = () => !sketch.enabled && !locked;
draggable(plane, [
  { get: () => state.pos, set: (x, y) => { state.pos = { x: snap(x, 1), y: snap(y, 1) }; }, enabled: () => !sketch.enabled },
  {
    get: () => ({ x: state.pos.x + state.vec.x, y: state.pos.y + state.vec.y - 1.2 }),
    set: (x, y) => { state.vec = { x: snap(x - state.pos.x, 1), y: snap(y + 1.2 - state.pos.y, 1) }; },
    enabled: () => state.mode === 'translate' && free(),
  },
  { get: () => state.O, set: (x, y) => { state.O = { x: snap(x, 1), y: snap(y, 1) }; }, enabled: () => state.mode === 'rotate' && free() },
  { get: () => state.L1, set: (x, y) => { const p = { x: snap(x, 1), y: snap(y, 1) }; if (p.x !== state.L2.x || p.y !== state.L2.y) state.L1 = p; }, enabled: () => state.mode === 'reflect' && free() },
  { get: () => state.L2, set: (x, y) => { const p = { x: snap(x, 1), y: snap(y, 1) }; if (p.x !== state.L1.x || p.y !== state.L1.y) state.L2 = p; }, enabled: () => state.mode === 'reflect' && free() },
], () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('transformations', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.shape) state.shape = v.shape;
    const a = v.angle === null || v.angle === '' ? NaN : Number(v.angle);
    if (Number.isFinite(a)) state.angle = Math.max(-180, Math.min(180, Math.round(a / 15) * 15));
    state.t = 1;
    state.image = true;
    state.guide = !!v.guides;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  locked = !!v.lock;
  $('angleRange').disabled = locked;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

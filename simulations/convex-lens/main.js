'use strict';

/*
 * 凸レンズの像（中1 理1-(1)）
 * 物体の位置を動かすと、実像・虚像の位置と大きさが変わる。作図の3本の光線を表示する。
 * スクリーンを動かして、はっきりうつる位置をさがすこともできる。
 */

const { Plane, Sketch, draggable, COLORS, fmt, snap, redrawer } = window.Plot;
const O = window.Optics;
const $ = (id) => document.getElementById(id);

const RAY_COLORS = ['#d0402b', '#1f7ad1', '#23885b'];
const LENS_H = 5.5; // レンズの半分の高さ

const state = {
  f: 5,
  a: 12,    // 物体とレンズの距離
  h: 3,     // 物体の高さ
  screen: false,
  sx: 9,    // スクリーンの位置
  rays: [true, true, true],
  image: true,
  grid: true,
};
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -20, xmax: 20, ymin: -7, ymax: 7 });
const sketch = new Sketch(plane, { onChange: () => redraw() });

// 像の位置と大きさ（レンズの式 1/a + 1/b = 1/f）
function imageOf() {
  const { a, f, h } = state;
  if (Math.abs(a - f) < 1e-9) return null;
  const b = (a * f) / (a - f);
  return { b, x: b, h: (-h * b) / a, real: b > 0 };
}

function lensShape() {
  const { ctx } = plane;
  const top = plane.Y(LENS_H);
  const bottom = plane.Y(-LENS_H);
  const cx = plane.X(0);
  const w = Math.max(10, plane.sx * 0.9);
  ctx.save();
  ctx.fillStyle = 'rgba(120,180,230,0.28)';
  ctx.strokeStyle = '#4b88b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.quadraticCurveTo(cx + w, (top + bottom) / 2, cx, bottom);
  ctx.quadraticCurveTo(cx - w, (top + bottom) / 2, cx, top);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function arrowObject(x, h, color, dashed) {
  plane.vector(x, 0, x, h, { color, width: 4.5, head: 14, dash: dashed ? [6, 5] : null });
}

function draw() {
  const { f, a, h } = state;
  plane.begin();
  const r = plane.r;
  if (state.grid) plane.grid();
  // 光軸と焦点
  plane.segment(r.xmin, 0, r.xmax, 0, { color: COLORS.ink, width: 1.5 });
  for (const [x, name] of [[-f, 'F'], [f, 'F'], [-2 * f, '2F'], [2 * f, '2F']]) {
    plane.point(x, 0, { r: name === 'F' ? 5 : 3.5, color: name === 'F' ? COLORS.ink : COLORS.soft });
    plane.text(name, x, 0, { align: 'center', dy: 16, color: name === 'F' ? COLORS.ink : COLORS.soft, bold: name === 'F', size: 14 });
  }
  lensShape();

  const img = imageOf();
  const T = { x: -a, y: h };
  const showAns = lesson.answer === 'show';

  // 作図の3本の光線：レンズに入るまで → レンズから先
  const rays = [];
  rays.push({ hit: { x: 0, y: h }, out: O.unit({ x: f, y: -h }) });
  rays.push({ hit: { x: 0, y: 0 }, out: O.unit({ x: a, y: -h }) });
  if (Math.abs(a - f) > 1e-9) {
    const y3 = (-h * f) / (a - f);
    if (Math.abs(y3) <= LENS_H + 3) rays.push({ hit: { x: 0, y: y3 }, out: { x: 1, y: 0 } });
    else rays.push(null);
  } else rays.push(null);

  rays.forEach((ray, i) => {
    if (!ray || !state.rays[i]) return;
    const c = RAY_COLORS[i];
    plane.vector(T.x, T.y, ray.hit.x, ray.hit.y, { color: c, width: 2.5, mid: 0.5 });
    if (!showAns) return;
    const e = O.rayEnd(plane, ray.hit, ray.out);
    plane.vector(ray.hit.x, ray.hit.y, e.x, e.y, { color: c, width: 2.5, mid: 0.3 });
    // 虚像：レンズを出た光を反対向きにのばす
    if (img && !img.real && state.image) plane.segment(ray.hit.x, ray.hit.y, img.x, img.h, { color: c, width: 1.5, dash: [6, 5] });
  });

  // スクリーン
  if (state.screen) {
    plane.rect(state.sx - 0.12, -LENS_H - 0.5, state.sx + 0.12, LENS_H + 0.5, { fill: '#c9ced4', stroke: '#8a96a3', width: 1.5 });
    if (img && img.real && showAns) {
      const blur = (Math.abs(state.sx - img.b) / img.b) * LENS_H; // ぼやけの大きさ（レンズの大きさに比例）
      const hs = (img.h * state.sx) / img.b;
      if (blur < 0.15) {
        plane.vector(state.sx, 0, state.sx, img.h, { color: COLORS.warm, width: 5, head: 14 });
      } else {
        const { ctx } = plane;
        ctx.save();
        const g = ctx.createRadialGradient(plane.X(state.sx), plane.Y(hs / 2), 2, plane.X(state.sx), plane.Y(hs / 2), Math.max(3, (Math.abs(hs) / 2 + blur) * plane.sy));
        g.addColorStop(0, 'rgba(226,112,58,0.45)');
        g.addColorStop(1, 'rgba(226,112,58,0)');
        ctx.fillStyle = g;
        ctx.fillRect(plane.X(state.sx) - 10, plane.Y(Math.max(0, hs) + blur), 20, (Math.abs(hs) + 2 * blur) * plane.sy);
        ctx.restore();
      }
    }
    plane.text('スクリーン', state.sx, LENS_H + 0.5, { align: 'center', dy: -10, color: COLORS.soft, size: 13 });
  }

  arrowObject(-a, h, COLORS.ink);
  plane.text('物体', -a, h, { align: 'center', dy: -16, bold: true });
  if (img && state.image && showAns) {
    arrowObject(img.x, img.h, COLORS.warm, !img.real);
    plane.text(img.real ? '実像' : '虚像', img.x, img.h, { align: 'center', dy: img.h > 0 ? -16 : 18, bold: true, color: COLORS.warm });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function update() {
  $('fRange').value = state.f;
  $('fVal').textContent = `${fmt(state.f, 1)} cm`;
  document.querySelectorAll('.rayChk').forEach((c) => { c.checked = state.rays[Number(c.dataset.ray)]; });
  const showAns = lesson.answer === 'show';
  $('imageChk').checked = state.image && showAns;
  $('imageChk').disabled = !showAns;
  $('gridChk').checked = state.grid;
  $('screenChk').checked = state.screen;

  const img = imageOf();
  const { a, f } = state;
  let kind;
  let hint;
  if (!img) { kind = '像はできない'; hint = '物体が焦点の位置にあると、レンズを通った光は平行に進み、像はできません。'; }
  else if (img.real) {
    kind = '実像（上下左右が逆）';
    hint = a > 2 * f ? '物体が焦点距離の2倍より遠いとき、実像は物体より小さくなります。'
      : Math.abs(a - 2 * f) < 1e-9 ? '物体が焦点距離の2倍の位置にあるとき、実像は物体と同じ大きさです。'
        : '物体が焦点と焦点距離の2倍の位置の間にあるとき、実像は物体より大きくなります。';
  } else {
    kind = '虚像（物体と同じ向き）';
    hint = '物体が焦点より内側にあると、スクリーンにはうつりません。レンズをのぞくと大きな虚像が見えます（虫めがね）。';
  }
  if (!showAns) { kind = '像はどこにできるかな？'; hint = '「✏ 作図する」で光線をかいて、像の位置を求めよう。'; }
  $('kind').textContent = kind;
  $('hint').textContent = hint;
  const mag = img ? Math.abs(img.b / a) : null;
  $('readout').innerHTML = `物体とレンズの距離 <b>${fmt(a, 1)}</b> cm<br>`
    + (showAns && img
      ? `像とレンズの距離 <b>${fmt(Math.abs(img.b), 1)}</b> cm（${img.real ? 'レンズの反対側' : '物体と同じ側'}）<br>像の大きさ 物体の <b>${fmt(mag, 2)}</b> 倍`
      : '像とレンズの距離 <b>？</b>');
  redraw();
}

// ---------- 操作 ----------

$('fRange').addEventListener('input', (e) => { state.f = Number(e.target.value); update(); });
document.querySelectorAll('.rayChk').forEach((c) => c.addEventListener('change', () => {
  state.rays[Number(c.dataset.ray)] = c.checked;
  update();
}));
$('imageChk').addEventListener('change', (e) => { state.image = e.target.checked; update(); });
$('gridChk').addEventListener('change', (e) => { state.grid = e.target.checked; update(); });
$('screenChk').addEventListener('change', (e) => { state.screen = e.target.checked; update(); });

let objectLocked = false;
draggable(plane, [
  {
    get: () => ({ x: -state.a, y: state.h }),
    set: (x, y) => {
      if (objectLocked) return;
      state.a = Math.max(1, Math.min(19, snap(-x, 0.5)));
      state.h = Math.max(1, Math.min(4.5, snap(y, 0.5)));
    },
    enabled: () => !sketch.enabled,
  },
  {
    get: () => ({ x: state.sx, y: 0 }),
    set: (x) => { state.sx = Math.max(1, Math.min(19.5, snap(x, 0.25))); },
    enabled: () => state.screen && !sketch.enabled,
  },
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
window.Steps.init('convex-lens', (v, { entered }) => {
  if (entered) {
    const f = v.f === null || v.f === '' ? NaN : Number(v.f);
    if (Number.isFinite(f)) state.f = Math.max(3, Math.min(8, f));
    const a = v.objX === null || v.objX === '' ? NaN : Number(v.objX);
    if (Number.isFinite(a)) state.a = Math.max(1, Math.min(19, a));
    const on = v.rays !== 'none';
    state.rays = [on, on, on];
    state.screen = !!v.screen;
    state.image = true;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  $('fRange').disabled = !!v.fLock;
  objectLocked = !!v.objLock;
  lesson.answer = v.answer;
  $('predictTools').hidden = v.predict === 'off';
  if (v.predict === 'off') setPredictMode(false);
  else if (entered) setPredictMode(v.predict === 'start');
  update();
});

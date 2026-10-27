'use strict';

/*
 * 球面鏡（物理 (2) 光）
 * 鏡は x ＝ 0（近軸として平面で反射させる）。物体は x ＝ −a（鏡の前は左）。1/a ＋ 1/b ＝ 1/F（凹 F ＝ f、凸 F ＝ −f）。
 * 実像（b ＞ 0）は x ＝ −b（鏡の前）、虚像（b ＜ 0）は x ＝ −b（鏡の後ろ）。高さは −h b / a。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mir: 'concave', a: 25, f: 10, h: 3, rays: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -45, xmax: 25, ymin: -12, ymax: 10 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(plane, [{ get: () => ({ x: -state.a, y: state.h }), set: (x) => { if (lesson.lock) return; state.a = Math.round(Math.max(2, Math.min(40, -x)) * 2) / 2; update(); } }], () => {});
const F = () => (state.mir === 'concave' ? state.f : -state.f);
function image() { const Fv = F(); if (Math.abs(state.a - Fv) < 1e-6) return null; const b = 1 / (1 / Fv - 1 / state.a); return { b, x: -b, h: (-state.h * b) / state.a }; }
const at = (x1, y1, x2, y2, X) => y1 + ((y2 - y1) * (X - x1)) / (x2 - x1);
function draw() {
  const hidden = lesson.answer !== 'show', a = state.a, h = state.h, Fv = F(), img = image(), R = 2 * state.f;
  plane.begin(); plane.grid(); plane.segment(-45, 0, 25, 0, { color: COLORS.ink, width: 1.5 });
  // 鏡（光軸の近くを強調した弧）
  const pts = [], s = state.mir === 'concave' ? 1 : -1; for (let y = -9; y <= 9; y += 0.5) pts.push([s * (y * y) / (2 * R) * 0.6, y]); plane.poly(pts, { color: '#5b6672', width: 4 });
  for (let y = -9; y <= 9; y += 1.2) plane.segment(s * (y * y) / (2 * R) * 0.6, y, s * (y * y) / (2 * R) * 0.6 + 1.2, y - 0.8, { color: '#9aa5b1', width: 1 });
  const fx = state.mir === 'concave' ? -state.f : state.f, cx = 2 * fx;
  plane.point(fx, 0, { r: 4, color: COLORS.ink, label: 'F' }); if (Math.abs(cx) < 45) plane.point(cx, 0, { r: 4, color: COLORS.ink, label: 'C' });
  plane.vector(-a, 0, -a, h, { color: COLORS.main, width: 4 });
  sketch.draw();
  if (state.rays && !hidden) {
    const col = 'rgba(226,112,58,0.9)', vcol = 'rgba(226,112,58,0.5)';
    // ① 平行に入る → 焦点を通る（凸：焦点から出たように）
    plane.segment(-a, h, 0, h, { color: col, width: 2 });
    const y1 = at(0, h, fx, 0, -45); plane.segment(0, h, -45, state.mir === 'concave' ? y1 : at(fx, 0, 0, h, -45) * 1 + 0, { color: col, width: 2 });
    if (state.mir === 'convex') { plane.segment(0, h, -45, at(fx, 0, 0, h, -45), { color: col, width: 2 }); plane.segment(0, h, fx, 0, { color: vcol, width: 1.5, dash: [5, 4] }); }
    // ② 中心 C を通る → そのまま返る
    if (Math.abs(-a - cx) > 0.3) { const yc = at(-a, h, cx, 0, 0); if (Math.abs(yc) < 10) { plane.segment(-a, h, 0, yc, { color: col, width: 2 }); plane.segment(0, yc, -45, at(-a, h, 0, yc, -45), { color: col, width: 1.5 }); if (img && img.b < 0) plane.segment(0, yc, cx, 0, { color: vcol, width: 1.5, dash: [5, 4] }); } }
    // ③ 焦点を通る（凸：焦点へ向かう）→ 平行に返る
    if (Math.abs(-a - fx) > 0.3) { const yf = at(-a, h, fx, 0, 0); if (Math.abs(yf) < 10) { plane.segment(-a, h, 0, yf, { color: col, width: 2 }); plane.segment(0, yf, -45, yf, { color: col, width: 2 }); if (img && img.b < 0) plane.segment(0, yf, 25, yf, { color: vcol, width: 1.5, dash: [5, 4] }); } }
    if (img && img.b < 0 && state.mir === 'concave') { plane.segment(0, h, 25, at(fx, 0, 0, h, 25), { color: vcol, width: 1.5, dash: [5, 4] }); }
  }
  if (img && !hidden && img.x > -45 && img.x < 25) plane.vector(img.x, 0, img.x, Math.max(-11, Math.min(9.5, img.h)), { color: COLORS.red, width: 4, dash: img.b < 0 ? [6, 4] : undefined });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', Fv = F(), img = image();
  document.querySelectorAll('#mirSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.mir); b.disabled = lesson.lock && b.dataset.k !== state.mir; });
  $('aR').value = state.a; $('aV').textContent = `${fmt(state.a, 1)} cm`; $('fR').value = state.f; $('fV').textContent = `${fmt(state.f, 1)} cm`;
  $('aR').disabled = $('fR').disabled = lesson.lock; $('raysChk').checked = state.rays;
  $('aR').dataset.snap = `${fmt(state.f, 1)},${fmt(2 * state.f, 1)},10,20,30`;
  $('calc').innerHTML = `鏡の半径 R ＝ 2f ＝ ${fmt(2 * state.f, 1)} cm<br>1/${fmt(state.a, 1)} ＋ 1/b ＝ 1/(${fmt(Fv, 1)}) → b ＝ <b></b><br>像：<span></span>`;
  hideable($('calc').querySelector('b'), img ? `${fmt(img.b, 2)} cm` : '像はできない（a ＝ f）', hidden);
  hideable($('calc').querySelector('span'), img ? `${fmt(Math.abs(img.b / state.a), 3)} 倍、${img.b > 0 ? '鏡の前に倒立の実像' : '鏡の後ろに正立の虚像'}` : '－', hidden);
  redraw();
}
document.querySelectorAll('#mirSeg button').forEach((b) => b.addEventListener('click', () => { state.mir = b.dataset.k; update(); }));
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); update(); });
$('raysChk').addEventListener('change', (e) => { state.rays = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('spherical-mirror', (v, { entered }) => {
  if (entered) { if (v.mirror === 'concave' || v.mirror === 'convex') state.mir = v.mirror; for (const k of ['a', 'f']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

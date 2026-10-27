'use strict';

/*
 * レンズの式（物理 (2) 光）
 * レンズは x ＝ 0、物体は x ＝ −a、高さ 3。1/a ＋ 1/b ＝ 1/F（F ＝ f または −f）、像は x ＝ b、高さ −3b/a。
 * 光線は「光軸に平行 → 焦点」「中心 → 直進」「焦点へ向かう（焦点を通る）→ 平行」の 3 本。虚像は点線でのばす。
 */

const { Plane, Sketch, draggable, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { lens: 'convex', a: 15, f: 10, h: 3, rays: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -45, xmax: 45, ymin: -14, ymax: 12 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(plane, [{ get: () => ({ x: -state.a, y: state.h }), set: (x) => { if (lesson.lock) return; state.a = Math.round(Math.max(2, Math.min(40, -x)) * 2) / 2; update(); } }], () => {});
const F = () => (state.lens === 'convex' ? state.f : -state.f);
function image() { const Fv = F(), a = state.a; if (Math.abs(a - Fv) < 1e-6) return null; const b = 1 / (1 / Fv - 1 / a); return { b, h: (-state.h * b) / a }; }
function extend(x1, y1, x2, y2, toX) { const k = (toX - x1) / (x2 - x1); return [toX, y1 + (y2 - y1) * k]; }
function draw() {
  const hidden = lesson.answer !== 'show', Fv = F(), a = state.a, h = state.h, img = image();
  plane.begin(); plane.grid();
  plane.segment(-45, 0, 45, 0, { color: COLORS.ink, width: 1.5 });
  // レンズ
  if (state.lens === 'convex') plane.poly([[0, 10], [1.2, 0], [0, -10], [-1.2, 0]], { close: true, fill: 'rgba(80,160,230,0.25)', color: '#1f7ad1', width: 2 });
  else plane.poly([[-1.5, 10], [1.5, 10], [0.4, 0], [1.5, -10], [-1.5, -10], [-0.4, 0]], { close: true, fill: 'rgba(80,160,230,0.25)', color: '#1f7ad1', width: 2 });
  for (const s of [-1, 1]) { plane.point(s * state.f, 0, { r: 4, color: COLORS.ink, label: 'F' }); plane.point(s * 2 * state.f, 0, { r: 2.5, color: COLORS.soft }); }
  plane.vector(-a, 0, -a, h, { color: COLORS.main, width: 4 });
  sketch.draw();
  if (state.rays && !hidden) {
    const col = 'rgba(226,112,58,0.9)', vcol = 'rgba(226,112,58,0.5)';
    // ① 平行 → 焦点（凹：焦点 −f から出たように）
    plane.segment(-a, h, 0, h, { color: col, width: 2 });
    const p1 = state.lens === 'convex' ? extend(0, h, Fv, 0, 45) : extend(Fv, 0, 0, h, 45);
    plane.segment(0, h, p1[0], p1[1], { color: col, width: 2 });
    if (state.lens === 'concave' || (img && img.b < 0)) { const q = extend(0, h, p1[0], p1[1], -45); plane.segment(0, h, q[0], q[1], { color: vcol, width: 1.5, dash: [5, 4] }); }
    // ② 中心 → 直進
    const p2 = extend(-a, h, 0, 0, 45); plane.segment(-a, h, p2[0], p2[1], { color: col, width: 2 });
    if (img && img.b < 0) { const q = extend(-a, h, 0, 0, -45); plane.segment(-a, h, q[0], q[1], { color: vcol, width: 1.5, dash: [5, 4] }); }
    // ③ 焦点を通る（凸：手前の焦点 −f を通る、凹：向こうの焦点 ＋f へ向かう）→ 平行
    const target = state.lens === 'convex' ? -state.f : state.f;
    if (Math.abs(-a - target) > 0.3) { const hit = extend(-a, h, target, 0, 0); if (Math.abs(hit[1]) < 12) { plane.segment(-a, h, 0, hit[1], { color: col, width: 2 }); plane.segment(0, hit[1], 45, hit[1], { color: col, width: 2 }); if (img && img.b < 0) plane.segment(0, hit[1], -45, hit[1], { color: vcol, width: 1.5, dash: [5, 4] }); } }
  }
  if (img && !hidden && Math.abs(img.b) < 45) plane.vector(img.b, 0, img.b, Math.max(-13, Math.min(11, img.h)), { color: COLORS.red, width: 4, dash: img.b < 0 ? [6, 4] : undefined });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', Fv = F(), img = image();
  document.querySelectorAll('#lensSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.lens); b.disabled = lesson.lock && b.dataset.k !== state.lens; });
  $('aR').value = state.a; $('aV').textContent = `${fmt(state.a, 1)} cm`; $('fR').value = state.f; $('fV').textContent = `${fmt(state.f, 1)} cm`;
  $('aR').disabled = $('fR').disabled = lesson.lock; $('raysChk').checked = state.rays;
  $('aR').dataset.snap = `${fmt(state.f, 1)},${fmt(2 * state.f, 1)},10,20,30`;
  $('calc').innerHTML = `1/${fmt(state.a, 1)} ＋ 1/b ＝ 1/(${fmt(Fv, 1)})<br>像の位置 b ＝ <b></b><br>倍率・像の種類：<span></span>`;
  hideable($('calc').querySelector('b'), img ? `${fmt(img.b, 2)} cm` : '像はできない（a ＝ f：光が平行に出る）', hidden);
  hideable($('calc').querySelector('span'), img ? `${fmt(Math.abs(img.b / state.a), 3)} 倍、${img.b > 0 ? 'レンズの反対側に倒立の実像' : '物体と同じ側に正立の虚像'}` : '－', hidden);
  redraw();
}
document.querySelectorAll('#lensSeg button').forEach((b) => b.addEventListener('click', () => { state.lens = b.dataset.k; update(); }));
$('aR').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); update(); });
$('raysChk').addEventListener('change', (e) => { state.rays = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('lens-formula', (v, { entered }) => {
  if (entered) { if (v.lens === 'convex' || v.lens === 'concave') state.lens = v.lens; for (const k of ['a', 'f']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

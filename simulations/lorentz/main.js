'use strict';

/*
 * ローレンツ力と荷電粒子の運動（物理 (3) 電磁気）
 * 磁場は紙面の奥向き（−z）に一様、x ＜ 0 は磁場なし（粒子は左から入る）。r ＝ m v⊥/(|q|B)、T ＝ 2πm/(|q|B)。
 * 正の電荷は、奥向きの磁場の中で右向きに進むと上向きの力（反時計回り）。電子は逆回り。
 * 図の長さの単位は見やすく選んだ（陽子 2×10⁶ m/s・0.05 T で r ≒ 42 cm → 画面では 1 目もり 10 cm）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PT = { p: { n: '陽子', m: 1.673e-27, q: 1.602e-19 }, e: { n: '電子', m: 9.109e-31, q: -1.602e-19 }, a: { n: 'α 粒子', m: 6.645e-27, q: 3.204e-19 } };
const state = { mode: 'circle', p: 'p', v: 2, B: 0.05, ang: 60, t: -1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 10, ymin: -6, ymax: 6 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const view = new Solid3D.View($('plane'), { yaw: 30, pitch: 18, onChange: () => redraw(), rotatable: false });
const R = () => { const P = PT[state.p], v = state.v * 1e6 * (state.mode === 'helix' ? Math.sin((state.ang * Math.PI) / 180) : 1); return (P.m * v) / (Math.abs(P.q) * state.B); };
const T = () => { const P = PT[state.p]; return (2 * Math.PI * P.m) / (Math.abs(P.q) * state.B); };
function draw() {
  const hidden = lesson.answer !== 'show', P = PT[state.p], r = R(), sc = state.p === 'e' ? 10000 : 10; // 1 目もり：陽子・α は 10 cm、電子は 0.1 mm
  view.rotatable = state.mode === 'helix';
  if (state.mode === 'circle') {
    const up = PT[state.p].q > 0; plane.setView({ xmin: -6, xmax: 10, ymin: up ? -2.5 : -10, ymax: up ? 10 : 2.5 });
    plane.begin(); plane.grid();
    plane.rect(0, -10, 10, 10, { fill: 'rgba(31,122,209,0.06)' });
    for (let x = 0.5; x < 10; x += 1.2) for (let y = -9.5; y < 10; y += 1.2) { plane.segment(x - 0.12, y - 0.12, x + 0.12, y + 0.12, { color: 'rgba(31,122,209,0.35)', width: 1.2 }); plane.segment(x - 0.12, y + 0.12, x + 0.12, y - 0.12, { color: 'rgba(31,122,209,0.35)', width: 1.2 }); }
    sketch.draw();
    const rr = r * sc, s = Math.sign(P.q); // 半径（目もり）
    const t = state.t, w = 1; // 1 秒で 1 ラジアン進むように見せる
    let x, y, ph = 0;
    if (t < 0) { x = -5; y = 0; }
    else if (t < 5) { x = -5 + t; y = 0; }
    else { ph = Math.min((t - 5) * w, Math.PI); x = rr * Math.sin(ph); y = s * rr * (1 - Math.cos(ph)); }
    if (!hidden || t >= 5) { const end = hidden ? ph : Math.PI, pts = []; for (let k = 0; k <= 60; k++) { const a = (end * k) / 60; pts.push([rr * Math.sin(a), s * rr * (1 - Math.cos(a))]); } plane.segment(-5, 0, 0, 0, { color: 'rgba(226,112,58,0.6)', width: 2 }); plane.poly(pts, { color: COLORS.warm, width: 2.5 }); if (!hidden && rr < 12) plane.point(0, s * rr, { r: 3, color: COLORS.soft, label: '中心' }); }
    plane.point(x, y, { r: 7, color: P.q > 0 ? '#d0402b' : '#1f7ad1' });
    if (t >= 5 && !hidden) { const cx = 0, cy = s * rr, dx = cx - x, dy = cy - y, m = Math.hypot(dx, dy) || 1; plane.vector(x, y, x + (dx / m) * 1.5, y + (dy / m) * 1.5, { color: COLORS.red, width: 3 }); }
    plane.text(state.p === 'e' ? '1 目もり ＝ 0.1 mm' : '1 目もり ＝ 10 cm', 9.8, up ? -2.1 : 2.1, { align: 'right', size: 11, color: COLORS.soft, bg: false });
  } else {
    view.begin(4, [0, 0, 2]);
    const a = (state.ang * Math.PI) / 180, rr = 1.5, pitch = (2 * Math.PI * rr) / Math.tan(Math.max(a, 0.05)) * 0.25, s = Math.sign(P.q);
    for (const [x, y] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) view.line([x, y, -0.5], [x, y, 5], { color: 'rgba(31,122,209,0.35)', width: 1.5 });
    view.line([0, 0, -0.5], [0, 0, 5.2], { color: COLORS.main, width: 1.5, dash: [4, 4] }); view.text('B', [0, 0, 5.4], { bold: true, color: COLORS.main });
    const n = state.t < 0 ? (hidden ? 0 : 400) : Math.min(400, Math.floor(state.t * 60)), pts = [];
    for (let k = 0; k <= n; k++) { const ph = (k / 400) * 6 * Math.PI; pts.push([rr * Math.sin(ph), s * rr * (1 - Math.cos(ph)), (ph / (2 * Math.PI)) * pitch]); }
    if (pts.length > 1) view.poly(pts, { color: COLORS.warm, width: 2.5 });
    const last = pts[pts.length - 1] || [0, 0, 0]; view.point(last, { r: 6, color: P.q > 0 ? '#d0402b' : '#1f7ad1' });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = PT[state.p], r = R(), a = (state.ang * Math.PI) / 180, v = state.v * 1e6;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#pSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.p); b.disabled = lesson.lock && b.dataset.p !== state.p; });
  $('angRow').hidden = state.mode !== 'helix'; $('predictTools').style.display = state.mode === 'helix' ? 'none' : '';
  for (const [id, k, f] of [['vR', 'v', (x) => `${fmt(x, 2)}×10⁶ m/s`], ['bR', 'B', (x) => `${fmt(x, 3)} T`], ['aR', 'ang', (x) => `${x}°`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'vR'; }
  $('note').textContent = state.mode === 'helix' ? '磁場は上向き（立体の図。ドラッグで回せる）。' : '× の印：紙面の奥向きの磁場（一様）。';
  const f = Math.abs(P.q) * v * state.B * (state.mode === 'helix' ? Math.sin(a) : 1);
  $('calc').innerHTML = `${P.n}：m ＝ ${P.m.toExponential(3)} kg、q ＝ ${P.q.toExponential(3)} C<br>ローレンツ力 f ＝ |q|vB${state.mode === 'helix' ? ' sin θ' : ''} ＝ ${f.toExponential(3)} N<br>半径 r ＝ mv⊥/(|q|B) ＝ <b></b><br>周期 T ＝ 2πm/(|q|B) ＝ <span></span>${state.mode === 'helix' ? `<br>1 周で B の向きに進む距離（ピッチ）＝ <i></i>` : `<br>回る向き：<i></i>`}`;
  hideable($('calc').querySelector('b'), r >= 0.01 ? `${fmt(r * 100, 3)} cm` : `${fmt(r * 1000, 3)} mm`, hidden);
  hideable($('calc').querySelector('span'), `${T().toExponential(3)} s（速さによらない）`, hidden);
  hideable($('calc').querySelector('i'), state.mode === 'helix' ? `${fmt(v * Math.cos(a) * T() * 100, 3)} cm` : P.q > 0 ? '反時計回り（左手の法則）' : '時計回り（負の電荷なので逆）', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.t >= 0) { state.t += dt * (state.mode === 'helix' ? 1 : 2); if (state.t > 12) state.t = 12; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.t = 0; update(); });
$('resetBtn').addEventListener('click', () => { state.t = -1; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = -1; update(); }));
document.querySelectorAll('#pSeg button').forEach((b) => b.addEventListener('click', () => { state.p = b.dataset.p; state.t = -1; update(); }));
for (const [id, k] of [['vR', 'v'], ['bR', 'B'], ['aR', 'ang']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.t = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('lorentz', (v, { entered }) => {
  if (entered) { if (v.mode === 'circle' || v.mode === 'helix') state.mode = v.mode; if (PT[v.particle]) state.p = v.particle; for (const k of ['v', 'B']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.t = -1; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

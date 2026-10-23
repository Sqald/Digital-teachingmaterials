'use strict';

/*
 * 等速円運動と向心力（物理 (1) 円運動）
 * 半径 r、角速度 ω の等速円運動：速さ v ＝ rω、周期 T ＝ 2π/ω。
 * 速度の向きは接線方向で、向きが変わり続けるので加速度がある。加速度は中心向きで a ＝ rω² ＝ v²/r。
 * 物体を円運動させるには中心向きの力（向心力）F ＝ mrω² が必要。ひもを切ると、そのときの速度の向き（接線方向）にまっすぐ進む。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { r: 1.5, w: 1.5, m: 1, th: Math.PI / 6, playing: false, cut: null, vel: true, acc: true, dv: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -2.7, xmax: 2.7, ymin: -2.5, ymax: 2.5, xLabel: '', yLabel: '' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function where() {
  const { r, w } = state;
  if (state.cut) {
    const c = state.cut;
    return { x: c.x + c.vx * c.t, y: c.y + c.vy * c.t, vx: c.vx, vy: c.vy, free: true };
  }
  const th = state.th;
  return { x: r * Math.cos(th), y: r * Math.sin(th), vx: -r * w * Math.sin(th), vy: r * w * Math.cos(th), free: false };
}

function draw() {
  const s = state, show = lesson.answer === 'show';
  plane.begin();
  plane.circle(0, 0, s.r, { color: '#c3cad1', width: 2, dash: [6, 5] });
  plane.point(0, 0, { r: 5, color: COLORS.ink });
  plane.text('O', 0, 0, { dx: -14, dy: 10, size: 13, bold: true });
  const p = where();
  if (!p.free) plane.segment(0, 0, p.x, p.y, { color: COLORS.soft, width: 2 });
  else plane.segment(s.cut.x, s.cut.y, p.x, p.y, { color: COLORS.red, width: 2, dash: [5, 4] });
  sketch.draw();
  // 矢印が長くなりすぎないように、大きいときは縮めてかく
  const kv = 0.45 * Math.min(1, 5 / (s.r * s.w)), ka = 0.18 * Math.min(1, 9 / (s.r * s.w * s.w));
  if (s.vel) {
    plane.vector(p.x, p.y, p.x + p.vx * kv, p.y + p.vy * kv, { color: COLORS.main, width: 3.5 });
    plane.text('v', p.x + p.vx * kv, p.y + p.vy * kv, { dx: 8, size: 15, bold: true, color: COLORS.main });
  }
  if (s.acc && !p.free && show) {
    const a = s.r * s.w * s.w;
    const ux = -p.x / s.r, uy = -p.y / s.r;
    plane.vector(p.x, p.y, p.x + ux * a * ka, p.y + uy * a * ka, { color: COLORS.red, width: 3.5 });
    plane.text('a・F', p.x + ux * a * ka, p.y + uy * a * ka, { dx: 6, dy: -10, size: 14, bold: true, color: COLORS.red });
  }
  if (s.dv && !p.free) {
    // 少し前の速度 v₁ と今の速度 v₂ を、同じ点から並べると Δv は中心向き
    const dth = 0.6, th1 = s.th - dth;
    const v1 = { x: -s.r * s.w * Math.sin(th1), y: s.r * s.w * Math.cos(th1) };
    const q = { x: s.r * Math.cos(th1), y: s.r * Math.sin(th1) };
    plane.point(q.x, q.y, { r: 4, color: 'rgba(31,122,209,0.5)' });
    plane.vector(q.x, q.y, q.x + v1.x * kv, q.y + v1.y * kv, { color: 'rgba(31,122,209,0.45)', width: 2.5 });
    const o = { x: p.x, y: p.y };
    plane.vector(o.x, o.y, o.x + v1.x * kv, o.y + v1.y * kv, { color: 'rgba(31,122,209,0.45)', width: 2.5, dash: [5, 4] });
    if (show) plane.vector(o.x + v1.x * kv, o.y + v1.y * kv, o.x + p.vx * kv, o.y + p.vy * kv, { color: COLORS.third, width: 3 });
    if (show) plane.text('Δv', o.x + ((v1.x + p.vx) / 2) * kv, o.y + ((v1.y + p.vy) / 2) * kv, { dx: -24, size: 14, bold: true, color: COLORS.third });
  }
  plane.circle(p.x, p.y, 10 + s.m * 3, { px: true, fill: COLORS.warm, color: COLORS.ink, width: 1.5 });
}
const redraw = redrawer(draw);

function update() {
  const s = state, v = s.r * s.w, a = s.r * s.w * s.w, hidden = lesson.answer !== 'show';
  for (const [k, u, d] of [['r', ' m', 2], ['w', ' rad/s', 2], ['m', ' kg', 1]]) {
    $(`${k}Range`).value = s[k];
    $(`${k}Range`).disabled = !!lesson.lock;
    $(`${k}Val`).textContent = fmt(s[k], d) + u;
  }
  $('velChk').checked = s.vel; $('accChk').checked = s.acc; $('dvChk').checked = s.dv;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 回す';
  $('cutBtn').disabled = !!s.cut;
  $('readout').innerHTML = `速さ v ＝ rω ＝ <b></b><br>周期 T ＝ 2π/ω ＝ <b></b><br>加速度 a ＝ rω² ＝ v²/r ＝ <b></b><br>向心力 F ＝ mrω² ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(v, 2)} m/s`, hidden);
  hideable(bs[1], `${fmt((2 * Math.PI) / s.w, 2)} s`, hidden);
  hideable(bs[2], `${fmt(a, 2)} m/s²`, hidden);
  hideable(bs[3], `${fmt(s.m * a, 2)} N`, hidden);
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.cut) {
    state.cut.t += dt;
    const p = where();
    if (Math.abs(p.x) > 6 || Math.abs(p.y) > 6) state.playing = false;
  } else state.th += state.w * dt;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
const play = () => { state.playing = true; last = performance.now(); requestAnimationFrame(loop); };
$('playBtn').addEventListener('click', () => { if (state.playing) state.playing = false; else { if (state.cut) { state.cut = null; } play(); } update(); });
$('cutBtn').addEventListener('click', () => {
  const p = where();
  state.cut = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, t: 0 };
  if (!state.playing) play();
  update();
});
$('resetBtn').addEventListener('click', () => { state.cut = null; state.playing = false; state.th = Math.PI / 6; update(); });
for (const k of ['r', 'w', 'm']) $(`${k}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.cut = null; update(); });
for (const [id, k] of [['velChk', 'vel'], ['accChk', 'acc'], ['dvChk', 'dv']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('circular-motion', (v, { entered }) => {
  if (entered) {
    for (const k of ['r', 'w', 'm']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    state.cut = null;
    state.playing = false;
    state.th = Math.PI / 6;
    state.vel = v.vel !== false;
    state.acc = v.acc !== false;
    state.dv = !!v.dv;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});

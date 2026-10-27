'use strict';

/*
 * 力のモーメントと剛体のつり合い（物理 (1) 剛体）
 * 長さ 1 m の棒、支点の位置 p。おもり A・B（位置 xa・xb、質量 ma・mb）と、棒の重さ（まん中に mr）。
 * 支点のまわりのモーメント（左回りを正）：Σ m g (p − x)。和が 0 ならつり合う。はなすと、和の向きに最大 12° までかたむく（見せるための動き）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { p: 0.5, xa: 0.2, ma: 2, xb: 0.8, mb: 1, mr: 1, bar: false, arm: true, held: true, ang: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -0.1, xmax: 1.1, ymin: -0.45, ymax: 0.35 });
function parts() { const L = [{ x: state.xa, m: state.ma, c: COLORS.main, n: 'A' }, { x: state.xb, m: state.mb, c: COLORS.red, n: 'B' }]; if (state.bar) L.push({ x: 0.5, m: state.mr, c: '#8a6b4a', n: '棒' }); return L; }
function moments() { let ccw = 0, cw = 0; for (const q of parts()) { const M = q.m * g * (state.p - q.x); if (M > 0) ccw += M; else cw -= M; } return { ccw, cw, net: ccw - cw }; }
const snap = (v) => Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
draggable(plane, [
  { get: () => ({ x: state.xa, y: -0.12 }), set: (x) => { if (lesson.lock) return; state.xa = snap(x); state.held = true; update(); } },
  { get: () => ({ x: state.xb, y: -0.12 }), set: (x) => { if (lesson.lock) return; state.xb = snap(x); state.held = true; update(); } },
], () => {});
function draw() {
  const hidden = lesson.answer !== 'show', a = state.ang, ca = Math.cos(a), sa = Math.sin(a), y0 = 0.05;
  const P = (x, dy = 0) => [state.p + (x - state.p) * ca - dy * sa, y0 + (x - state.p) * sa + dy * ca];
  plane.begin();
  plane.poly([[state.p, y0 - 0.005], [state.p - 0.05, -0.4], [state.p + 0.05, -0.4]], { close: true, fill: '#9aa5b1' });
  plane.rect(-0.1, -0.42, 1.1, -0.4, { fill: '#c9b48a' });
  plane.poly([P(0, 0.015), P(1, 0.015), P(1, -0.015), P(0, -0.015)], { close: true, fill: '#d9b98a', color: '#8a6b4a', width: 1.5 });
  for (let k = 0; k <= 10; k++) { const q = P(k / 10, 0.015), r = P(k / 10, 0.035); plane.segment(q[0], q[1], r[0], r[1], { color: '#8a6b4a', width: 1 }); }
  plane.point(state.p, y0, { r: 5, color: COLORS.ink });
  const maxM = Math.max(1, ...parts().map((q) => q.m)), sc = 0.22 / maxM;
  for (const q of parts()) {
    const top = P(q.x, -0.015);
    if (q.n !== '棒') { const h = 0.05 + q.m * 0.012, w = 0.035 + q.m * 0.008; plane.segment(top[0], top[1], top[0], top[1] - 0.06, { color: COLORS.ink, width: 1.5 }); plane.rect(top[0] - w / 2, top[1] - 0.06 - h, top[0] + w / 2, top[1] - 0.06, { fill: q.c }); plane.text(`${q.n} ${fmt(q.m, 1)} kg`, top[0], top[1] - 0.06 - h, { dy: 14, align: 'center', size: 12, bold: true, color: q.c }); }
    else plane.vector(top[0], top[1], top[0], top[1] - q.m * sc, { color: q.c, width: 3 });
    if (state.arm && q.m > 0) { const yy = -0.36 - (q.n === 'A' ? 0 : q.n === 'B' ? 0.02 : 0.04); plane.segment(state.p, yy, q.x, yy, { color: q.c, width: 2 }); plane.text(`${fmt(Math.abs(q.x - state.p), 2)} m`, (state.p + q.x) / 2, yy, { dy: -6, align: 'center', size: 11, color: q.c, bg: false }); }
  }
  if (state.held) plane.text('手で支えている', 0.5, 0.3, { align: 'center', size: 13, bold: true, color: COLORS.soft, bg: false });
  else if (!hidden) { const M = moments(); plane.text(Math.abs(M.net) < 1e-6 ? 'つり合っている' : M.net > 0 ? '左回り（反時計回り）に回る ↺' : '右回り（時計回り）に回る ↻', 0.5, 0.3, { align: 'center', size: 14, bold: true, color: Math.abs(M.net) < 1e-6 ? COLORS.second : COLORS.red, bg: false }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', M = moments();
  for (const [id, k, f] of [['pR', 'p', (v) => `${fmt(v * 100, 0)} cm`], ['xaR', 'xa', (v) => `${fmt(v * 100, 0)} cm`], ['maR', 'ma', (v) => `${fmt(v, 1)} kg`], ['xbR', 'xb', (v) => `${fmt(v * 100, 0)} cm`], ['mbR', 'mb', (v) => `${fmt(v, 1)} kg`], ['mrR', 'mr', (v) => `${fmt(v, 1)} kg`]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && !['xbR', 'mbR'].includes(id); }
  $('barChk').checked = state.bar; $('armChk').checked = state.arm; $('barRow').hidden = !state.bar;
  const lines = parts().filter((q) => q.m > 0).map((q) => `${q.n}：${fmt(q.m * g, 2)} N × ${fmt(Math.abs(q.x - state.p), 2)} m ＝ ${fmt(Math.abs(q.m * g * (state.p - q.x)), 3)} N·m（${q.x < state.p ? '左回り' : q.x > state.p ? '右回り' : '回さない'}）`);
  $('calc').innerHTML = `${lines.join('<br>')}<br>左回りの和 ＝ <b></b>、右回りの和 ＝ <span></span><br>結果：<i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(M.ccw, 3)} N·m`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(M.cw, 3)} N·m`, hidden);
  hideable($('calc').querySelector('i'), Math.abs(M.net) < 1e-6 ? 'つり合う（回らない）' : M.net > 0 ? '左回りに回る' : '右回りに回る', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; const M = moments(), target = state.held ? 0 : Math.max(-0.21, Math.min(0.21, Math.sign(M.net) * (Math.abs(M.net) > 1e-6 ? 0.21 : 0))); const d = target - state.ang; if (Math.abs(d) > 1e-4) { state.ang += d * Math.min(1, dt * 4); draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.held = false; update(); });
$('holdBtn').addEventListener('click', () => { state.held = true; update(); });
for (const [id, k] of [['pR', 'p'], ['xaR', 'xa'], ['maR', 'ma'], ['xbR', 'xb'], ['mbR', 'mb'], ['mrR', 'mr']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.held = true; update(); });
$('barChk').addEventListener('change', (e) => { state.bar = e.target.checked; state.held = true; update(); });
$('armChk').addEventListener('change', (e) => { state.arm = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('torque', (v, { entered }) => {
  if (entered) { for (const k of ['p', 'xa', 'ma', 'xb', 'mb', 'mr']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.bar !== undefined) state.bar = !!v.bar; state.held = true; state.ang = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 2力のつり合い（中1 理1-(1) 力の働き）
 * 厚紙につけた2本の糸をばねばかりで引く。2力がつり合うのは、
 * ①大きさが等しい ②向きが反対 ③同じ直線上（作用線が一致）のとき。
 * 大きさや向きを無段階で変えて手をはなすと、つり合っていなければ厚紙が動いたり回ったりする。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { f1: 2, a1: 180, f2: 2, a2: 0, h: 0, line: true, go: false, pos: { x: 0, y: 0, th: 0 }, vel: { x: 0, y: 0, w: 0 }, guess: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -4.5, ymax: 4.5 });
const SCALE = 1.1; // 1 N あたりの矢印の長さ
const rad = (d) => (d * Math.PI) / 180;

// 厚紙の上の糸をつける点（厚紙に固定した座標）
const local = () => [{ x: -2, y: 0 }, { x: 2, y: state.h }];
function world(p) { const { x, y, th } = state.pos; return { x: x + p.x * Math.cos(th) - p.y * Math.sin(th), y: y + p.x * Math.sin(th) + p.y * Math.cos(th) }; }
const forces = () => [{ x: state.f1 * Math.cos(rad(state.a1)), y: state.f1 * Math.sin(rad(state.a1)) }, { x: state.f2 * Math.cos(rad(state.a2)), y: state.f2 * Math.sin(rad(state.a2)) }];
function analyze() {
  const [F1, F2] = forces(), [P1, P2] = local().map(world);
  const net = { x: F1.x + F2.x, y: F1.y + F2.y };
  const c = { x: state.pos.x, y: state.pos.y };
  const torque = (P1.x - c.x) * F1.y - (P1.y - c.y) * F1.x + (P2.x - c.x) * F2.y - (P2.y - c.y) * F2.x;
  const eqMag = Math.abs(state.f1 - state.f2) < 1e-6;
  const opp = Math.abs(((state.a1 - state.a2 + 360) % 360) - 180) < 1e-6;
  // 同じ直線上：F1 の作用線の上に P2 があるか
  const u = { x: Math.cos(rad(state.a1)), y: Math.sin(rad(state.a1)) };
  const onLine = opp && Math.abs((P2.x - P1.x) * u.y - (P2.y - P1.y) * u.x) < 1e-6;
  const balanced = Math.hypot(net.x, net.y) < 1e-6 && Math.abs(torque) < 1e-6;
  const kind = balanced ? 'stay' : Math.hypot(net.x, net.y) < 1e-6 ? 'turn' : 'move';
  return { net, torque, eqMag, opp, onLine, balanced, kind, P1, P2, F1, F2 };
}

// 矢印の先のドラッグ
let drag = null;
$('plane').addEventListener('pointerdown', (e) => {
  if (lesson.lock || state.go) return;
  const p = plane.eventPos(e), z = analyze();
  [[z.P1, z.F1], [z.P2, z.F2]].forEach(([P, F], i) => { if (plane.distPx(p, P.x + F.x * SCALE, P.y + F.y * SCALE) < 16) drag = i; });
  if (drag !== null) $('plane').setPointerCapture(e.pointerId);
});
$('plane').addEventListener('pointermove', (e) => {
  if (drag === null) return;
  const p = plane.eventPos(e), z = analyze(), P = drag ? z.P2 : z.P1;
  let f = Math.min(5, Math.hypot(p.x - P.x, p.y - P.y) / SCALE), a = (Math.atan2(p.y - P.y, p.x - P.x) * 180) / Math.PI;
  f = Math.round(f * 10) / 10;
  if (drag === 0) { a = (a + 360) % 360; a = Math.max(90, Math.min(270, a)); if (Math.abs(a - 180) < 4) a = 180; if (Math.abs(f - state.f2) < 0.15) f = state.f2; state.f1 = f; state.a1 = Math.round(a); }
  else { a = Math.max(-90, Math.min(90, a)); if (Math.abs(a) < 4) a = 0; if (Math.abs(f - state.f1) < 0.15) f = state.f1; state.f2 = f; state.a2 = Math.round(a); }
  state.guess = null; update();
});
const end = () => { drag = null; };
$('plane').addEventListener('pointerup', end); $('plane').addEventListener('pointercancel', end);

function draw() {
  const z = analyze(), { x, y } = state.pos;
  plane.begin(); plane.grid();
  const corners = [[-2.6, -1.8], [2.6, -1.8], [2.6, 1.8], [-2.6, 1.8]].map(([px, py]) => world({ x: px, y: py }));
  plane.poly(corners.map((p) => [p.x, p.y]), { close: true, fill: 'rgba(226,190,130,0.45)', color: '#8a6a3a', width: 2 });
  plane.point(x, y, { r: 3, color: COLORS.soft });
  [[z.P1, z.F1, COLORS.main, 'F₁', state.f1], [z.P2, z.F2, COLORS.warm, 'F₂', state.f2]].forEach(([P, F, col, n, f]) => {
    if (state.line && f > 0) { const L = 12, u = { x: F.x / f, y: F.y / f }; plane.segment(P.x - u.x * L, P.y - u.y * L, P.x + u.x * L, P.y + u.y * L, { color: col, width: 1, dash: [4, 5] }); }
    plane.point(P.x, P.y, { r: 5, color: col });
    plane.vector(P.x, P.y, P.x + F.x * SCALE, P.y + F.y * SCALE, { color: col, width: 4, head: 14 });
    plane.point(P.x + F.x * SCALE, P.y + F.y * SCALE, { r: 8, color: col, halo: `${col}33` });
    plane.text(`${n} ＝ ${fmt(f, 1)} N`, P.x + F.x * SCALE, P.y + F.y * SCALE, { dy: -18, align: 'center', bold: true, color: col, size: 13 });
  });
}
const redraw = redrawer(draw);

function update() {
  const z = analyze(), hidden = lesson.answer !== 'show';
  for (const [k, f] of [['f1', (v) => `${fmt(v, 1)} N`], ['f2', (v) => `${fmt(v, 1)} N`], ['a1', (v) => `${fmt(v, 0)}°`], ['a2', (v) => `${fmt(v, 0)}°`], ['h', (v) => fmt(v, 2)]]) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f(state[k]); $(`${k}R`).disabled = lesson.lock || state.go; }
  $('f2R').dataset.snap = String(state.f1); $('f1R').dataset.snap = String(state.f2);
  $('lineChk').checked = state.line;
  const items = [['大きさが等しい', z.eqMag], ['向きが反対', z.opp], ['同じ直線上にある', z.onLine]];
  $('conds').innerHTML = items.map(([t]) => `<li>${t}　<span></span></li>`).join('') + '<li style="list-style:none;margin-left:-1.2em">→ <span></span></li>';
  const sp = $('conds').querySelectorAll('span');
  items.forEach(([, ok], i) => hideable(sp[i], `<span class="${ok ? 'ok' : 'ng'}">${ok ? '○' : '×'}</span>`, hidden && !state.guess));
  hideable(sp[3], `<span class="${z.balanced ? 'ok' : 'ng'}">${z.balanced ? 'つり合っている' : z.kind === 'turn' ? 'つり合っていない（力の和は 0 だが回る）' : `つり合っていない（合力 ${fmt(Math.hypot(z.net.x, z.net.y), 2)} N の向きに動く）`}</span>`, hidden && !state.guess);
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === z.kind ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === z.kind ? 'ok' : 'ng') : ''}`;
  $('goBtn').disabled = state.go;
  redraw();
}
let last = 0;
function tick(now) {
  if (!state.go) return;
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  const z = analyze();
  state.vel.x += z.net.x * dt * 1.2 - state.vel.x * dt * 0.8; state.vel.y += z.net.y * dt * 1.2 - state.vel.y * dt * 0.8;
  state.vel.w += z.torque * dt * 0.25 - state.vel.w * dt * 1.2;
  state.pos.x += state.vel.x * dt; state.pos.y += state.vel.y * dt; state.pos.th += state.vel.w * dt;
  if (Math.abs(state.pos.x) > 4.5 || Math.abs(state.pos.y) > 2.8) { state.go = false; update(); return; }
  update();
  requestAnimationFrame(tick);
}
const reset = () => { state.go = false; state.pos = { x: 0, y: 0, th: 0 }; state.vel = { x: 0, y: 0, w: 0 }; };
for (const k of ['f1', 'a1', 'f2', 'a2', 'h']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.guess = null; update(); });
$('lineChk').addEventListener('change', (e) => { state.line = e.target.checked; update(); });
$('goBtn').addEventListener('click', () => { state.go = true; last = performance.now(); requestAnimationFrame(tick); update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('force-balance', (v, { entered }) => {
  if (entered) {
    const P = { balance: [2, 180, 2, 0, 0], unequal: [2, 180, 3, 0, 0], offline: [2, 180, 2, 0, 1], angle: [2, 180, 2, 30, 0] }[v.setup];
    if (P) [state.f1, state.a1, state.f2, state.a2, state.h] = P;
    reset(); state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

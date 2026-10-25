'use strict';

/*
 * 軌跡（数Ⅱ (2) 軌跡と領域）
 * A(−3, 0)、B(3, 0)（ドラッグできる）。PA : PB ＝ m : n の点は、内分点 (nA ＋ mB)/(m ＋ n) と外分点 (−nA ＋ mB)/(m − n) を直径とする円。
 * 円上の点 Q（中心 O・半径 R）と定点 A の中点 M は、中心 (O ＋ A)/2・半径 R/2 の円。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'apo', A: { x: -3, y: 0 }, B: { x: 3, y: 0 }, P: { x: 0, y: 3 }, m: 2, n: 1, th: 30, dots: [], show: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -9, xmax: 9, ymin: -7, ymax: 7 });
const R0 = 3; // 「中点」モードの円の半径（中心は B）
const d = (P, Q) => Math.hypot(P.x - Q.x, P.y - Q.y);
const Q = () => ({ x: state.B.x + R0 * Math.cos((state.th * Math.PI) / 180), y: state.B.y + R0 * Math.sin((state.th * Math.PI) / 180) });
draggable(plane, [
  { get: () => state.A, set: (x, y) => { if (lesson.lock) return; state.A = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 }; state.dots = []; update(); } },
  { get: () => state.B, set: (x, y) => { if (lesson.lock) return; state.B = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 }; state.dots = []; update(); } },
  { get: () => (state.mode === 'mid' ? Q() : state.P), set: (x, y) => { if (state.mode === 'mid') { state.th = (Math.atan2(y - state.B.y, x - state.B.x) * 180) / Math.PI; const q = Q(); state.dots.push({ x: (q.x + state.A.x) / 2, y: (q.y + state.A.y) / 2 }); } else { state.P = { x, y }; if (ok(state.P)) state.dots.push({ ...state.P }); } update(); } },
], () => {});
function ok(P) {
  if (state.mode === 'apo') return Math.abs(d(P, state.A) * state.n - d(P, state.B) * state.m) < 0.06 * (state.m + state.n);
  if (state.mode === 'bis') return Math.abs(d(P, state.A) - d(P, state.B)) < 0.08;
  return false;
}
function truth() {
  const { A, B, m, n } = state;
  if (state.mode === 'mid') return { type: 'circle', c: { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, r: R0 / 2 };
  if (state.mode === 'bis' || Math.abs(m - n) < 1e-9) return { type: 'line' };
  const I = { x: (n * A.x + m * B.x) / (m + n), y: (n * A.y + m * B.y) / (m + n) }, E = { x: (-n * A.x + m * B.x) / (m - n), y: (-n * A.y + m * B.y) / (m - n) };
  return { type: 'circle', c: { x: (I.x + E.x) / 2, y: (I.y + E.y) / 2 }, r: d(I, E) / 2, I, E };
}
function spray() {
  for (let k = 0; k < 40000 && state.dots.length < 1200; k++) { const P = { x: -9 + Math.random() * 18, y: -7 + Math.random() * 14 }; if (ok(P)) state.dots.push(P); }
  if (state.mode === 'mid') for (let t = 0; t < 360; t += 6) { const q = { x: state.B.x + R0 * Math.cos((t * Math.PI) / 180), y: state.B.y + R0 * Math.sin((t * Math.PI) / 180) }; state.dots.push({ x: (q.x + state.A.x) / 2, y: (q.y + state.A.y) / 2 }); }
}
function draw() {
  const { A, B } = state, T = truth(), show = state.show && lesson.answer === 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (state.mode === 'mid') plane.circle(B.x, B.y, R0, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
  for (const p of state.dots) plane.point(p.x, p.y, { r: 2.5, color: COLORS.warm });
  if (show) {
    if (T.type === 'circle') { plane.circle(T.c.x, T.c.y, T.r, { color: COLORS.red, width: 2.5 }); plane.point(T.c.x, T.c.y, { r: 4, color: COLORS.red, label: '中心' }); if (T.I) { plane.point(T.I.x, T.I.y, { r: 5, color: COLORS.third, label: '内分点' }); plane.point(T.E.x, T.E.y, { r: 5, color: COLORS.third, label: '外分点' }); } }
    else { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y; plane.line(mx, my, mx - dy, my + dx, { color: COLORS.red, width: 2.5 }); }
  }
  if (state.mode === 'mid') { const q = Q(), M = { x: (q.x + A.x) / 2, y: (q.y + A.y) / 2 }; plane.segment(A.x, A.y, q.x, q.y, { color: COLORS.main, width: 2 }); plane.point(q.x, q.y, { r: 7, color: COLORS.main, label: 'Q' }); plane.point(M.x, M.y, { r: 6, color: COLORS.warm, label: 'M' }); }
  else { const P = state.P, good = ok(P); plane.segment(P.x, P.y, A.x, A.y, { color: COLORS.main, width: 2 }); plane.segment(P.x, P.y, B.x, B.y, { color: COLORS.second, width: 2 }); plane.point(P.x, P.y, { r: 8, color: good ? COLORS.red : COLORS.warm, label: good ? 'P（条件をみたす！）' : 'P' }); }
  plane.point(A.x, A.y, { r: 6, color: COLORS.ink, label: 'A' }); plane.point(B.x, B.y, { r: 6, color: COLORS.ink, label: state.mode === 'mid' ? 'O' : 'B' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', T = truth(), { A, B, P, m, n } = state;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('mRow').hidden = $('nRow').hidden = state.mode !== 'apo';
  for (const k of ['m', 'n']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 1); $(`${k}R`).disabled = lesson.lock; }
  $('revealBtn').textContent = state.show ? '軌跡をかくす' : '軌跡の式を見せる';
  $('revealBtn').disabled = hidden;
  $('note').textContent = state.mode === 'mid' ? '円周上の点 Q をドラッグすると、AQ の中点 M の跡が残ります。' : '点 P をドラッグして、条件をみたす所をさがそう（みたすと跡が残る）。A・B も動かせます。';
  let html;
  if (state.mode === 'mid') html = `M の軌跡：<b></b>`;
  else html = `PA ＝ ${fmt(d(P, A), 2)}、PB ＝ ${fmt(d(P, B), 2)}<br>PA : PB ＝ ${fmt(d(P, A) / Math.max(1e-9, d(P, B)), 3)} : 1（目標 ${fmt(state.mode === 'bis' ? 1 : m / n, 3)} : 1）<br>軌跡：<b></b>`;
  $('calc').innerHTML = html;
  const txt = T.type === 'line' ? `線分 AB の垂直二等分線` : `中心 (${fmt(T.c.x, 3)}, ${fmt(T.c.y, 3)})、半径 ${fmt(T.r, 3)} の円<br>(x ${T.c.x >= 0 ? '−' : '＋'} ${fmt(Math.abs(T.c.x), 3)})² ＋ (y ${T.c.y >= 0 ? '−' : '＋'} ${fmt(Math.abs(T.c.y), 3)})² ＝ ${fmt(T.r * T.r, 3)}`;
  hideable($('calc').querySelector('b'), txt, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.dots = []; state.show = false; update(); }));
for (const k of ['m', 'n']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.dots = []; update(); });
$('sprayBtn').addEventListener('click', () => { spray(); update(); });
$('clearBtn').addEventListener('click', () => { state.dots = []; update(); });
$('revealBtn').addEventListener('click', () => { state.show = !state.show; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('locus', (v, { entered }) => {
  if (entered) { if (['apo', 'bis', 'mid'].includes(v.mode)) state.mode = v.mode; for (const k of ['m', 'n']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.dots = []; state.show = !!v.showLocus; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

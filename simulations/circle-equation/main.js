'use strict';

/*
 * 円の方程式（数Ⅱ (2) 図形と方程式）
 * 標準形 (x − a)² ＋ (y − b)² ＝ r² ⇔ 一般形 x² ＋ y² − 2ax − 2by ＋ (a² ＋ b² − r²) ＝ 0。
 * 一般形から：中心 (−l/2, −m/2)、r² ＝ (l² ＋ m²)/4 − n。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'std', a: 2, b: -1, r: 3, l: -4, m: 2, n: -4, t: 40 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -7, ymax: 7 });
function circ() { if (state.mode === 'std') return { a: state.a, b: state.b, r2: state.r * state.r }; return { a: -state.l / 2, b: -state.m / 2, r2: (state.l ** 2 + state.m ** 2) / 4 - state.n }; }
draggable(plane, [
  { get: () => ({ x: circ().a, y: circ().b }), set: (x, y) => { if (lesson.lock) return; const a = Math.round(x * 2) / 2, b = Math.round(y * 2) / 2; if (state.mode === 'std') { state.a = a; state.b = b; } else { const r2 = circ().r2; state.l = Math.round(-2 * a); state.m = Math.round(-2 * b); state.n = Math.round((state.l ** 2 + state.m ** 2) / 4 - r2); } update(); } },
  { get: () => { const c = circ(), r = Math.sqrt(Math.max(0, c.r2)); return { x: c.a + r * Math.cos((state.t * Math.PI) / 180), y: c.b + r * Math.sin((state.t * Math.PI) / 180) }; }, set: (x, y) => { const c = circ(); state.t = (Math.atan2(y - c.b, x - c.a) * 180) / Math.PI; update(); } },
], () => {});
const sg = (v, name) => (Math.abs(v) < 1e-12 ? '' : `${v < 0 ? ' − ' : ' ＋ '}${Math.abs(v) === 1 && name ? '' : fmt(Math.abs(v), 3)}${name}`);
const shift = (v, name) => (Math.abs(v) < 1e-12 ? `${name}²` : `(${name} ${v > 0 ? '−' : '＋'} ${fmt(Math.abs(v), 3)})²`);
function draw() {
  const c = circ(), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (c.r2 > 1e-12) {
    const r = Math.sqrt(c.r2), P = { x: c.a + r * Math.cos((state.t * Math.PI) / 180), y: c.b + r * Math.sin((state.t * Math.PI) / 180) };
    if (!hidden || state.mode === 'std') plane.circle(c.a, c.b, r, { color: COLORS.main, width: 3, fill: 'rgba(31,122,209,0.06)' });
    plane.segment(c.a, c.b, P.x, P.y, { color: COLORS.red, width: 2 });
    plane.segment(c.a, c.b, P.x, c.b, { color: COLORS.soft, width: 1.2, dash: [4, 4] }); plane.segment(P.x, c.b, P.x, P.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
    plane.point(P.x, P.y, { r: 6, color: COLORS.red, label: `P(${fmt(P.x, 2)}, ${fmt(P.y, 2)})` });
  } else if (Math.abs(c.r2) <= 1e-12 && !hidden) plane.point(c.a, c.b, { r: 6, color: COLORS.main, label: '1 点だけ' });
  if (!hidden || state.mode === 'std') plane.point(c.a, c.b, { r: 7, color: COLORS.warm, label: `中心 (${fmt(c.a, 2)}, ${fmt(c.b, 2)})`, dy: 22 });
}
const redraw = redrawer(draw);
function update() {
  const c = circ(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('stdCtl').hidden = state.mode !== 'std'; $('genCtl').hidden = state.mode !== 'gen';
  for (const k of ['a', 'b', 'r', 'l', 'm', 'n']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 1); $(`${k}R`).disabled = lesson.lock; }
  const L = -2 * c.a, M = -2 * c.b, N = c.a * c.a + c.b * c.b - c.r2;
  if (state.mode === 'std') {
    $('calc').innerHTML = `${shift(c.a, 'x')} ＋ ${shift(c.b, 'y')} ＝ ${fmt(c.r2, 3)}<br>展開すると：<b></b>`;
    hideable($('calc').querySelector('b'), `x² ＋ y²${sg(L, 'x')}${sg(M, 'y')}${sg(N, '')} ＝ 0`, hidden);
  } else {
    $('calc').innerHTML = `x² ＋ y²${sg(state.l, 'x')}${sg(state.m, 'y')}${sg(state.n, '')} ＝ 0<br>平方完成：${shift(c.a, 'x')} ＋ ${shift(c.b, 'y')} ＝ ${fmt(state.l ** 2 / 4, 3)} ＋ ${fmt(state.m ** 2 / 4, 3)} − (${fmt(state.n, 0)}) ＝ ${fmt(c.r2, 3)}<br>図形：<b></b>`;
    hideable($('calc').querySelector('b'), c.r2 > 1e-12 ? `中心 (${fmt(c.a, 2)}, ${fmt(c.b, 2)})、半径 √${fmt(c.r2, 3)} ＝ ${fmt(Math.sqrt(c.r2), 3)} の円` : Math.abs(c.r2) <= 1e-12 ? `点 (${fmt(c.a, 2)}, ${fmt(c.b, 2)}) だけ` : '右辺が負なので、図形はない', hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['a', 'b', 'r', 'l', 'm', 'n']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('circle-equation', (v, { entered }) => {
  if (entered) { if (v.mode === 'std' || v.mode === 'gen') state.mode = v.mode; for (const k of ['a', 'b', 'r', 'l', 'm', 'n']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

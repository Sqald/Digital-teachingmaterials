'use strict';

/*
 * 直線の方程式と2直線の関係（数Ⅱ (2) 図形と方程式）
 * 2 点 A・B を通る直線 ax ＋ by ＋ c ＝ 0（a ＝ y₂ − y₁、b ＝ x₁ − x₂、c ＝ x₂y₁ − x₁y₂）。
 * 点 C を通り AB に平行：a x ＋ b y ＝ a x_C ＋ b y_C、垂直：b x − a y ＝ b x_C − a y_C。距離は |ax₀ ＋ by₀ ＋ c| ÷ √(a² ＋ b²)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const state = { mode: 'two', A: { x: -3, y: -1 }, B: { x: 3, y: 2 }, C: { x: -1, y: 4 } };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -6, ymax: 6 });
draggable(plane, ['A', 'B', 'C'].map((k) => ({ get: () => state[k], set: (x, y) => { if (lesson.lock && k !== 'C') return; state[k] = { x: Math.round(x), y: Math.round(y) }; update(); }, enabled: () => k !== 'C' || state.mode !== 'two' })), () => {});
function coef(P, Q) { const a = Q.y - P.y, b = P.x - Q.x, c = Q.x * P.y - P.x * Q.y, g = [a, b, c].reduce((s, v) => (v ? gcdi(s, Math.abs(v)) : s), 0) || 1, sg = a < 0 || (a === 0 && b < 0) ? -1 : 1; return { a: (sg * a) / g, b: (sg * b) / g, c: (sg * c) / g }; }
function gcdi(x, y) { return y ? gcdi(y, x % y) : x; }
function eqStr({ a, b, c }) { let s = ''; const t = (v, name) => { if (!v) return; const av = Math.abs(v); s += `${v < 0 ? (s ? ' − ' : '−') : s ? ' ＋ ' : ''}${av === 1 && name ? '' : fmt(av, 3)}${name}`; }; t(a, 'x'); t(b, 'y'); t(c, ''); return `${s || '0'} ＝ 0`; }
function slopeStr({ a, b, c }) { if (Math.abs(b) < 1e-12) return `x ＝ ${fmt(-c / a, 3)}（y 軸に平行）`; const m = -a / b, n = -c / b; return `y ＝ ${fmt(m, 3)}x ${n >= 0 ? '＋' : '−'} ${fmt(Math.abs(n), 3)}`; }
function drawLine({ a, b, c }, col, w = 2.5) { if (Math.abs(b) > 1e-12) plane.func((x) => (-a * x - c) / b, { color: col, width: w }); else plane.segment(-c / a, -6, -c / a, 6, { color: col, width: w }); }
function draw() {
  const { A, B, C } = state, L = coef(A, B), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  if (A.x !== B.x || A.y !== B.y) drawLine(L, COLORS.main, 3);
  if (state.mode === 'pp' && !hidden) {
    drawLine({ a: L.a, b: L.b, c: -(L.a * C.x + L.b * C.y) }, COLORS.second);
    drawLine({ a: L.b, b: -L.a, c: -(L.b * C.x - L.a * C.y) }, COLORS.red);
  }
  if (state.mode === 'dist') {
    const F = G.foot(C, A, B);
    if (!hidden) { plane.segment(C.x, C.y, F.x, F.y, { color: COLORS.red, width: 3 }); G.angleMark(plane, C, F, A, { r: 10, color: COLORS.red }); plane.point(F.x, F.y, { r: 4, color: COLORS.red, label: 'H' }); }
  }
  for (const [n, P, col] of [['A', A, COLORS.main], ['B', B, COLORS.main], ['C', C, COLORS.warm]]) { if (n === 'C' && state.mode === 'two') continue; plane.point(P.x, P.y, { r: 7, color: col, label: `${n}(${P.x}, ${P.y})` }); }
}
const redraw = redrawer(draw);
function update() {
  const { A, B, C } = state, L = coef(A, B), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  if (A.x === B.x && A.y === B.y) { $('calc').textContent = 'A と B が同じ点です'; redraw(); return; }
  let html = `直線 AB：<b></b><br>（一般形 ${eqStr(L)}）`;
  const m = Math.abs(L.b) > 1e-12 ? -L.a / L.b : null;
  if (state.mode === 'pp') {
    const P1 = { a: L.a, b: L.b, c: -(L.a * C.x + L.b * C.y) }, P2 = { a: L.b, b: -L.a, c: -(L.b * C.x - L.a * C.y) };
    html += `<br>傾き m ＝ ${m === null ? 'なし' : fmt(m, 3)}<br><span style="color:#23885b">C を通り平行：<i></i></span><br><span style="color:#d0402b">C を通り垂直：<u></u></span><br><small>垂直な直線の傾き ＝ −1/m ＝ ${m === null ? '0' : Math.abs(m) < 1e-12 ? 'なし' : fmt(-1 / m, 3)}</small>`;
    $('calc').innerHTML = html;
    hideable($('calc').querySelector('i'), slopeStr(P1), hidden); hideable($('calc').querySelector('u'), slopeStr(P2), hidden);
  } else if (state.mode === 'dist') {
    const num = Math.abs(L.a * C.x + L.b * C.y + L.c), den = Math.hypot(L.a, L.b);
    html += `<br>C(${C.x}, ${C.y}) との距離 ＝ |${fmt(L.a, 2)}·${C.x} ＋ ${fmt(L.b, 2)}·${C.y} ＋ ${fmt(L.c, 2)}| ÷ √(${fmt(L.a * L.a, 2)} ＋ ${fmt(L.b * L.b, 2)})<br>＝ ${fmt(num, 3)} ÷ ${fmt(den, 3)} ＝ <i></i>`;
    $('calc').innerHTML = html;
    hideable($('calc').querySelector('i'), fmt(num / den, 4), hidden);
  } else $('calc').innerHTML = html + `<br>傾き ＝ (${B.y} − ${A.y}) ÷ (${B.x} − ${A.x}) ＝ ${A.x === B.x ? 'なし' : fmt((B.y - A.y) / (B.x - A.x), 3)}`;
  hideable($('calc').querySelector('b'), slopeStr(L), hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('line-equations', (v, { entered }) => {
  if (entered && ['two', 'pp', 'dist'].includes(v.mode)) state.mode = v.mode;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

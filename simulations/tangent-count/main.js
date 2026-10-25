'use strict';

/*
 * 3次関数の接線の本数（数Ⅱ (6) 微分の応用）
 * f(x) ＝ ax³ − bx。P(p, q) を通る接線の接点 t は g(t) ＝ f(t) ＋ f′(t)(p − t) − q ＝ −2at³ ＋ 3apt² − bp − q ＝ 0 の実数解。
 * g′(t) ＝ −6at(t − p) なので、極値 g(0) ＝ −bp − q と g(p) ＝ ap³ − bp − q の符号で本数が決まる：
 *   g(0)・g(p) ＜ 0 → 3 本、どちらかが 0（p ≠ 0）→ 2 本、それ以外 → 1 本（p ＝ 0 のときは 1 本）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 1, b: 3, P: { x: 2, y: -1 }, map: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -4, xmax: 4, ymin: -6, ymax: 6 });
const f = (x) => state.a * x ** 3 - state.b * x, fp = (x) => 3 * state.a * x * x - state.b;
draggable(plane, [{ get: () => state.P, set: (x, y) => { state.P = { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 }; update(); } }], () => {});
function count(p, q) {
  const g0 = -state.b * p - q, gp = state.a * p ** 3 - state.b * p - q, e = 1e-9;
  if (Math.abs(p) < e) return 1;
  if (g0 * gp < -e) return 3;
  if (Math.abs(g0) < e || Math.abs(gp) < e) return 2;
  return 1;
}
function roots(p, q) {
  // g(t) ＝ −2at³ ＋ 3apt² − bp − q の実数解（区間を細かく区切って二分法）
  const g = (t) => -2 * state.a * t ** 3 + 3 * state.a * p * t * t - state.b * p - q, out = [];
  let prev = g(-10);
  for (let i = 1; i <= 4000; i++) { const t = -10 + i * 0.005, v = g(t); if (prev === 0 || prev * v < 0) { let lo = t - 0.005, hi = t; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; } out.push((lo + hi) / 2); } prev = v; }
  // 重解（極値が 0）も入れる
  for (const t of [0, p]) if (Math.abs(g(t)) < 1e-6 && !out.some((r) => Math.abs(r - t) < 1e-3)) out.push(t);
  return out.sort((x, y) => x - y);
}
const off = document.createElement('canvas');
function draw() {
  const hidden = lesson.answer !== 'show', P = state.P;
  plane.begin();
  if (state.map && !hidden) {
    const W = 160, H = 120, r = plane.r; off.width = W; off.height = H;
    const c = off.getContext('2d'), img = c.createImageData(W, H);
    const col = { 1: [235, 242, 250], 2: [190, 160, 230], 3: [250, 205, 170] };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = r.xmin + ((i + 0.5) / W) * (r.xmax - r.xmin), y = r.ymax - ((j + 0.5) / H) * (r.ymax - r.ymin); const n = count(x, y), k = (j * W + i) * 4; img.data.set([...col[n], 255], k); }
    c.putImageData(img, 0, 0);
    plane.ctx.drawImage(off, plane.X(r.xmin), plane.Y(r.ymax), plane.X(r.xmax) - plane.X(r.xmin), plane.Y(r.ymin) - plane.Y(r.ymax));
    plane.func((x) => -state.b * x, { color: COLORS.third, width: 1.5, dash: [5, 4] });
  }
  plane.grid(); plane.axes();
  plane.func(f, { color: COLORS.main, width: 3 });
  if (!hidden) for (const t of roots(P.x, P.y)) { plane.func((x) => fp(t) * (x - t) + f(t), { color: COLORS.red, width: 1.8 }); plane.point(t, f(t), { r: 5, color: COLORS.red }); }
  plane.point(P.x, P.y, { r: 7, color: COLORS.warm, label: 'P' });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = state.P, n = count(P.x, P.y), rs = roots(P.x, P.y), { a, b } = state;
  $('aR').value = a; $('bR').value = b; $('aV').textContent = fmt(a, 1); $('bV').textContent = fmt(b, 1);
  $('aR').disabled = $('bR').disabled = lesson.lock;
  $('mapChk').checked = state.map;
  const g0 = -b * P.x - P.y, gp = a * P.x ** 3 - b * P.x - P.y;
  $('calc').innerHTML = `f(x) ＝ ${a === 1 ? '' : fmt(a, 1)}x³ − ${b === 1 ? '' : fmt(b, 1)}x、P(${fmt(P.x, 2)}, ${fmt(P.y, 2)})<br>g(t) ＝ −${fmt(2 * a, 1)}t³ ＋ ${fmt(3 * a * P.x, 2)}t² ＋ (${fmt(-b * P.x - P.y, 2)})<br>極値：g(0) ＝ ${fmt(g0, 2)}、g(p) ＝ ${fmt(gp, 2)}<br>接線の本数：<b></b><br>接点の x 座標：<span></span>`;
  hideable($('calc').querySelector('b'), `${n} 本`, hidden);
  hideable($('calc').querySelector('span'), rs.map((t) => fmt(t, 3)).join('、'), hidden);
  redraw();
}
for (const k of ['a', 'b']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('mapChk').addEventListener('change', (e) => { state.map = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('tangent-count', (v, { entered }) => {
  if (entered) { state.map = !!v.map; if (v.p !== undefined && v.p !== null && v.p !== '') state.P = { x: Number(v.p), y: Number(v.q) || 0 }; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

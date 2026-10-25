'use strict';

/*
 * 不定方程式 ax ＋ by ＝ c（数A (4) 数学と人間の活動）
 * 拡張ユークリッドの互除法で ax ＋ by ＝ g（g ＝ gcd(a, b)）の解を求め、c/g 倍して特殊解 (x₀, y₀)。
 * 一般解 x ＝ x₀ ＋ (b/g)t、y ＝ y₀ − (a/g)t。特殊解は x₀ が 0 以上でいちばん小さいものに直して見せる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 7, b: 5, c: 3, t: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
function ext(a, b) { if (b === 0) return [a, 1, 0]; const [g, x, y] = ext(b, a % b); return [g, y, x - Math.floor(a / b) * y]; }
function solve() {
  const { a, b, c } = state, [g, x1, y1] = ext(a, b);
  if (c % g !== 0) return { g, ok: false };
  let x0 = x1 * (c / g), y0 = y1 * (c / g);
  const dx = b / g, dy = a / g, k = Math.floor(x0 / dx);
  x0 -= k * dx; y0 += k * dy;
  return { g, ok: true, x0, y0, dx, dy, x1, y1 };
}
function steps() {
  let a = state.a, b = state.b, s = '';
  const rows = [];
  while (b) { const q = Math.floor(a / b), r = a % b; rows.push(`${a} ＝ ${b} × ${q} ＋ ${r}`); a = b; b = r; }
  s = rows.join('\n') + `\n→ gcd(${state.a}, ${state.b}) ＝ ${a}`;
  return s;
}
function draw() {
  const S = solve(), hidden = lesson.answer !== 'show', { a, b, c } = state;
  plane.begin(); plane.grid(); plane.axes();
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) plane.point(x, y, { r: 1.6, color: '#c3cad2' });
  plane.func((x) => (c - a * x) / b, { color: COLORS.main, width: 2.5 });
  if (S.ok && !hidden) {
    for (let t = -40; t <= 40; t++) { const x = S.x0 + S.dx * t, y = S.y0 - S.dy * t; if (Math.abs(x) <= 10 && Math.abs(y) <= 10) plane.point(x, y, { r: 5, color: COLORS.red }); }
    const x = S.x0 + S.dx * state.t, y = S.y0 - S.dy * state.t;
    if (Math.abs(x) <= 10 && Math.abs(y) <= 10) { plane.point(x, y, { r: 8, color: COLORS.warm, label: `(${x}, ${y})` }); plane.segment(x, y, x + S.dx, y - S.dy, { color: COLORS.second, width: 2, dash: [4, 3] }); plane.text(`右へ ${S.dx}、下へ ${S.dy}`, x + S.dx / 2, y - S.dy / 2, { dx: 8, size: 12, color: COLORS.second }); }
  }
}
const redraw = redrawer(draw);
function update() {
  const S = solve(), hidden = lesson.answer !== 'show', { a, b, c } = state;
  for (const k of ['a', 'b', 'c', 't']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock && k !== 't'; }
  let eu = steps();
  if (S.ok) eu += `\n\n逆にたどると ${a} × (${S.x1}) ＋ ${b} × (${S.y1}) ＝ ${S.g}\n両辺を ${c / S.g} 倍して ${a} × (${S.x1 * (c / S.g)}) ＋ ${b} × (${S.y1 * (c / S.g)}) ＝ ${c}`;
  $('eu').textContent = hidden ? steps() : eu;
  if (!S.ok) $('calc').innerHTML = `${a}x ＋ ${b}y ＝ ${c}<br>gcd(${a}, ${b}) ＝ ${S.g}<br>${c} は ${S.g} の倍数でないので、整数解はない`;
  else {
    const x = S.x0 + S.dx * state.t, y = S.y0 - S.dy * state.t;
    $('calc').innerHTML = `${a}x ＋ ${b}y ＝ ${c}<br>gcd(${a}, ${b}) ＝ ${S.g}<br>1 つの解：<b></b><br>すべての解：<span></span><br>t ＝ ${state.t} のとき：<i></i>`;
    hideable($('calc').querySelector('b'), `(x, y) ＝ (${S.x0}, ${S.y0})`, hidden);
    hideable($('calc').querySelector('span'), `x ＝ ${S.x0} ＋ ${S.dx}t、y ＝ ${S.y0} − ${S.dy}t`, hidden);
    hideable($('calc').querySelector('i'), `(${x}, ${y})（${a}×${x} ＋ ${b}×${y} ＝ ${a * x + b * y}）`, hidden);
  }
  redraw();
}
for (const k of ['a', 'b', 'c', 't']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('diophantine', (v, { entered }) => {
  if (entered) for (const k of ['a', 'b', 'c']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

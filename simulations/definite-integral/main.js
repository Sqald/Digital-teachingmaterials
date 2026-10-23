'use strict';

/*
 * 定積分と面積・区分求積（数学Ⅱ (5)・数学Ⅲ (3)）
 * a から b までを n 等分し、幅 Δx ＝ (b − a)/n の長方形の面積 f(xₖ)Δx を足す。
 * n を大きくすると、長方形の面積の和は定積分 ∫ₐᵇ f(x)dx ＝ F(b) − F(a) に近づく。
 * x 軸より下の部分は f(x) ＜ 0 なので、マイナスとして足される。
 */

const { Plane, draggable, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const FNS = {
  sq: { name: 'x²', f: (x) => x * x, F: (x) => x ** 3 / 3, Fname: 'x³/3', y: [-1, 9.5] },
  para: { name: '4 − x²', f: (x) => 4 - x * x, F: (x) => 4 * x - x ** 3 / 3, Fname: '4x − x³/3', y: [-5.5, 5] },
  lin: { name: 'x ＋ 1', f: (x) => x + 1, F: (x) => x * x / 2 + x, Fname: 'x²/2 ＋ x', y: [-3, 5] },
  cubic: { name: 'x³ − 4x', f: (x) => x ** 3 - 4 * x, F: (x) => x ** 4 / 4 - 2 * x * x, Fname: 'x⁴/4 − 2x²', y: [-5, 5] },
};
const state = { fn: 'sq', a: 0, b: 1, n: 4, m: 'right', curve: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: -3.5, xmax: 3.5, ymin: -1, ymax: 9.5, xStep: 0.5, yStep: 1 });

const fn = () => FNS[state.fn];
function riemann(n, m = state.m) {
  const { a, b } = state;
  const dx = (b - a) / n;
  let s = 0;
  for (let k = 0; k < n; k++) {
    const x = a + dx * (k + (m === 'left' ? 0 : m === 'right' ? 1 : 0.5));
    s += fn().f(x) * dx;
  }
  return s;
}
const lims = (b, a) => `<span class="lims"><span>${b}</span><span>${a}</span></span>`;
const exact = () => fn().F(state.b) - fn().F(state.a);
const frac = (v) => { const t = fracText(Math.round(v * 1e9) / 1e9, 12); return t; };

function draw() {
  const F = fn();
  // a・b のまわりを大きく表示する
  const lo = Math.min(state.a, state.b, 0) - 0.6, hi = Math.max(state.a, state.b, 0) + 0.6;
  const w = Math.max(hi - lo, 2.4), c = (lo + hi) / 2;
  const xmin = c - w / 2, xmax = c + w / 2;
  let ylo = 0, yhi = 0;
  for (let i = 0; i <= 100; i++) { const y = F.f(xmin + ((xmax - xmin) * i) / 100); ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  ylo = Math.max(ylo, F.y[0]); yhi = Math.min(yhi, F.y[1]);
  const yp = Math.max(0.3, (yhi - ylo) * 0.12);
  plane.setView({ xmin, xmax, ymin: ylo - yp, ymax: yhi + yp, xStep: w > 4 ? 1 : 0.5, yStep: yhi - ylo > 6 ? 1 : yhi - ylo > 2.5 ? 0.5 : 0.25 });
  plane.begin();
  const { a, b, n } = state;
  if (state.curve && a !== b) {
    const pts = [[a, 0]];
    for (let i = 0; i <= 200; i++) { const x = a + ((b - a) * i) / 200; pts.push([x, F.f(x)]); }
    pts.push([b, 0]);
    plane.poly(pts, { close: true, fill: 'rgba(35,136,91,0.18)' });
  }
  plane.grid();
  // 長方形
  if (a !== b) {
    const dx = (b - a) / n;
    for (let k = 0; k < n; k++) {
      const x0 = a + dx * k, x1 = x0 + dx;
      const xs = state.m === 'left' ? x0 : state.m === 'right' ? x1 : (x0 + x1) / 2;
      const h = F.f(xs);
      const neg = h * Math.sign(b - a) < 0;
      plane.rect(x0, 0, x1, h, { fill: neg ? 'rgba(208,64,43,0.3)' : 'rgba(31,122,209,0.3)', stroke: n <= 60 ? (neg ? COLORS.red : COLORS.main) : null, width: 1 });
      if (n <= 20) plane.point(xs, h, { r: 3.5, color: COLORS.ink });
    }
  }
  plane.axes();
  plane.func(F.f, { color: COLORS.ink, width: 3 });
  for (const [k, x] of [['a', a], ['b', b]]) {
    plane.segment(x, plane.r.ymin, x, plane.r.ymax, { color: COLORS.warm, width: 1.2, dash: [4, 4] });
    plane.point(x, 0, { r: 7, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)', label: k, labelColor: COLORS.warm, dy: 22 });
  }
}
const redraw = redrawer(draw);

function update() {
  const F = fn();
  $('fnSel').value = state.fn;
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('aRange').value = state.a; $('aVal').textContent = fmt(state.a, 1);
  $('bRange').value = state.b; $('bVal').textContent = fmt(state.b, 1);
  for (const id of ['fnSel', 'aRange', 'bRange']) $(id).disabled = !!lesson.lock;
  document.querySelectorAll('#methodSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.m === state.m));
  $('curveChk').checked = state.curve;
  const hidden = lesson.answer !== 'show';
  const dx = (state.b - state.a) / state.n;
  const s = riemann(state.n);
  $('readout').innerHTML = `幅 Δx ＝ (${fmt(state.b)} − ${fmt(state.a)}) ÷ ${state.n} ＝ ${fmt(dx, 4)}<br>長方形の面積の和 ＝ <b style="color:#1f7ad1">${fmt(s, 4)}</b><br>定積分との差 ＝ <b></b>`;
  hideable($('readout').querySelectorAll('b')[1], fmt(s - exact(), 4), hidden);
  $('integral').innerHTML = `∫${lims(fmt(state.b), fmt(state.a))}(${F.name}) dx ＝ [${F.Fname}]${lims(fmt(state.b), fmt(state.a))} ＝ <span></span>`;
  const e = exact();
  const ft = frac(e);
  hideable($('integral').lastElementChild, ft.includes('/') ? `${ft}（≒ ${fmt(e, 4)}）` : ft, hidden);
  const ns = [4, 10, 100, 1000];
  $('nTable').innerHTML = `<tr><th>n</th>${ns.map((n) => `<th>${n}</th>`).join('')}</tr><tr><th>和</th>${ns.map((n) => `<td>${fmt(riemann(n), 4)}</td>`).join('')}</tr>`;
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(FNS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = `y ＝ ${d.name}`;
  $('fnSel').append(o);
}
let timer = null;
const stop = () => { clearTimeout(timer); timer = null; $('growBtn').textContent = '▶ n をだんだん大きく'; };
$('fnSel').addEventListener('change', (e) => { state.fn = e.target.value; update(); });
$('nRange').addEventListener('input', (e) => { stop(); state.n = Number(e.target.value); update(); });
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); update(); });
$('bRange').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
$('curveChk').addEventListener('change', (e) => { state.curve = e.target.checked; update(); });
document.querySelectorAll('#methodSeg button').forEach((bt) => bt.addEventListener('click', () => { state.m = bt.dataset.m; update(); }));
$('growBtn').addEventListener('click', () => {
  if (timer) { stop(); return; }
  $('growBtn').textContent = '■ 止める';
  state.n = 1;
  const tick = () => {
    update();
    if (state.n >= 100) { stop(); return; }
    state.n = state.n < 10 ? state.n + 1 : Math.min(100, state.n + 5);
    timer = setTimeout(tick, state.n <= 10 ? 450 : 200);
  };
  tick();
});
const clampX = (x) => Math.max(-3, Math.min(3, Math.round(x * 2) / 2));
draggable(plane, [
  { get: () => ({ x: state.a, y: 0 }), set: (x) => { state.a = clampX(x); }, enabled: () => !lesson.lock },
  { get: () => ({ x: state.b, y: 0 }), set: (x) => { state.b = clampX(x); }, enabled: () => !lesson.lock },
], () => update());
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('definite-integral', (v, { entered }) => {
  if (entered) {
    stop();
    if (v.fn && FNS[v.fn]) state.fn = v.fn;
    for (const k of ['a', 'b', 'n']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && Number.isFinite(x)) state[k] = k === 'n' ? Math.max(1, Math.min(100, Math.round(x))) : clampX(x);
    }
    if (v.m) state.m = v.m;
    state.curve = v.curve !== false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

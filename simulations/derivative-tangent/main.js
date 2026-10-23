'use strict';

/*
 * 微分係数と接線・導関数（数学Ⅱ (5) 微分・積分の考え）
 * 平均変化率 {f(a ＋ h) − f(a)} ÷ h は、2点 A・B を通る直線（割線）の傾き。
 * h を 0 に近づけた極限が微分係数 f′(a)、つまり点 A での接線の傾き。
 * a を動かして f′(a) を点で記録していくと、導関数 y ＝ f′(x) のグラフになる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const FNS = {
  sq: { name: 'f(x) ＝ x²', f: (x) => x * x, d: (x) => 2 * x, dName: "f′(x) ＝ 2x", x: [-3, 3], y: [-2, 9], dy: [-6, 6] },
  quad: { name: 'f(x) ＝ −x² ＋ 2x ＋ 3', f: (x) => -x * x + 2 * x + 3, d: (x) => -2 * x + 2, dName: "f′(x) ＝ −2x ＋ 2", x: [-2, 4], y: [-6, 5], dy: [-6, 6] },
  cubic: { name: 'f(x) ＝ x³ − 3x', f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, dName: "f′(x) ＝ 3x² − 3", x: [-2.2, 2.2], y: [-5, 5], dy: [-4, 12] },
  cube: { name: 'f(x) ＝ x³', f: (x) => x ** 3, d: (x) => 3 * x * x, dName: "f′(x) ＝ 3x²", x: [-1.8, 1.8], y: [-6, 6], dy: [-2, 10] },
};
const state = { fn: 'sq', a: 1, h: 1, tan: false, deriv: false, rec: [] };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: -3.5, xmax: 3.5, ymin: -2, ymax: 9, xStep: 1, yStep: 1 });
const plane2 = new Plane($('plane2'), { equal: false, xmin: -3.5, xmax: 3.5, ymin: -6, ymax: 6, xStep: 1, yStep: 2, yLabel: "y＝f′(x)" });

const F = () => FNS[state.fn];
const slope = (h) => (F().f(state.a + h) - F().f(state.a)) / h;

function draw() {
  const fn = F();
  plane.setView({ xmin: fn.x[0] - 0.5, xmax: fn.x[1] + 0.5, ymin: fn.y[0], ymax: fn.y[1] });
  plane.begin();
  plane.grid();
  plane.axes();
  plane.func(fn.f, { color: COLORS.main, width: 3.5 });
  const a = state.a, h = state.h;
  const A = { x: a, y: fn.f(a) }, B = { x: a + h, y: fn.f(a + h) };
  if (Math.abs(h) > 1e-9) {
    plane.line(A.x, A.y, B.x, B.y, { color: COLORS.warm, width: 2.5 });
    // 横に h、縦に f(a＋h) − f(a)
    plane.segment(A.x, A.y, B.x, A.y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
    plane.segment(B.x, A.y, B.x, B.y, { color: COLORS.soft, width: 1.5, dash: [4, 4] });
    plane.text('h', (A.x + B.x) / 2, A.y, { dy: B.y > A.y ? 12 : -12, color: COLORS.soft, bold: true });
  }
  if (state.tan) plane.line(A.x, A.y, A.x + 1, A.y + fn.d(a), { color: COLORS.red, width: 2, dash: [8, 5] });
  plane.point(B.x, B.y, { r: 6.5, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)', label: 'B', labelColor: COLORS.warm });
  plane.point(A.x, A.y, { r: 7, color: COLORS.main, halo: 'rgba(31,122,209,0.15)', label: 'A', labelColor: COLORS.main });

  plane2.setView({ xmin: fn.x[0] - 0.5, xmax: fn.x[1] + 0.5, ymin: fn.dy[0], ymax: fn.dy[1] });
  plane2.begin();
  plane2.grid();
  plane2.axes();
  if (state.deriv) plane2.func(fn.d, { color: COLORS.red, width: 3 });
  for (const x of state.rec) plane2.point(x, fn.d(x), { r: 4, color: COLORS.third });
  plane2.segment(a, plane2.r.ymin, a, plane2.r.ymax, { color: COLORS.soft, width: 1, dash: [3, 4] });
  if (state.tan) plane2.point(a, fn.d(a), { r: 6, color: COLORS.red, ring: '#fff' });
}
const redraw = redrawer(draw);

function record() {
  const x = Math.round(state.a * 10) / 10;
  if (state.tan && !state.rec.includes(x)) state.rec.push(x);
}

function update() {
  const fn = F();
  $('fnSel').value = state.fn;
  $('fnSel').disabled = !!lesson.lock;
  state.a = Math.max(fn.x[0], Math.min(fn.x[1], state.a));
  $('aRange').min = fn.x[0]; $('aRange').max = fn.x[1];
  $('aRange').value = state.a; $('aVal').textContent = fmt(state.a, 1);
  $('hRange').value = state.h; $('hVal').textContent = fmt(state.h, 3);
  $('tanChk').checked = state.tan;
  $('derivChk').checked = state.deriv;
  $('formula').textContent = fn.name;
  const hidden = lesson.answer !== 'show';
  const a = state.a, h = state.h;
  const avg = Math.abs(h) > 1e-12 ? fmt(slope(h), 4) : '（h ＝ 0 では計算できない）';
  $('readout').innerHTML = `A(${fmt(a, 1)}, ${fmt(fn.f(a), 3)})　B(${fmt(a + h, 3)}, ${fmt(fn.f(a + h), 3)})<br>平均変化率（割線 AB の傾き）<br>{f(${fmt(a, 1)} ＋ h) − f(${fmt(a, 1)})} ÷ h ＝ ${avg}<br>微分係数 f′(${fmt(a, 1)}) ＝ <b></b><br>導関数 <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], fmt(fn.d(a), 3), hidden);
  hideable(bs[1], fn.dName, hidden);
  const hs = [1, 0.1, 0.01, 0.001];
  $('hTable').innerHTML = `<tr><th>h</th>${hs.map((x) => `<th>${x}</th>`).join('')}</tr><tr><th>傾き</th>${hs.map((x) => `<td>${fmt(slope(x), 4)}</td>`).join('')}</tr>`;
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(FNS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = d.name;
  $('fnSel').append(o);
}
$('fnSel').addEventListener('change', (e) => { state.fn = e.target.value; state.rec = []; update(); });
$('aRange').addEventListener('input', (e) => { state.a = Number(e.target.value); record(); update(); });
$('hRange').addEventListener('input', (e) => { stopAnim(); state.h = Number(e.target.value); update(); });
$('halfBtn').addEventListener('click', () => { stopAnim(); state.h = Math.round((state.h / 2) * 1e6) / 1e6; update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; record(); update(); });
$('derivChk').addEventListener('change', (e) => { state.deriv = e.target.checked; update(); });
$('clearBtn').addEventListener('click', () => { state.rec = []; update(); });

let anim = null;
let sweep = null;
function stopAnim() { if (anim) cancelAnimationFrame(anim); if (sweep) clearTimeout(sweep); anim = sweep = null; }
$('h0Btn').addEventListener('click', () => {
  stopAnim();
  if (Math.abs(state.h) < 0.01) state.h = 1.5;
  const tick = () => {
    state.h *= 0.97;
    if (Math.abs(state.h) < 0.001) { state.h = state.h > 0 ? 0.001 : -0.001; update(); anim = null; return; }
    update();
    anim = requestAnimationFrame(tick);
  };
  anim = requestAnimationFrame(tick);
});
$('sweepBtn').addEventListener('click', () => {
  stopAnim();
  state.tan = true;
  const [lo, hi] = F().x;
  state.a = lo;
  const tick = () => {
    state.a = Math.round((state.a + 0.1) * 10) / 10;
    record();
    update();
    sweep = state.a < hi - 1e-9 ? setTimeout(tick, 60) : null;
  };
  record();
  tick();
});
draggable(plane, [
  { get: () => ({ x: state.a + state.h, y: F().f(state.a + state.h) }), set: (x) => { state.h = Math.max(-2, Math.min(2, Math.round((x - state.a) * 100) / 100)); } },
  { get: () => ({ x: state.a, y: F().f(state.a) }), set: (x) => { state.a = Math.max(F().x[0], Math.min(F().x[1], Math.round(x * 10) / 10)); record(); }, enabled: () => !lesson.lock },
], () => update());
new ResizeObserver(redraw).observe($('plane'));
new ResizeObserver(redraw).observe($('plane2'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('derivative-tangent', (v, { entered }) => {
  if (entered) {
    stopAnim();
    if (v.fn && FNS[v.fn]) { if (v.fn !== state.fn) state.rec = []; state.fn = v.fn; }
    const a = Number(v.a), h = Number(v.h);
    if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = a;
    if (v.h !== null && v.h !== '' && Number.isFinite(h)) state.h = h;
    state.tan = !!v.tan;
    state.deriv = !!v.deriv;
    if (v.clear) state.rec = [];
  }
  lesson.lock = !!v.lock;
  $('aRange').disabled = !!v.lock;
  lesson.answer = v.answer;
  update();
});

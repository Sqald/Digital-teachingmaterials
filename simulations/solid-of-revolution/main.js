'use strict';

/*
 * 回転体の体積（数学Ⅲ (3) 積分法）
 * y ＝ f(x)（a ≦ x ≦ b）と x 軸の間の部分を x 軸のまわりに1回転させた立体の体積
 *   V ＝ π ∫ₐᵇ {f(x)}² dx
 * 断面は半径 f(x) の円。幅 Δx の円板（円柱）π{f(xₖ)}²Δx を n 個積み重ねて、n を大きくすると V に近づく。
 * 下の立体は、x 軸を横にして少し右からながめた図（円は縦長のだ円に見える）。円板は左から順にかいて重なりを表す。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// sq：{f(x)}²、G：その原始関数（V ＝ π{G(b) − G(a)}）
const FNS = {
  cone: { name: 'y ＝ x（円すい）', f: (x) => x, G: (x) => x ** 3 / 3, sqName: 'x²', dom: [0, 3], ab: [0, 2] },
  sphere: { name: 'y ＝ √(4 − x²)（球）', f: (x) => Math.sqrt(Math.max(0, 4 - x * x)), G: (x) => 4 * x - x ** 3 / 3, sqName: '4 − x²', dom: [-2, 2], ab: [-2, 2] },
  para: { name: 'y ＝ √x', f: (x) => Math.sqrt(Math.max(0, x)), G: (x) => x * x / 2, sqName: 'x', dom: [0, 4], ab: [0, 4] },
  cyl: { name: 'y ＝ 1（円柱）', f: () => 1, G: (x) => x, sqName: '1', dom: [0, 4], ab: [0, 3] },
  quad: { name: 'y ＝ x²/2', f: (x) => x * x / 2, G: (x) => x ** 5 / 20, sqName: 'x⁴/4', dom: [0, 2], ab: [0, 2] },
};
const state = { fn: 'cone', a: 0, b: 2, n: 6, smooth: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -2.5, xmax: 4.5, ymin: -2.5, ymax: 2.5, xStep: 1, yStep: 1 });
const solid = new Plane($('solid'), { xmin: -2.5, xmax: 4.5, ymin: -2.5, ymax: 2.5 });
const E = 0.32; // 円をななめから見たときの横のつぶれ方

const F = () => FNS[state.fn];
function disks(n) {
  const { a, b } = state;
  const dx = (b - a) / n;
  return Array.from({ length: n }, (_, k) => ({ x0: a + dx * k, x1: a + dx * (k + 1), r: F().f(a + dx * (k + 0.5)) }));
}
const lims = (b, a) => `<span class="lims"><span>${b}</span><span>${a}</span></span>`;
const sumV = (n) => disks(n).reduce((s, d) => s + Math.PI * d.r * d.r * (d.x1 - d.x0), 0);
const exactOverPi = () => F().G(state.b) - F().G(state.a);
// 有理数をさがして分数で（分母 200 まで）
function fracOf(v) {
  for (let d = 1; d <= 200; d++) {
    const n = Math.round(v * d);
    if (Math.abs(v * d - n) < 1e-7) return d === 1 ? `${n}` : `${n}/${d}`;
  }
  return null;
}

function view() {
  const [lo, hi] = F().dom;
  let R = 0.5;
  for (let i = 0; i <= 100; i++) R = Math.max(R, F().f(lo + ((hi - lo) * i) / 100));
  return { xmin: lo - 0.6 - R * E, xmax: hi + 0.6 + R * E, ymin: -R - 0.4, ymax: R + 0.4, R };
}

function drawTop() {
  const v = view();
  plane.setView({ xmin: v.xmin, xmax: v.xmax, ymin: v.ymin, ymax: v.ymax });
  plane.begin();
  plane.grid();
  plane.axes();
  const f = F().f, { a, b } = state;
  const pts = [[a, 0]];
  for (let i = 0; i <= 120; i++) { const x = a + ((b - a) * i) / 120; pts.push([x, f(x)]); }
  pts.push([b, 0]);
  plane.poly(pts, { close: true, fill: 'rgba(35,136,91,0.15)' });
  if (!state.smooth) for (const d of disks(state.n)) plane.rect(d.x0, 0, d.x1, d.r, { fill: 'rgba(31,122,209,0.25)', stroke: state.n <= 40 ? COLORS.main : null, width: 1 });
  // 下の半分は回転したあとの位置（点線）
  plane.func((x) => -f(x), { from: F().dom[0], to: F().dom[1], color: COLORS.soft, width: 1.5, dash: [5, 4] });
  plane.func(f, { from: F().dom[0], to: F().dom[1], color: COLORS.ink, width: 3 });
  for (const [k, x] of [['a', a], ['b', b]]) plane.point(x, 0, { r: 6.5, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)', label: k, labelColor: COLORS.warm, dy: 22 });
}

// 1つの円柱（x0〜x1、半径 r）を、x 軸を横にして右ななめからかく
function cylinder(x0, x1, r, opts) {
  const ctx = solid.ctx;
  const X0 = solid.X(x0), X1 = solid.X(x1), Yc = solid.Y(0);
  const ry = r * solid.sy, rx = ry * E;
  if (ry < 0.3) return;
  const g = ctx.createLinearGradient(0, Yc - ry, 0, Yc + ry);
  g.addColorStop(0, opts.light);
  g.addColorStop(0.35, opts.mid);
  g.addColorStop(1, opts.dark);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(X0, Yc, rx, ry, 0, -Math.PI / 2, Math.PI / 2, true); // 左の円の左半分（上から下へ）
  ctx.lineTo(X1, Yc + ry);
  ctx.ellipse(X1, Yc, rx, ry, 0, Math.PI / 2, -Math.PI / 2, true); // 右の円の右半分（下から上へ）
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  if (opts.edge) { ctx.strokeStyle = opts.edge; ctx.lineWidth = 1; ctx.stroke(); }
  // 手前（右）の円の面
  if (opts.cap) {
    ctx.beginPath();
    ctx.ellipse(X1, Yc, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = opts.cap;
    ctx.fill();
    if (opts.edge) ctx.stroke();
  }
  ctx.restore();
}

function drawSolid() {
  const v = view();
  solid.setView({ xmin: v.xmin, xmax: v.xmax, ymin: v.ymin, ymax: v.ymax });
  solid.begin();
  const { a, b } = state;
  solid.segment(v.xmin + 0.1, 0, a, 0, { color: COLORS.soft, width: 1.5 });
  if (a < b) {
    if (state.smooth) {
      const n = 160;
      const ds = disks(n);
      ds.forEach((d, i) => cylinder(d.x0, d.x1 + (b - a) / n * 0.6, d.r, { light: '#d6e8fa', mid: '#8dbbe8', dark: '#2f6ea8', cap: i === n - 1 ? '#bcd7f2' : null, edge: null }));
      // 輪郭
      const f = F().f;
      solid.func(f, { from: a, to: b, color: '#1f4e7a', width: 1.5 });
      solid.func((x) => -f(x), { from: a, to: b, color: '#1f4e7a', width: 1.5 });
      const rb = f(b);
      if (rb > 0.01) { solid.ctx.save(); solid.ctx.strokeStyle = '#1f4e7a'; solid.ctx.lineWidth = 1.5; solid.ctx.beginPath(); solid.ctx.ellipse(solid.X(b), solid.Y(0), rb * solid.sy * E, rb * solid.sy, 0, 0, Math.PI * 2); solid.ctx.stroke(); solid.ctx.restore(); }
    } else {
      for (const d of disks(state.n)) cylinder(d.x0, d.x1, d.r, { light: '#d6e8fa', mid: '#8dbbe8', dark: '#2f6ea8', cap: '#bcd7f2', edge: '#1f4e7a' });
    }
  }
  // 回転の軸（x 軸）
  solid.ctx.save();
  solid.ctx.strokeStyle = COLORS.ink;
  solid.ctx.lineWidth = 1.6;
  solid.arrow(solid.X(b) + 2, solid.Y(0), solid.X(v.xmax) - 4, solid.Y(0));
  solid.ctx.restore();
  solid.segment(a, 0, b, 0, { color: 'rgba(31,41,51,0.5)', width: 1.2, dash: [4, 4] });
  solid.text('x', v.xmax, 0, { dx: -10, dy: -12, bold: true });
}

function draw() { drawTop(); drawSolid(); }
const redraw = redrawer(draw);

function update() {
  const fd = F();
  $('fnSel').value = state.fn;
  for (const [id, k] of [['aRange', 'a'], ['bRange', 'b']]) {
    $(id).min = fd.dom[0]; $(id).max = fd.dom[1];
    $(id).value = state[k];
    $(id).disabled = !!lesson.lock;
    $(k + 'Val').textContent = fmt(state[k], 2);
  }
  $('fnSel').disabled = !!lesson.lock;
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('nRange').disabled = state.smooth;
  $('smoothChk').checked = state.smooth;
  const hidden = lesson.answer !== 'show';
  const dx = (state.b - state.a) / state.n;
  $('readout').innerHTML = state.smooth
    ? '円板をとても薄くして、すき間なく積み重ねた立体'
    : `円板 ${state.n} 枚（厚さ ${fmt(dx, 3)}）の体積の和<br>π{f(x₁)}²Δx ＋ … ＋ π{f(xₙ)}²Δx ≒ <b style="color:#1f7ad1">${fmt(sumV(state.n), 3)}</b>`;
  const g = exactOverPi();
  const fr = fracOf(g);
  $('integral').innerHTML = `V ＝ π∫${lims(fmt(state.b, 2), fmt(state.a, 2))}(${fd.sqName}) dx ＝ <span></span>`;
  hideable($('integral').lastElementChild, `${fr ? (fr === '1' ? '' : fr) + 'π' : fmt(g, 4) + 'π'}（≒ ${fmt(Math.PI * g, 3)}）`, hidden);
  $('note').textContent = {
    cone: '底面の半径 2、高さ 2 の円すい：(1/3) × π × 2² × 2 ＝ 8π/3 と同じになるかな？',
    sphere: '半径 2 の球：(4/3)π × 2³ ＝ 32π/3 と同じになるかな？',
    para: '放物線 y² ＝ x を回してできるおわんのような形（回転放物面）。',
    cyl: '半径 1 の円柱：π × 1² × (b − a) と同じになる。',
    quad: '断面の半径 x²/2 が x とともに大きくなる。',
  }[state.fn];
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(FNS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = d.name;
  $('fnSel').append(o);
}
let timer = null;
const stop = () => { clearTimeout(timer); timer = null; $('growBtn').textContent = '▶ n をだんだん大きく'; };
const setFn = (id) => { state.fn = id; [state.a, state.b] = FNS[id].ab; };
$('fnSel').addEventListener('change', (e) => { setFn(e.target.value); update(); });
$('nRange').addEventListener('input', (e) => { stop(); state.n = Number(e.target.value); update(); });
const setAB = (k, x) => {
  const [lo, hi] = F().dom;
  x = Math.max(lo, Math.min(hi, Math.round(x * 4) / 4));
  if (k === 'a') state.a = Math.min(x, state.b); else state.b = Math.max(x, state.a);
};
$('aRange').addEventListener('input', (e) => { setAB('a', Number(e.target.value)); update(); });
$('bRange').addEventListener('input', (e) => { setAB('b', Number(e.target.value)); update(); });
$('smoothChk').addEventListener('change', (e) => { stop(); state.smooth = e.target.checked; update(); });
$('growBtn').addEventListener('click', () => {
  if (timer) { stop(); return; }
  state.smooth = false;
  $('growBtn').textContent = '■ 止める';
  state.n = 1;
  const tick = () => {
    update();
    if (state.n >= 60) { stop(); return; }
    state.n = state.n < 10 ? state.n + 1 : Math.min(60, state.n + 5);
    timer = setTimeout(tick, state.n <= 10 ? 450 : 250);
  };
  tick();
});
draggable(plane, [
  { get: () => ({ x: state.a, y: 0 }), set: (x) => setAB('a', x), enabled: () => !lesson.lock },
  { get: () => ({ x: state.b, y: 0 }), set: (x) => setAB('b', x), enabled: () => !lesson.lock },
], () => update());
new ResizeObserver(redraw).observe($('plane'));
new ResizeObserver(redraw).observe($('solid'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('solid-of-revolution', (v, { entered }) => {
  if (entered) {
    stop();
    if (v.fn && FNS[v.fn]) setFn(v.fn);
    const n = Number(v.n);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(60, Math.round(n)));
    state.smooth = !!v.smooth;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 展開図で考える最短の道のり（中1 B(2) 空間図形・中3 三平方の定理の利用）
 * 立体の表面を通る最短の道のりは、展開図の上で一直線になる。
 * 直方体：A から G へ、辺の上の点 P を通る道のりを P を動かして調べ、最小になる位置とまっすぐな線を重ねる（3 通りの展開をくらべる）。
 * 円柱：ひもを n 回巻いたときの長さ。円錐：底面の円の1点から側面を1周してもどる長さ。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const f = (x) => fmt(x, 3);

const state = { shape: 'box', box: { a: 4, b: 3, c: 2 }, route: 'BC', t: 0.3, cyl: { r: 2, h: 6, n: 1 }, cone: { r: 2, l: 6 } };
const lesson = { answer: 'show', valLock: false };
const PARAMS = {
  box: [['a', '横 AB', 1, 10, 0.5], ['b', '奥行き AD', 1, 10, 0.5], ['c', '高さ AE', 1, 10, 0.5]],
  cyl: [['r', '底面の半径', 0.5, 5, 0.5], ['h', '高さ', 1, 15, 0.5], ['n', '巻く回数', 1, 4, 1]],
  cone: [['r', '底面の半径', 0.5, 6, 0.5], ['l', '母線の長さ', 1, 12, 0.5]],
};

// ---------- 直方体の3通りの展開 ----------
function boxRoutes() {
  const { a, b, c } = state.box;
  const A = [0, 0, c], G = [a, b, 0];
  return {
    BC: { name: '上の面 → 右の面（辺 BC を通る）', len: Math.hypot(a + c, b), P: (t) => [a, b * t, c], net: { A: [0, 0], G: [a + c, b], P: (t) => [a, b * t], rects: [[0, 0, a, b, '上 ABCD'], [a, 0, a + c, b, '右 BFGC']] }, tStar: a / (a + c) },
    CD: { name: '上の面 → 奥の面（辺 DC を通る）', len: Math.hypot(a, b + c), P: (t) => [a * t, b, c], net: { A: [0, 0], G: [a, b + c], P: (t) => [a * t, b], rects: [[0, 0, a, b, '上 ABCD'], [0, b, a, b + c, '奥 DCGH']] }, tStar: b / (b + c) },
    BF: { name: '前の面 → 右の面（辺 BF を通る）', len: Math.hypot(a + b, c), P: (t) => [a, 0, c * (1 - t)], net: { A: [0, c], G: [a + b, 0], P: (t) => [a, c * (1 - t)], rects: [[0, 0, a, c, '前 AEFB'], [a, 0, a + b, c, '右 BFGC']] }, tStar: a / (a + b) },
    A, G,
  };
}
const pathLen = (R, t) => { const n = R.net, P = n.P(t); return Math.hypot(P[0] - n.A[0], P[1] - n.A[1]) + Math.hypot(n.G[0] - P[0], n.G[1] - P[1]); };

// ---------- かく ----------
const view = new S3.View($('view'), { yaw: 32, pitch: 24, onChange: () => draw() });
const net = new Plane($('net'), { xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { l: 10, r: 10, t: 10, b: 10 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 10, xLabel: 'P の位置', yLabel: '道のり', pad: { l: 40, r: 12, t: 12, b: 24 } });

function draw() {
  const hidden = lesson.answer !== 'show';
  if (state.shape === 'box') {
    const { a, b, c } = state.box, R = boxRoutes(), r = R[state.route];
    const m = S3.shapes.box(a, b, c);
    const shift = (p) => [p[0] - a / 2, p[1] - b / 2, p[2]];
    view.begin(Math.hypot(a, b, c) * 0.6, [0, 0, c / 2]);
    view.drawMesh(m, { fill: 'rgba(31,122,209,0.06)', stroke: '#1f2933' });
    const names = { A: [0, 0, c], B: [a, 0, c], C: [a, b, c], D: [0, b, c], E: [0, 0, 0], F: [a, 0, 0], G: [a, b, 0], H: [0, b, 0] };
    for (const [k, p] of Object.entries(names)) view.text(k, shift(p), { dx: p[0] ? 9 : -14, dy: p[2] ? -9 : 12, bold: true, color: k === 'A' || k === 'G' ? '#d0402b' : '#5b6672' });
    const P = r.P(state.t);
    view.line(shift(R.A), shift(P), { color: COLORS.warm, width: 3.5 });
    view.line(shift(P), shift(R.G), { color: COLORS.warm, width: 3.5 });
    view.point(shift(P), { r: 6, color: COLORS.warm, label: 'P' });
    // 展開図
    const n = r.net;
    const xs = n.rects.flatMap((q) => [q[0], q[2]]), ys = n.rects.flatMap((q) => [q[1], q[3]]);
    net.setView({ xmin: Math.min(...xs) - 0.6, xmax: Math.max(...xs) + 0.6, ymin: Math.min(...ys) - 0.6, ymax: Math.max(...ys) + 0.6 });
    net.begin();
    for (const [x1, y1, x2, y2, label] of n.rects) { net.rect(x1, y1, x2, y2, { fill: 'rgba(31,122,209,0.08)', stroke: '#1f2933', width: 2 }); net.text(label, (x1 + x2) / 2, (y1 + y2) / 2, { align: 'center', color: COLORS.soft, size: 12 }); }
    if (!hidden) net.segment(n.A[0], n.A[1], n.G[0], n.G[1], { color: COLORS.red, width: 2, dash: [6, 4] });
    const Pn = n.P(state.t);
    net.segment(n.A[0], n.A[1], Pn[0], Pn[1], { color: COLORS.warm, width: 3.5 });
    net.segment(Pn[0], Pn[1], n.G[0], n.G[1], { color: COLORS.warm, width: 3.5 });
    net.point(n.A[0], n.A[1], { r: 5, color: COLORS.red, label: 'A' });
    net.point(n.G[0], n.G[1], { r: 5, color: COLORS.red, label: 'G' });
    net.point(Pn[0], Pn[1], { r: 6, color: COLORS.warm, label: 'P' });
    // グラフ
    const lens = Array.from({ length: 101 }, (_, i) => pathLen(r, i / 100));
    graph.setView({ xmin: 0, xmax: 1, ymin: Math.min(...lens) * 0.9, ymax: Math.max(...lens) * 1.05, xStep: 0.25 });
    graph.begin(); graph.grid(); graph.axes({ ox: 0 });
    graph.poly(lens.map((y, i) => [i / 100, y]), { color: COLORS.main, width: 3 });
    graph.point(state.t, pathLen(r, state.t), { r: 6, color: COLORS.warm });
    if (!hidden) { const ts = r.tStar; graph.point(ts, r.len, { r: 5, color: COLORS.red, label: `最小 ${f(r.len)}` }); }
    return;
  }
  if (state.shape === 'cyl') {
    const { r, h, n } = state.cyl;
    view.begin(Math.hypot(r * 2, h) * 0.6, [0, 0, h / 2]);
    view.drawMesh(S3.shapes.prism(48, r, h), { fill: 'rgba(31,122,209,0.08)', stroke: '#1f2933' });
    const pts = [];
    for (let i = 0; i <= 200 * n; i++) { const s = i / (200 * n), th = 2 * Math.PI * n * s; pts.push([r * Math.cos(th), r * Math.sin(th), h * s]); }
    // 手前と奥で線の太さを変える
    for (let i = 1; i < pts.length; i++) {
      const front = view.project(pts[i]).d > 0;
      view.line(pts[i - 1], pts[i], { color: front ? COLORS.warm : 'rgba(226,112,58,0.35)', width: front ? 3.5 : 2 });
    }
    const W = 2 * Math.PI * r;
    net.setView({ xmin: -0.5, xmax: W * n + 0.5, ymin: -0.5, ymax: h + 0.5 });
    net.begin();
    for (let k = 0; k < n; k++) net.rect(W * k, 0, W * (k + 1), h, { fill: 'rgba(31,122,209,0.08)', stroke: '#1f2933', width: 2 });
    net.segment(0, 0, W * n, h, { color: COLORS.warm, width: 3.5 });
    net.text(`横 ＝ 円周 × ${n} ＝ ${f(W * n)}`, (W * n) / 2, 0, { dy: 12, align: 'center', size: 12 });
    net.text(`高さ ${f(h)}`, 0, h / 2, { dx: 6, size: 12 });
    return;
  }
  const { r, l } = state.cone;
  const h = Math.sqrt(Math.max(0, l * l - r * r)), Th = (2 * Math.PI * r) / l;
  view.begin(Math.hypot(r * 2, h) * 0.6, [0, 0, h / 2]);
  view.drawMesh(S3.shapes.pyramid(48, r, h), { fill: 'rgba(31,122,209,0.08)', stroke: '#1f2933' });
  const Q1 = [l * Math.cos(-Th / 2), l * Math.sin(-Th / 2)], Q2 = [l * Math.cos(Th / 2), l * Math.sin(Th / 2)];
  const toCone = ([x, y]) => { const rho = Math.hypot(x, y), phi = Math.atan2(y, x) + Th / 2; const psi = (phi * l) / r; return [((rho * r) / l) * Math.cos(psi), ((rho * r) / l) * Math.sin(psi), h * (1 - rho / l)]; };
  const pts = [];
  const via = Th >= Math.PI ? [Q1, [0, 0], Q2] : [Q1, Q2];
  for (let s = 0; s < via.length - 1; s++) for (let i = 0; i <= 100; i++) { const u = i / 100; pts.push(toCone([via[s][0] + (via[s + 1][0] - via[s][0]) * u, via[s][1] + (via[s + 1][1] - via[s][1]) * u])); }
  for (let i = 1; i < pts.length; i++) { const front = view.project(pts[i]).d > 0; view.line(pts[i - 1], pts[i], { color: front ? COLORS.warm : 'rgba(226,112,58,0.35)', width: front ? 3.5 : 2 }); }
  view.point(toCone(Q1), { r: 5, color: COLORS.red, label: 'A' });
  net.setView({ xmin: Math.min(0, Q1[0], l * Math.cos(Th / 2)) - 0.5, xmax: l + 0.5, ymin: -l - 0.5, ymax: l + 0.5 });
  net.begin();
  const arc = [];
  for (let i = 0; i <= 60; i++) { const p = -Th / 2 + (Th * i) / 60; arc.push([l * Math.cos(p), l * Math.sin(p)]); }
  net.poly([[0, 0], ...arc], { close: true, fill: 'rgba(31,122,209,0.08)', color: '#1f2933', width: 2 });
  for (let s = 0; s < via.length - 1; s++) net.segment(via[s][0], via[s][1], via[s + 1][0], via[s + 1][1], { color: COLORS.warm, width: 3.5 });
  net.point(Q1[0], Q1[1], { r: 5, color: COLORS.red, label: 'A' });
  net.point(Q2[0], Q2[1], { r: 5, color: COLORS.red, label: 'A′' });
  net.text(hidden ? '？°' : `${fmt((Th * 180) / Math.PI, 1)}°`, 0, 0, { dx: 22, bold: true, color: COLORS.red });
}
const redraw = redrawer(draw);

// ---------- 表示 ----------
let built = null;
function build() {
  $('params').innerHTML = PARAMS[state.shape].map(([k, label, min, max, step]) => `<div class="label">${label}</div><div class="slider"><span class="name">${k}</span><input type="range" id="p-${k}" min="${min}" max="${max}" step="${step}" ${k === 'n' ? 'data-int' : ''} aria-label="${label}"><span class="val" id="pv-${k}"></span></div>`).join('');
  for (const [k] of PARAMS[state.shape]) { Plot.enhanceRange($(`p-${k}`)); $(`p-${k}`).addEventListener('input', (e) => { state[state.shape][k] = Number(e.target.value); if (state.shape === 'cone' && state.cone.l <= state.cone.r) state.cone.l = state.cone.r + 0.5; update(); }); }
}
function update() {
  if (built !== state.shape) { build(); built = state.shape; }
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#shapeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.s === state.shape));
  const p = state[state.shape];
  for (const [k] of PARAMS[state.shape]) { $(`p-${k}`).value = p[k]; $(`p-${k}`).disabled = lesson.valLock; $(`pv-${k}`).textContent = f(p[k]); }
  const box = state.shape === 'box';
  $('pRow').hidden = !box; $('gStage').hidden = !box; $('routes').hidden = !box;
  $('pR').value = state.t; $('pV').textContent = `${Math.round(state.t * 100)}%`;
  if (box) {
    const R = boxRoutes(), r = R[state.route];
    $('len').innerHTML = `いまの道のり A → P → G ＝ ${f(pathLen(r, state.t))}<br>この展開での最短（展開図で一直線）＝ <b></b>`;
    hideable($('len').querySelector('b'), `√(${r.name.includes('BC') ? `(${f(p.a)}＋${f(p.c)})² ＋ ${f(p.b)}²` : r.name.includes('DC') ? `${f(p.a)}² ＋ (${f(p.b)}＋${f(p.c)})²` : `(${f(p.a)}＋${f(p.b)})² ＋ ${f(p.c)}²`}) ＝ ${f(r.len)}`, hidden);
    const keys = ['BC', 'CD', 'BF'];
    const best = keys.reduce((m, k) => (R[k].len < R[m].len ? k : m), keys[0]);
    $('routes').innerHTML = '<tr><th>通る面（押して選ぶ）</th><th>最短の長さ</th></tr>' + keys.map((k) => `<tr data-k="${k}" class="${!hidden && k === best ? 'best' : ''}" style="cursor:pointer${k === state.route ? ';outline:2px solid #1f7ad1' : ''}"><td>${R[k].name}</td><td class="l"></td></tr>`).join('');
    $('routes').querySelectorAll('tr[data-k]').forEach((tr, i) => { hideable(tr.querySelector('.l'), f(R[keys[i]].len), hidden); tr.addEventListener('click', (e) => { if (e.target.classList.contains('reveal')) return; state.route = tr.dataset.k; update(); }); });
    $('note').textContent = '同じ A から G へでも、どの面を通るかで展開図がちがい、最短の長さもちがう。3 つのうちいちばん短いものが本当の最短。';
  } else if (state.shape === 'cyl') {
    const L = Math.hypot(2 * Math.PI * p.r * p.n, p.h);
    $('len').innerHTML = `ひもの長さ ＝ √((2π × ${f(p.r)} × ${p.n})² ＋ ${f(p.h)}²) ＝ <b></b>`;
    hideable($('len').querySelector('b'), f(L), hidden);
    $('note').textContent = '側面を切り開くと長方形。ひもはその対角線になる。巻く回数をふやすと、長方形を横につなげる。';
  } else {
    const Th = (360 * p.r) / p.l;
    const L = Th < 180 ? 2 * p.l * Math.sin((Th * Math.PI) / 360) : 2 * p.l;
    $('len').innerHTML = `おうぎ形の中心角 ＝ 360° × ${f(p.r)} ÷ ${f(p.l)} ＝ ${fmt(Th, 2)}°<br>1 周の最短 ＝ <b></b>`;
    hideable($('len').querySelector('b'), Th < 180 ? `2 × ${f(p.l)} × sin(${fmt(Th / 2, 2)}°) ＝ ${f(L)}${Math.abs(Th - 120) < 1e-6 ? `（中心角 120° なので √3 × ${f(p.l)}）` : Math.abs(Th - 90) < 1e-6 ? `（中心角 90° なので √2 × ${f(p.l)}）` : Math.abs(Th - 60) < 1e-6 ? `（中心角 60° なので ${f(p.l)}）` : ''}` : `中心角が 180° 以上なので、頂点を通る ${f(L)}`, hidden);
    $('note').textContent = '側面のおうぎ形で、A と A′ を結ぶ線分が最短（中学では中心角が 60°・90°・120° のときを三平方の定理で考える）。';
  }
  redraw();
}

document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.shape = b.dataset.s; update(); }));
$('pR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('shortest-path', (v, { entered }) => {
  if (entered) {
    if (v.shape && PARAMS[v.shape]) state.shape = v.shape;
    const p = state[state.shape];
    for (const k of ['a', 'b', 'c', 'r', 'h', 'n', 'l']) { const n = Number(v[k]); if (k in p && v[k] !== null && v[k] !== '' && Number.isFinite(n) && n > 0) p[k] = n; }
    if (v.route) state.route = v.route;
    state.t = 0.3;
    built = null;
  }
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  update();
});

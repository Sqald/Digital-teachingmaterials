'use strict';

/*
 * 二等辺三角形の性質と証明（中2 B(2) 図形の合同）
 * AB＝AC のまま頂角や辺の長さを無段階で変えても、底角 ∠B・∠C は等しく、頂角の二等分線 AD は底辺 BC を垂直に二等分する。
 * 証明を1行ずつ開くと、その行で使う辺・角が図の上で色づく。
 * 「自由に動かす」では、∠B＝∠C のときに AB＝AC になる（逆）ことを確かめる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'iso', apex: 50, leg: 6, A: { x: 0.8, y: 5 }, B: { x: -2.5, y: 0 }, C: { x: 2.5, y: 0 }, bis: true, k: 0 };
const lesson = { answer: 'show', lock: false, proof: 'step' };
const plane = new Plane($('plane'), { xmin: -7, xmax: 7, ymin: -1.2, ymax: 8.6 });

const PROOF = [
  '△ABD と △ACD で',
  '仮定から　AB ＝ AC …①',
  'AD は ∠A の二等分線だから　∠BAD ＝ ∠CAD …②',
  'AD は共通 …③',
  '①②③より、2組の辺とその間の角がそれぞれ等しいので　△ABD ≡ △ACD',
  '合同な図形の対応する角は等しいので　∠B ＝ ∠C',
  'また、対応する辺・角から　BD ＝ CD、∠ADB ＝ ∠ADC ＝ 180° ÷ 2 ＝ 90°（AD は BC を垂直に二等分する）',
];

function pts() {
  if (state.mode === 'iso') {
    const h = state.leg * Math.sin(G.rad(state.apex / 2)), a = state.leg * Math.cos(G.rad(state.apex / 2));
    return { A: { x: 0, y: a }, B: { x: -h, y: 0 }, C: { x: h, y: 0 } };
  }
  return { A: state.A, B: state.B, C: state.C };
}
// 角 A の二等分線と BC の交点（角の二等分線の定理）
function footD({ A, B, C }) {
  const c = G.dist(A, B), b = G.dist(A, C);
  return { x: (b * B.x + c * C.x) / (b + c), y: (b * B.y + c * C.y) / (b + c) };
}
const snapG = (v) => Math.round(v * 4) / 4;

draggable(plane, [
  { get: () => pts().A, set: (x, y) => {
    if (state.mode === 'iso') {
      if (lesson.lock) return;
      const h = pts().C.x, a = Math.max(0.4, Math.min(8, y));
      state.leg = Math.min(9, Math.hypot(h, a)); state.apex = (2 * G.deg(Math.atan2(h, a)));
    } else state.A = { x: Math.round(x * 8) / 8, y: Math.max(0.5, snapG(y)) };
    update();
  } },
  { get: () => pts().B, set: (x) => { if (state.mode === 'free') { state.B = { x: Math.min(state.C.x - 1, snapG(x)), y: 0 }; update(); } }, enabled: () => state.mode === 'free' },
  { get: () => pts().C, set: (x) => { if (state.mode === 'free') { state.C = { x: Math.max(state.B.x + 1, snapG(x)), y: 0 }; update(); } }, enabled: () => state.mode === 'free' },
], () => {});

function draw() {
  const P = pts(), { A, B, C } = P, D = footD(P), hidden = lesson.answer !== 'show';
  const k = lesson.proof === 'none' ? 0 : state.k;
  const iso = Math.abs(G.dist(A, B) - G.dist(A, C)) < 1e-6;
  plane.begin();
  const cen = G.centroid(A, B, C);
  // 証明の4行目以降：合同な2つの三角形をぬる
  if (k >= 5 && state.bis) {
    plane.poly([[A.x, A.y], [B.x, B.y], [D.x, D.y]], { close: true, fill: 'rgba(31,122,209,0.16)' });
    plane.poly([[A.x, A.y], [C.x, C.y], [D.x, D.y]], { close: true, fill: 'rgba(226,112,58,0.16)' });
  } else plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.06)' });
  const hiAB = k === 2 || k === 5;
  plane.segment(A.x, A.y, B.x, B.y, { color: hiAB ? COLORS.red : COLORS.ink, width: hiAB ? 4 : 2.5 });
  plane.segment(A.x, A.y, C.x, C.y, { color: hiAB ? COLORS.red : COLORS.ink, width: hiAB ? 4 : 2.5 });
  plane.segment(B.x, B.y, C.x, C.y, { color: COLORS.ink, width: 2.5 });
  if (iso) { G.ticks(plane, A, B, 1, { color: hiAB ? COLORS.red : COLORS.ink }); G.ticks(plane, A, C, 1, { color: hiAB ? COLORS.red : COLORS.ink }); }
  if (state.bis) {
    const hiAD = k === 4 || k === 5;
    plane.segment(A.x, A.y, D.x, D.y, { color: hiAD ? COLORS.second : COLORS.third, width: hiAD ? 4 : 2, dash: hiAD ? null : [7, 5] });
    const hiA = k === 3 || k === 5;
    G.angleMark(plane, B, A, D, { r: 34, color: hiA ? COLORS.red : COLORS.third, fill: hiA ? 'rgba(208,64,43,0.18)' : null });
    G.angleMark(plane, D, A, C, { r: 30, color: hiA ? COLORS.red : COLORS.third, fill: hiA ? 'rgba(208,64,43,0.18)' : null });
    if (!hidden || k >= 7) {
      const right = Math.abs(G.angleAt(A, D, B) - 90) < 0.3;
      G.angleMark(plane, A, D, C, { r: 16, color: k >= 7 ? COLORS.red : COLORS.soft, right });
      if (Math.abs(G.dist(B, D) - G.dist(D, C)) < 1e-6) { G.ticks(plane, B, D, 2, { color: k >= 7 ? COLORS.red : COLORS.soft }); G.ticks(plane, D, C, 2, { color: k >= 7 ? COLORS.red : COLORS.soft }); }
    }
    plane.point(D.x, D.y, { r: 4, color: COLORS.third });
    G.vertexLabel(plane, 'D', D, { x: D.x, y: D.y + 1 });
  }
  const hiBC = k >= 6;
  const angB = G.angleAt(A, B, C), angC = G.angleAt(A, C, B);
  G.angleMark(plane, C, B, A, { r: 28, color: hiBC ? COLORS.red : COLORS.main, fill: 'rgba(31,122,209,0.14)', label: hidden && k < 6 ? '？' : `${fmt(angB, 1)}°`, labelGap: 22 });
  G.angleMark(plane, A, C, B, { r: 28, color: hiBC ? COLORS.red : COLORS.main, fill: 'rgba(31,122,209,0.14)', label: hidden && k < 6 ? '？' : `${fmt(angC, 1)}°`, labelGap: 22 });
  plane.text(`${fmt(G.angleAt(B, A, C), 1)}°`, A.x, A.y, { dy: 52, align: 'center', bold: true, color: COLORS.soft, size: 13 });
  for (const [n, p] of [['A', A], ['B', B], ['C', C]]) { plane.point(p.x, p.y, { r: 6, color: COLORS.ink }); G.vertexLabel(plane, n, p, cen); }
}
const redraw = redrawer(draw);

function update() {
  const P = pts(), { A, B, C } = P, D = footD(P), hidden = lesson.answer !== 'show', free = state.mode === 'free';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('sliderPanel').hidden = free;
  $('apexR').value = state.apex; $('apexV').textContent = `${fmt(state.apex, 1)}°`;
  $('legR').value = state.leg; $('legV').textContent = fmt(state.leg, 2);
  $('apexR').disabled = $('legR').disabled = lesson.lock;
  $('bisChk').checked = state.bis;
  $('dragNote').textContent = free ? '頂点 A・B・C をドラッグできます（方眼の点でピタッと止まる）。∠B＝∠C になるように動かしてみよう。' : '頂点 A をドラッグしても形が変わります。';
  const angB = G.angleAt(A, B, C), angC = G.angleAt(A, C, B);
  const ab = G.dist(A, B), ac = G.dist(A, C), bd = G.dist(B, D), dc = G.dist(D, C);
  $('meas').innerHTML = `∠B ＝ <b></b>　∠C ＝ <b></b><br>AB ＝ ${fmt(ab, 2)}　AC ＝ ${fmt(ac, 2)}` + (state.bis ? `<br>BD ＝ <b></b>　CD ＝ <b></b><br>∠ADB ＝ <b></b>` : '');
  const bs = $('meas').querySelectorAll('b');
  hideable(bs[0], `${fmt(angB, 1)}°`, hidden); hideable(bs[1], `${fmt(angC, 1)}°`, hidden);
  if (state.bis) { hideable(bs[2], fmt(bd, 2), hidden); hideable(bs[3], fmt(dc, 2), hidden); hideable(bs[4], `${fmt(G.angleAt(A, D, B), 1)}°`, hidden); }
  const eqAng = Math.abs(angB - angC) < 0.05;
  $('verdict').innerHTML = free
    ? `<b></b>`
    : '二等辺三角形の性質：<b></b>';
  hideable($('verdict').querySelector('b'), free
    ? (eqAng ? '∠B ＝ ∠C のとき AB ＝ AC になった → 2つの角が等しい三角形は二等辺三角形（逆も成り立つ）' : `∠B と ∠C の差 ${fmt(Math.abs(angB - angC), 1)}°、AB と AC の差 ${fmt(Math.abs(ab - ac), 2)}`)
    : '底角は等しい（∠B＝∠C）。頂角の二等分線は底辺を垂直に二等分する', hidden && (free ? eqAng : true));
  $('verdict').querySelector('b').style.fontSize = '1rem';
  $('proofPanel').hidden = lesson.proof === 'none' || free;
  $('proof').innerHTML = PROOF.map((t, i) => `<li class="${i < state.k ? 'on' : ''}${i === state.k - 1 ? ' cur' : ''}">${t}</li>`).join('');
  $('nextBtn').disabled = state.k >= PROOF.length;
  redraw();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.m === state.mode) return;
  if (b.dataset.m === 'free') { const P = pts(); state.A = { x: snapG(P.A.x + 0.75), y: snapG(P.A.y) }; state.B = { x: snapG(P.B.x), y: 0 }; state.C = { x: snapG(P.C.x), y: 0 }; }
  state.mode = b.dataset.m; update();
}));
$('apexR').addEventListener('input', (e) => { state.apex = Number(e.target.value); update(); });
$('legR').addEventListener('input', (e) => { state.leg = Number(e.target.value); update(); });
$('bisChk').addEventListener('change', (e) => { state.bis = e.target.checked; update(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(PROOF.length, state.k + 1); if (state.k >= 3) state.bis = true; update(); });
$('allBtn').addEventListener('click', () => { state.k = PROOF.length; state.bis = true; update(); });
$('resetBtn').addEventListener('click', () => { state.k = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('isosceles-proof', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const a = Number(v.apex);
    if (v.apex !== null && v.apex !== '' && Number.isFinite(a)) state.apex = Math.min(170, Math.max(10, a));
    state.k = v.proof === 'all' ? PROOF.length : 0;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.proof = v.proof === 'none' ? 'none' : 'step';
  update();
});

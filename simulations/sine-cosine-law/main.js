'use strict';

/*
 * 正弦定理・余弦定理（数学Ⅰ (2) 図形と計量）
 * 正弦定理：a/sin A ＝ b/sin B ＝ c/sin C ＝ 2R（R は外接円の半径）。
 *   説明の図：B を通る直径 BA' をひくと ∠A' ＝ ∠A（円周角）、∠BCA' ＝ 90° なので a ＝ 2R sin A。
 * 余弦定理：a² ＝ b² ＋ c² − 2bc cos A。
 *   説明の図：C から直線 AB に垂線 CH をひくと、AH ＝ b cos A、CH ＝ b sin A。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'sine', A: { x: -1.2, y: 2.6 }, B: { x: -3, y: -1.6 }, C: { x: 3.2, y: -1.6 }, proof: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -5, ymax: 5 });

function sides() {
  const { A, B, C } = state;
  const a = G.dist(B, C), b = G.dist(C, A), c = G.dist(A, B);
  const angA = G.angleAt(B, A, C), angB = G.angleAt(A, B, C), angC = G.angleAt(A, C, B);
  return { a, b, c, angA, angB, angC };
}

function draw() {
  plane.begin();
  const { A, B, C } = state;
  const s = sides();
  const O = G.circumcenter(A, B, C);
  const g = G.centroid(A, B, C);
  const show = lesson.answer === 'show';
  if (state.mode === 'sine' && O) {
    const R = G.dist(O, A);
    plane.circle(O.x, O.y, R, { color: COLORS.third, width: 2 });
    plane.point(O.x, O.y, { r: 4, color: COLORS.third, label: 'O', dx: 6, dy: -4 });
    if (state.proof) {
      const A2 = G.add(O, G.sub(O, B)); // B の反対側
      plane.segment(B.x, B.y, A2.x, A2.y, { color: COLORS.third, width: 2, dash: [6, 4] });
      plane.segment(A2.x, A2.y, C.x, C.y, { color: COLORS.third, width: 2, dash: [6, 4] });
      plane.point(A2.x, A2.y, { r: 5, color: COLORS.third, label: "A'", dx: 8 });
      G.angleMark(plane, B, A2, C, { r: 22, color: COLORS.third, label: show ? `${fmt(G.angleAt(B, A2, C), 0)}°` : '' });
      G.angleMark(plane, B, C, A2, { r: 14, color: COLORS.third });
      plane.text('2R', (B.x + A2.x) / 2, (B.y + A2.y) / 2, { dx: 10, bold: true, color: COLORS.third });
    }
  }
  if (state.mode === 'cosine' && state.proof) {
    const H = G.foot(C, A, B);
    plane.line(A.x, A.y, B.x, B.y, { color: COLORS.soft, width: 1, dash: [3, 4] });
    plane.segment(C.x, C.y, H.x, H.y, { color: COLORS.second, width: 2, dash: [6, 4] });
    G.angleMark(plane, C, H, A.x === H.x && A.y === H.y ? B : A, { r: 12, color: COLORS.second });
    plane.point(H.x, H.y, { r: 4, color: COLORS.second, label: 'H', dx: -6, dy: 20 });
    plane.segment(A.x, A.y, H.x, H.y, { color: COLORS.warm, width: 5 });
    plane.text(show ? `AH ＝ b cos A ＝ ${fmt(s.b * Math.cos(G.rad(s.angA)), 2)}` : 'AH ＝ b cos A', (A.x + H.x) / 2, (A.y + H.y) / 2, { dy: 20, align: 'center', bold: true, size: 13, color: COLORS.warm });
  }
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.1)', color: COLORS.ink, width: 3 });
  G.angleMark(plane, B, A, C, { r: 26, color: COLORS.red, label: show ? `${fmt(s.angA, 0)}°` : 'A' });
  if (state.mode === 'sine') {
    G.angleMark(plane, A, B, C, { r: 22, color: COLORS.main, label: show ? `${fmt(s.angB, 0)}°` : 'B' });
    G.angleMark(plane, A, C, B, { r: 22, color: COLORS.second, label: show ? `${fmt(s.angC, 0)}°` : 'C' });
  }
  G.edgeLabel(plane, `a ${fmt(s.a, 2)}`, B, C, g, { bold: true, color: COLORS.red });
  G.edgeLabel(plane, `b ${fmt(s.b, 2)}`, C, A, g, { bold: true });
  G.edgeLabel(plane, `c ${fmt(s.c, 2)}`, A, B, g, { bold: true });
  for (const [n, P] of [['A', A], ['B', B], ['C', C]]) {
    plane.point(P.x, P.y, { r: 7, color: COLORS.ink, halo: 'rgba(31,41,51,0.12)' });
    G.vertexLabel(plane, n, P, g, { gap: 20 });
  }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('proofChk').checked = state.proof;
  const s = sides();
  const { A, B, C } = state;
  const O = G.circumcenter(A, B, C);
  const R = O ? G.dist(O, A) : NaN;
  const hidden = lesson.answer !== 'show';
  const sin = (d) => Math.sin(G.rad(d));
  if (state.mode === 'sine') {
    $('formula').innerHTML = '<i>a</i>/sin <i>A</i> ＝ <i>b</i>/sin <i>B</i> ＝ <i>c</i>/sin <i>C</i> ＝ 2<i>R</i>';
    $('readout').innerHTML = `a ÷ sin A ＝ ${fmt(s.a, 2)} ÷ ${fmt(sin(s.angA), 3)} ＝ <b></b><br>b ÷ sin B ＝ ${fmt(s.b, 2)} ÷ ${fmt(sin(s.angB), 3)} ＝ <b></b><br>c ÷ sin C ＝ ${fmt(s.c, 2)} ÷ ${fmt(sin(s.angC), 3)} ＝ <b></b><br>外接円の直径 2R ＝ <b></b>`;
    const vals = [s.a / sin(s.angA), s.b / sin(s.angB), s.c / sin(s.angC), 2 * R].map((v) => fmt(v, 2));
    [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
    $('hint').textContent = '三角形の形を変えても、4つの値はいつも等しいかな？';
  } else {
    const cosA = Math.cos(G.rad(s.angA));
    $('formula').innerHTML = '<i>a</i><sup>2</sup> ＝ <i>b</i><sup>2</sup> ＋ <i>c</i><sup>2</sup> − 2<i>bc</i> cos <i>A</i>';
    $('readout').innerHTML = `a² ＝ <b></b><br>b² ＋ c² − 2bc cos A ＝ ${fmt(s.b * s.b, 2)} ＋ ${fmt(s.c * s.c, 2)} − 2 × ${fmt(s.b, 2)} × ${fmt(s.c, 2)} × ${fmt(cosA, 3)} ＝ <b></b><br>A ＝ ${fmt(s.angA, 1)}°（${s.angA > 90.05 ? '鈍角：cos A ＜ 0' : s.angA < 89.95 ? '鋭角：cos A ＞ 0' : '直角：cos A ＝ 0（三平方の定理）'}）`;
    const vals = [fmt(s.a * s.a, 2), fmt(s.b * s.b + s.c * s.c - 2 * s.b * s.c * cosA, 2)];
    [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
    $('hint').textContent = '∠A が 90° のとき、余弦定理はどんな式になるかな？';
  }
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
$('proofChk').addEventListener('change', (e) => { state.proof = e.target.checked; update(); });
const clamp = (x, y) => ({ x: Math.max(-5.5, Math.min(5.5, x)), y: Math.max(-4.5, Math.min(4.5, y)) });
draggable(plane, ['A', 'B', 'C'].map((k) => ({
  get: () => state[k],
  set: (x, y) => {
    const p = clamp(x, y);
    const others = ['A', 'B', 'C'].filter((o) => o !== k).map((o) => state[o]);
    // つぶれた三角形にならないように
    if (Math.abs(G.cross(G.sub(others[0], p), G.sub(others[1], p))) > 0.8) state[k] = p;
  },
  enabled: () => !lesson.lock,
})), () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('sine-cosine-law', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    state.proof = !!v.proof;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

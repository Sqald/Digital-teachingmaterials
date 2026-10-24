'use strict';

/*
 * 円の接線と接線の長さ（中3 B(2) 円周角と中心角）
 * 円の外の点 P から円に2本の接線がひける。接点を A・B とすると、OA ⊥ PA で、接線の長さ PA ＝ PB。
 * 作図は「OP を直径とする円」と円の交点（直径に対する円周角は 90°）。三平方の定理で PA ＝ √(OP² − r²)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const O = { x: -1.5, y: 0 };
const state = { r: 2.5, P: { x: 4, y: 1 }, k: 5 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6.5, ymin: -4.5, ymax: 4.5 });

draggable(plane, [{ get: () => state.P, set: (x, y) => {
  if (lesson.lock) return;
  let p = { x: Math.max(-6, Math.min(6.5, x)), y: Math.max(-4.5, Math.min(4.5, y)) };
  // 円周の近くではピタッと円周上に
  const d = G.dist(p, O);
  if (Math.abs(d - state.r) < 0.15) p = G.add(O, G.mul(G.unit(G.sub(p, O)), state.r));
  state.P = p; update();
} }], () => {});

function calc() {
  const P = state.P, d = G.dist(O, P), r = state.r;
  const where = d > r + 1e-6 ? 'out' : d > r - 1e-6 ? 'on' : 'in';
  const M = G.mid(O, P);
  const T = where === 'out' ? G.circleCircle(O, r, M, d / 2) : [];
  return { P, d, r, where, M, T, len: where === 'out' ? Math.sqrt(d * d - r * r) : 0 };
}

function draw() {
  const c = calc(), { P, M, T } = c, k = state.k, hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  plane.circle(O.x, O.y, c.r, { color: COLORS.ink, width: 2.5, fill: 'rgba(31,122,209,0.06)' });
  plane.point(O.x, O.y, { r: 4, color: COLORS.ink, label: 'O', dx: -16, dy: -6 });
  if (c.where === 'out') {
    if (k >= 1) plane.segment(O.x, O.y, P.x, P.y, { color: COLORS.soft, width: 1.6, dash: [6, 5] });
    if (k >= 2) {
      const u = G.unit({ x: -(P.y - O.y), y: P.x - O.x });
      plane.segment(M.x - u.x * 3, M.y - u.y * 3, M.x + u.x * 3, M.y + u.y * 3, { color: COLORS.third, width: 1.2, dash: [3, 4] });
      plane.point(M.x, M.y, { r: 4, color: COLORS.third, label: 'M', dy: 16 });
    }
    if (k >= 3) plane.circle(M.x, M.y, c.d / 2, { color: COLORS.third, width: 1.6, dash: [6, 5] });
    if (k >= 4) T.forEach((t, i) => {
      plane.segment(O.x, O.y, t.x, t.y, { color: COLORS.second, width: 2 });
      G.angleMark(plane, O, t, P, { r: 14, color: COLORS.second });
      plane.point(t.x, t.y, { r: 5, color: COLORS.red });
      G.vertexLabel(plane, 'AB'[i], t, O);
    });
    if (k >= 5) T.forEach((t) => {
      plane.line(P.x, P.y, t.x, t.y, { color: COLORS.main, width: 1.4 });
      plane.segment(P.x, P.y, t.x, t.y, { color: COLORS.red, width: 3.5 });
      if (!hidden) plane.text(fmt(c.len, 2), (P.x + t.x) / 2, (P.y + t.y) / 2, { dx: 0, dy: t.y > P.y ? -12 : 14, align: 'center', bold: true, color: COLORS.red, size: 13 });
    });
    if (k >= 5 && T.length === 2) { G.ticks(plane, P, T[0], 1, { color: COLORS.red }); G.ticks(plane, P, T[1], 1, { color: COLORS.red }); }
  } else if (c.where === 'on') {
    const u = G.unit({ x: -(P.y - O.y), y: P.x - O.x });
    plane.segment(O.x, O.y, P.x, P.y, { color: COLORS.second, width: 2 });
    plane.line(P.x, P.y, P.x + u.x, P.y + u.y, { color: COLORS.main, width: 2.5 });
    G.angleMark(plane, O, P, G.add(P, u), { r: 14, color: COLORS.second });
  }
  plane.point(P.x, P.y, { r: 7, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)', label: 'P' });
}
const redraw = redrawer(draw);

function update() {
  const c = calc(), hidden = lesson.answer !== 'show';
  $('rR').value = state.r; $('rV').textContent = fmt(state.r, 2); $('rR').disabled = lesson.lock;
  const n = { out: 2, on: 1, in: 0 }[c.where];
  $('meas').innerHTML = `OP ＝ ${fmt(c.d, 2)}　r ＝ ${fmt(c.r, 2)}<br>P は円の${{ out: '外', on: '周上', in: '中' }[c.where]} → 接線は <b></b>`;
  hideable($('meas').querySelector('b'), `${n} 本`, hidden);
  document.querySelectorAll('#steps li').forEach((li, i) => li.classList.toggle('on', i < state.k));
  $('nextBtn').disabled = state.k >= 5;
  if (c.where === 'out') {
    const [A, B] = c.T;
    $('concl').innerHTML = `PA ＝ <b></b>　PB ＝ <b></b><br>∠OAP ＝ <b></b><br>三平方の定理：PA ＝ √(OP² − r²) ＝ <b></b>`;
    const bs = $('concl').querySelectorAll('b');
    hideable(bs[0], fmt(G.dist(state.P, A), 2), hidden); hideable(bs[1], fmt(G.dist(state.P, B), 2), hidden);
    hideable(bs[2], `${fmt(G.angleAt(O, A, state.P), 1)}°`, hidden);
    hideable(bs[3], `√(${fmt(c.d * c.d, 2)} − ${fmt(c.r * c.r, 2)}) ＝ ${fmt(c.len, 3)}`, hidden);
  } else $('concl').textContent = c.where === 'on' ? '接点で半径と接線は垂直（接線は1本）' : '円の中の点からは接線はひけない';
  redraw();
}
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(5, state.k + 1); update(); });
$('allBtn').addEventListener('click', () => { state.k = 5; update(); });
$('resetBtn').addEventListener('click', () => { state.k = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('circle-tangent', (v, { entered }) => {
  if (entered) {
    state.k = v.construct === 'step' ? 0 : 5;
    const r = Number(v.r);
    if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = Math.min(4, Math.max(1, r));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

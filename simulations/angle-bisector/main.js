'use strict';

/*
 * 角の二等分線と比（中3 B(1) 図形と相似・数A 図形の性質）
 * △ABC の ∠A の二等分線が辺 BC と交わる点を D とすると、BD：DC ＝ AB：AC。
 * 補助線（C を通り AD に平行な直線と BA の延長の交点 E）をひくと、△ACE が二等辺三角形になり、平行線と比から説明できる。
 * 外角の二等分線が BC の延長と交わる点 F でも BF：FC ＝ AB：AC（AB ≠ AC のとき）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { A: { x: -2, y: 3.5 }, B: { x: -5, y: -0.5 }, C: { x: 4, y: -1 }, aux: false, ext: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4, ymax: 5 });
const sn = (v) => Math.round(v * 2) / 2;

function ratio(a, b) {
  for (let d = 1; d <= 12; d++) { const n = (a / b) * d; if (Math.abs(n - Math.round(n)) < 1e-6 && Math.round(n) > 0) { const g = ((x, y) => { while (y) [x, y] = [y, x % y]; return x; })(Math.round(n), d); return `${Math.round(n) / g}：${d / g}`; } }
  return `1：${fmt(b / a, 3)}`;
}
function calc() {
  const { A, B, C } = state, c = G.dist(A, B), b = G.dist(A, C);
  const D = { x: (b * B.x + c * C.x) / (b + c), y: (b * B.y + c * C.y) / (b + c) };
  const E = G.add(A, G.mul(G.unit(G.sub(A, B)), b)); // BA の延長上、AE ＝ AC
  const F = Math.abs(b - c) > 1e-6 ? { x: (c * C.x - b * B.x) / (c - b), y: (c * C.y - b * B.y) / (c - b) } : null;
  return { A, B, C, D, E, F, b, c };
}

draggable(plane, ['A', 'B', 'C'].map((n) => ({ get: () => state[n], set: (x, y) => { if (lesson.lock) return; state[n] = { x: sn(x), y: sn(y) }; update(); } })), () => {});

function view(d) {
  const ps = [d.A, d.B, d.C, d.D];
  if (state.aux) ps.push(d.E);
  if (state.ext && d.F && Math.hypot(d.F.x, d.F.y) < 30) ps.push(d.F);
  plane.setView({ xmin: Math.min(-6.5, ...ps.map((p) => p.x - 1)), xmax: Math.max(6.5, ...ps.map((p) => p.x + 1)), ymin: Math.min(-4, ...ps.map((p) => p.y - 1)), ymax: Math.max(5, ...ps.map((p) => p.y + 1)) });
}

function draw() {
  const d = calc(), { A, B, C, D, E, F } = d, hidden = lesson.answer !== 'show', cen = G.centroid(A, B, C);
  view(d);
  plane.begin(); plane.grid();
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.08)', color: COLORS.ink, width: 2.4 });
  plane.segment(A.x, A.y, B.x, B.y, { color: COLORS.warm, width: 4 });
  plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.second, width: 4 });
  if (!hidden) { plane.segment(B.x, B.y, D.x, D.y, { color: COLORS.warm, width: 2.5 }); plane.segment(D.x, D.y, C.x, C.y, { color: COLORS.second, width: 2.5 }); }
  plane.segment(A.x, A.y, D.x, D.y, { color: COLORS.red, width: 2.5 });
  G.angleMark(plane, B, A, D, { r: 30, color: COLORS.red, fill: 'rgba(208,64,43,0.15)' });
  G.angleMark(plane, D, A, C, { r: 26, color: COLORS.red, fill: 'rgba(208,64,43,0.15)' });
  if (state.aux) {
    plane.segment(A.x, A.y, E.x, E.y, { color: COLORS.third, width: 2, dash: [6, 5] });
    plane.segment(C.x, C.y, E.x, E.y, { color: COLORS.third, width: 2, dash: [6, 5] });
    plane.point(E.x, E.y, { r: 5, color: COLORS.third });
    G.vertexLabel(plane, 'E', E, A);
    if (!hidden) { G.ticks(plane, A, E, 2, { color: COLORS.third }); G.ticks(plane, A, C, 2, { color: COLORS.third }); }
  }
  if (state.ext && F && Math.hypot(F.x, F.y) < 30) {
    plane.segment(A.x, A.y, F.x, F.y, { color: COLORS.main, width: 2, dash: [6, 5] });
    plane.segment(C.x, C.y, F.x, F.y, { color: COLORS.main, width: 1.5, dash: [3, 4] });
    plane.segment(B.x, B.y, F.x, F.y, { color: COLORS.main, width: 1.5, dash: [3, 4] });
    plane.point(F.x, F.y, { r: 5, color: COLORS.main });
    G.vertexLabel(plane, 'F', F, { x: F.x, y: F.y + 1 });
  }
  if (!hidden) {
    G.edgeLabel(plane, fmt(G.dist(B, D), 2), B, D, cen, { color: COLORS.warm, bold: true });
    G.edgeLabel(plane, fmt(G.dist(D, C), 2), D, C, cen, { color: COLORS.second, bold: true });
  }
  G.edgeLabel(plane, fmt(d.c, 2), A, B, cen, { color: COLORS.warm, bold: true });
  G.edgeLabel(plane, fmt(d.b, 2), A, C, cen, { color: COLORS.second, bold: true });
  plane.point(D.x, D.y, { r: 5, color: COLORS.red });
  G.vertexLabel(plane, 'D', D, { x: D.x, y: D.y + 1 });
  for (const [n, p] of [['A', A], ['B', B], ['C', C]]) { plane.point(p.x, p.y, { r: 6, color: COLORS.ink, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, cen); }
}
const redraw = redrawer(draw);

function update() {
  const d = calc(), hidden = lesson.answer !== 'show';
  $('auxChk').checked = state.aux; $('extChk').checked = state.ext;
  const bd = G.dist(d.B, d.D), dc = G.dist(d.D, d.C);
  $('meas').innerHTML = `AB ＝ ${fmt(d.c, 2)}　AC ＝ ${fmt(d.b, 2)}　→ AB：AC ＝ ${ratio(d.c, d.b)}<br>BD ＝ <b></b>　DC ＝ <b></b><br>BD：DC ＝ <b></b>`
    + (state.ext ? (d.F ? `<br>BF ＝ <b></b>　FC ＝ <b></b>　BF：FC ＝ <b></b>` : '<br>AB ＝ AC なので、外角の二等分線は BC と平行（交わらない）') : '');
  const bs = $('meas').querySelectorAll('b');
  hideable(bs[0], fmt(bd, 2), hidden); hideable(bs[1], fmt(dc, 2), hidden); hideable(bs[2], ratio(bd, dc), hidden);
  if (state.ext && d.F) { const bf = G.dist(d.B, d.F), fc = G.dist(d.F, d.C); hideable(bs[3], fmt(bf, 2), hidden); hideable(bs[4], fmt(fc, 2), hidden); hideable(bs[5], ratio(bf, fc), hidden); }
  $('concl').innerHTML = '<b></b>';
  hideable($('concl').querySelector('b'), 'BD：DC ＝ AB：AC（角の二等分線は、対辺を、角をはさむ2辺の比に分ける）', hidden);
  $('concl').querySelector('b').style.fontSize = '1rem';
  $('proof').textContent = state.aux ? '（説明）AD ∥ EC なので ∠AEC ＝ ∠BAD（同位角）、∠ACE ＝ ∠CAD（錯角）。∠BAD ＝ ∠CAD だから △ACE は二等辺三角形で AE ＝ AC。平行線と比から BD：DC ＝ BA：AE ＝ AB：AC。' : '補助線をひくと、理由を説明できます。';
  redraw();
}
$('auxChk').addEventListener('change', (e) => { state.aux = e.target.checked; update(); });
$('extChk').addEventListener('change', (e) => { state.ext = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('angle-bisector', (v, { entered }) => {
  if (entered) {
    if (v.aux === 'on') state.aux = true; else if (v.aux === 'off') state.aux = false;
    if (v.ext === 'on') state.ext = true; else if (v.ext === 'off') state.ext = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

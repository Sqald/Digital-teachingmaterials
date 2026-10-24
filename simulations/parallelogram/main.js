'use strict';

/*
 * 平行四辺形の性質と条件（中2 B(2) 図形の合同）
 * 「平行四辺形のまま」では、頂点を動かしても対辺・対角が等しく、対角線がそれぞれの中点で交わることを確かめる。
 * 「自由に動かす」では、4つの頂点を方眼の点で動かし、平行四辺形になるための5つの条件のどれが成り立つかを調べる。
 * 等脚台形（1組が平行、もう1組が等しい）やたこ形（1組の対角が等しい）のように、条件の半分だけでは平行四辺形にならない例も出せる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const PRESETS = {
  para: [[-2, 2.5], [-3.5, -2], [2.5, -2], [4, 2.5]],
  rect: [[-3.5, 2.5], [-3.5, -2], [3.5, -2], [3.5, 2.5]],
  trap: [[-1.5, 2], [-4, -2], [3.5, -2], [2, 2]],
  isotrap: [[-2, 2], [-4, -2], [4, -2], [2, 2]],
  kite: [[-3, 1], [0, -3], [3, 1], [0, 3]],
  free: [[-2.5, 2], [-3, -2.5], [3.5, -1.5], [2, 3]],
};
const toPts = (a) => a.map(([x, y]) => ({ x, y }));
const state = { mode: 'para', P: toPts(PRESETS.para), diag: true, ang: true, len: true, guess: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4.5, ymax: 4.5 });
const NAMES = ['A', 'B', 'C', 'D'];
const sn = (v) => Math.max(-6.5, Math.min(6.5, Math.round(v * 2) / 2));

function quad() {
  const P = state.P.map((p) => ({ ...p }));
  if (state.mode === 'para') P[3] = { x: P[0].x + P[2].x - P[1].x, y: P[0].y + P[2].y - P[1].y };
  return P;
}
const par = (p, q, r, s) => { const u = G.unit(G.sub(q, p)), v = G.unit(G.sub(s, r)); return Math.abs(G.cross(u, v)) < 1e-9; };
const eq = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

function analyze(P) {
  const [A, B, C, D] = P;
  const ab = G.dist(A, B), bc = G.dist(B, C), cd = G.dist(C, D), da = G.dist(D, A);
  const ang = [G.angleAt(D, A, B), G.angleAt(A, B, C), G.angleAt(B, C, D), G.angleAt(C, D, A)];
  const O = G.intersect(A, C, B, D);
  const ao = O ? G.dist(A, O) : NaN, oc = O ? G.dist(O, C) : NaN, bo = O ? G.dist(B, O) : NaN, od = O ? G.dist(O, D) : NaN;
  const pABDC = par(A, B, D, C), pADBC = par(A, D, B, C);
  const r = {
    ab, bc, cd, da, ang, O, ao, oc, bo, od, pABDC, pADBC,
    eAB: eq(ab, cd), eAD: eq(da, bc), aA: eq(ang[0], ang[2], 1e-4), aB: eq(ang[1], ang[3], 1e-4),
    mAC: O && eq(ao, oc), mBD: O && eq(bo, od),
  };
  r.conds = [
    { t: '2組の対辺がそれぞれ平行（定義）', parts: [['AB∥DC', pABDC], ['AD∥BC', pADBC]] },
    { t: '2組の対辺がそれぞれ等しい', parts: [['AB＝DC', r.eAB], ['AD＝BC', r.eAD]] },
    { t: '2組の対角がそれぞれ等しい', parts: [['∠A＝∠C', r.aA], ['∠B＝∠D', r.aB]] },
    { t: '対角線がそれぞれの中点で交わる', parts: [['AO＝OC', r.mAC], ['BO＝OD', r.mBD]] },
    { t: '1組の対辺が平行で、その長さが等しい', parts: [['AD∥BC かつ AD＝BC', pADBC && r.eAD], ['AB∥DC かつ AB＝DC', pABDC && r.eAB]], any: true },
  ];
  r.conds.forEach((c) => { c.ok = c.any ? c.parts.some((p) => p[1]) : c.parts.every((p) => p[1]); });
  // 凸な四角形かどうか（へこんだ・ねじれた形は平行四辺形ではない）
  const cr = P.map((p, i) => G.cross(G.sub(P[(i + 1) % 4], p), G.sub(P[(i + 2) % 4], P[(i + 1) % 4])));
  r.convex = cr.every((c) => c > 1e-9) || cr.every((c) => c < -1e-9);
  r.isPara = r.convex && pABDC && pADBC;
  return r;
}

draggable(plane, [0, 1, 2, 3].map((i) => ({
  get: () => quad()[i],
  set: (x, y) => { if (lesson.lock) return; state.P[i] = { x: sn(x), y: sn(y) }; state.guess = null; update(); },
  enabled: () => state.mode === 'free' || i < 3,
})), () => {});

// 平行のしるし（辺のまん中に > を n 個）
function parMark(P, Q, n, color) {
  const { ctx } = plane;
  const X1 = plane.X(P.x), Y1 = plane.Y(P.y), X2 = plane.X(Q.x), Y2 = plane.Y(Q.y);
  const L = Math.hypot(X2 - X1, Y2 - Y1) || 1, ux = (X2 - X1) / L, uy = (Y2 - Y1) / L;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.2;
  for (let i = 0; i < n; i++) {
    const mx = (X1 + X2) / 2 + ux * (i - (n - 1) / 2) * 7, my = (Y1 + Y2) / 2 + uy * (i - (n - 1) / 2) * 7;
    ctx.beginPath(); ctx.moveTo(mx - ux * 6 - uy * 6, my - uy * 6 + ux * 6); ctx.lineTo(mx, my); ctx.lineTo(mx - ux * 6 + uy * 6, my - uy * 6 - ux * 6); ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  const P = quad(), r = analyze(P), hidden = lesson.answer !== 'show';
  const [A, B, C, D] = P;
  const cen = { x: (A.x + B.x + C.x + D.x) / 4, y: (A.y + B.y + C.y + D.y) / 4 };
  plane.begin(); plane.grid();
  plane.poly(P.map((p) => [p.x, p.y]), { close: true, fill: !hidden && r.isPara ? 'rgba(35,136,91,0.14)' : 'rgba(31,122,209,0.1)', color: COLORS.ink, width: 2.6 });
  if (state.diag) {
    plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.third, width: 1.8, dash: [7, 5] });
    plane.segment(B.x, B.y, D.x, D.y, { color: COLORS.third, width: 1.8, dash: [7, 5] });
    if (r.O) {
      plane.point(r.O.x, r.O.y, { r: 4, color: COLORS.third });
      plane.text('O', r.O.x, r.O.y, { dx: 10, dy: 12, bold: true, color: COLORS.third });
      if (!hidden) {
        if (r.mAC) { G.ticks(plane, A, r.O, 2, { color: COLORS.third }); G.ticks(plane, r.O, C, 2, { color: COLORS.third }); }
        if (r.mBD) { G.ticks(plane, B, r.O, 3, { color: COLORS.third }); G.ticks(plane, r.O, D, 3, { color: COLORS.third }); }
      }
    }
  }
  if (!hidden) {
    if (r.pABDC) { parMark(B, A, 1, COLORS.red); parMark(C, D, 1, COLORS.red); }
    if (r.pADBC) { parMark(A, D, 2, COLORS.main); parMark(B, C, 2, COLORS.main); }
    if (r.eAB) { G.ticks(plane, A, B, 1, { color: COLORS.red }); G.ticks(plane, D, C, 1, { color: COLORS.red }); }
  }
  if (state.ang) {
    const cols = [COLORS.warm, COLORS.second, COLORS.warm, COLORS.second];
    P.forEach((p, i) => {
      const prev = P[(i + 3) % 4], next = P[(i + 1) % 4];
      G.angleMark(plane, prev, p, next, { r: 22, color: cols[i], label: hidden ? '？' : `${fmt(r.ang[i], 1)}°`, labelGap: 20, size: 13, double: i % 2 === 1 });
    });
  }
  if (state.len) {
    [[A, B, r.ab], [B, C, r.bc], [C, D, r.cd], [D, A, r.da]].forEach(([p, q, l]) => G.edgeLabel(plane, hidden ? '？' : fmt(l, 2), p, q, cen, { gap: 18, size: 13, color: COLORS.soft }));
  }
  P.forEach((p, i) => {
    plane.point(p.x, p.y, { r: 6, color: state.mode === 'para' && i === 3 ? COLORS.soft : COLORS.ink, halo: state.mode === 'free' || i < 3 ? 'rgba(31,122,209,0.12)' : null });
    G.vertexLabel(plane, NAMES[i], p, cen, { gap: 30 });
  });
}
const redraw = redrawer(draw);

function update() {
  const P = quad(), r = analyze(P), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('shapeSel').disabled = lesson.lock;
  $('diagChk').checked = state.diag; $('angChk').checked = state.ang; $('lenChk').checked = state.len;
  $('dragNote').textContent = state.mode === 'para' ? '頂点 A・B・C をドラッグすると、D は平行四辺形になる位置に動きます。' : '4つの頂点を方眼の点でドラッグできます。平行四辺形になるように動かしてみよう。';
  $('conds').innerHTML = r.conds.map((c) => `<tr><td class="mk"></td><td>${c.t}<br><small>${c.parts.map(([t, ok]) => `<span class="pt" data-ok="${ok ? 1 : 0}">${t}</span>`).join('　')}</small></td></tr>`).join('');
  [...$('conds').querySelectorAll('tr')].forEach((tr, i) => {
    const c = r.conds[i];
    hideable(tr.querySelector('.mk'), `<span class="${c.ok ? 'ok' : 'ng'}">${c.ok ? '○' : '×'}</span>`, hidden);
    tr.querySelectorAll('.pt').forEach((s) => { if (!hidden) s.innerHTML += s.dataset.ok === '1' ? ' <span class="ok">○</span>' : ' <span class="ng">×</span>'; });
  });
  $('verdict').innerHTML = '<b></b>';
  const txt = r.isPara ? '平行四辺形です（5つの条件がすべて成り立つ）' : r.convex ? '平行四辺形ではない' : '平行四辺形ではない（へこんだ形・ねじれた形）';
  hideable($('verdict').querySelector('b'), `<span class="${r.isPara ? 'ok' : 'ng'}">${txt}</span>`, hidden && state.guess === null);
  $('verdict').querySelector('b').style.fontSize = '1.05rem';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess === null ? '' : (state.guess === 'yes') === r.isPara ? '正解！' : 'ちがうよ';
  $('guessRes').className = `result ${state.guess === null ? '' : (state.guess === 'yes') === r.isPara ? 'ok' : 'ng'}`;
  const f = (v) => (Number.isFinite(v) ? fmt(v, 2) : '—');
  $('meas').innerHTML = `AB ＝ <b></b>　DC ＝ <b></b>　AD ＝ <b></b>　BC ＝ <b></b><br>∠A ＝ <b></b>　∠B ＝ <b></b>　∠C ＝ <b></b>　∠D ＝ <b></b>` + (state.diag ? `<br>AO ＝ <b></b>　OC ＝ <b></b>　BO ＝ <b></b>　OD ＝ <b></b>` : '');
  const vals = [r.ab, r.cd, r.da, r.bc].map(f).concat(r.ang.map((a) => `${fmt(a, 1)}°`)).concat(state.diag ? [r.ao, r.oc, r.bo, r.od].map(f) : []);
  $('meas').querySelectorAll('b').forEach((b, i) => { hideable(b, vals[i], hidden); b.style.fontSize = '1rem'; });
  redraw();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.m === 'free') state.P = quad();
  state.mode = b.dataset.m; state.guess = null; update();
}));
$('shapeSel').addEventListener('change', (e) => {
  const k = e.target.value;
  if (!k) return;
  state.P = toPts(PRESETS[k]); state.mode = 'free'; state.guess = null; e.target.value = ''; update();
});
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
$('diagChk').addEventListener('change', (e) => { state.diag = e.target.checked; update(); });
$('angChk').addEventListener('change', (e) => { state.ang = e.target.checked; update(); });
$('lenChk').addEventListener('change', (e) => { state.len = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('parallelogram', (v, { entered }) => {
  if (entered) {
    if (v.shape && PRESETS[v.shape]) { state.P = toPts(PRESETS[v.shape]); state.mode = v.shape === 'para' || v.shape === 'rect' ? 'para' : 'free'; }
    if (v.mode) { if (v.mode === 'free' && state.mode === 'para') state.P = quad(); state.mode = v.mode; }
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

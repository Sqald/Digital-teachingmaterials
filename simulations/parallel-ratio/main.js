'use strict';

/*
 * 平行線と線分の比（中3 B(1) 図形と相似）
 * 三角形と比：D を直線 AB 上で無段階に動かし、DE ∥ BC なら AD：AB ＝ AE：AC ＝ DE：BC、AD：DB ＝ AE：EC。
 *   DE を傾けると比がずれる（逆：比が等しければ平行）。D が辺の延長上にあっても成り立つ。
 * 3本の平行線：2本の直線が平行線 ℓ・m・n と交わると、AB：BC ＝ A′B′：B′C′。m を傾けると成り立たない。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'tri', A: { x: -1, y: 4 }, B: { x: -4, y: -2.5 }, C: { x: 4, y: -2.5 }, k: 0.6, ph: 0, ym: 0.6, tm: 0, L: [{ x: -4, y: 3 }, { x: -1.5, y: -3 }], R: [{ x: 1, y: 3 }, { x: 5, y: -3 }] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4.5, ymax: 5 });
const sn = (v) => Math.round(v * 4) / 4;

// 比を「a：b」で（簡単な整数の比になるときはそれも）
function ratio(a, b) {
  if (!(b > 1e-9)) return '—';
  if (!(a > 1e-9)) return '0：1';
  for (let d = 1; d <= 12; d++) { const n = (a / b) * d; if (Math.abs(n - Math.round(n)) < 1e-6 && Math.round(n) > 0) { const g = ((x, y) => { while (y) [x, y] = [y, x % y]; return x; })(Math.round(n), d); return `${Math.round(n) / g}：${d / g}`; } }
  return `1：${fmt(b / a, 3)}`;
}

function triPts() {
  const { A, B, C, k, ph } = state;
  const D = G.lerp(A, B, k);
  const dir = G.rotate(G.sub(C, B), { x: 0, y: 0 }, G.rad(ph));
  const E = G.intersect(D, G.add(D, dir), A, C);
  return { A, B, C, D, E };
}
function linePts() {
  const ym = state.ym, t = Math.tan(G.rad(state.tm));
  const mY = (x) => ym + t * x;
  const cut = ([P, Q]) => {
    // P（ℓ 上）と Q（n 上）を通る直線と m の交点
    const dx = Q.x - P.x, dy = Q.y - P.y;
    const s = (ym + t * P.x - P.y) / (dy - t * dx);
    return { x: P.x + dx * s, y: P.y + dy * s };
  };
  return { mY, B1: cut(state.L), B2: cut(state.R) };
}

const handles = [
  ...['A', 'B', 'C'].map((n) => ({ get: () => state[n], set: (x, y) => { if (lesson.lock) return; state[n] = { x: sn(x), y: sn(y) }; update(); }, enabled: () => state.mode === 'tri' })),
  ...[['L', 0, 3], ['L', 1, -3], ['R', 0, 3], ['R', 1, -3]].map(([s, i, y]) => ({ get: () => state[s][i], set: (x) => { if (lesson.lock) return; state[s][i] = { x: Math.max(-6, Math.min(6, sn(x))), y }; update(); }, enabled: () => state.mode === 'lines' })),
];
draggable(plane, handles, () => {});

function seg(P, Q, color, width = 3, dash) { plane.segment(P.x, P.y, Q.x, Q.y, { color, width, dash }); }

function draw() {
  const hidden = lesson.answer !== 'show';
  // D・E が延長上で外に出ても見えるように、表示の範囲を広げる
  const base = { xmin: -6.5, xmax: 6.5, ymin: -4.5, ymax: 5 };
  if (state.mode === 'tri') {
    const t = triPts(), ps = [t.A, t.B, t.C, t.D, t.E].filter((p) => p && Math.abs(p.x) < 20 && Math.abs(p.y) < 20);
    plane.setView({ xmin: Math.min(base.xmin, ...ps.map((p) => p.x - 1)), xmax: Math.max(base.xmax, ...ps.map((p) => p.x + 1)), ymin: Math.min(base.ymin, ...ps.map((p) => p.y - 1)), ymax: Math.max(base.ymax, ...ps.map((p) => p.y + 1)) });
  } else plane.setView(base);
  plane.begin(); plane.grid();
  if (state.mode === 'tri') {
    const { A, B, C, D, E } = triPts(), cen = G.centroid(A, B, C);
    plane.line(A.x, A.y, B.x, B.y, { color: '#c3cad2', width: 1.2 });
    plane.line(A.x, A.y, C.x, C.y, { color: '#c3cad2', width: 1.2 });
    plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.08)', color: COLORS.ink, width: 2.2 });
    if (E) {
      plane.line(D.x, D.y, E.x, E.y, { color: 'rgba(208,64,43,0.35)', width: 1.4, dash: [6, 5] });
      seg(A, D, COLORS.warm, 5); seg(A, E, COLORS.second, 5);
      seg(D, E, COLORS.red, 3.5);
      plane.point(D.x, D.y, { r: 5, color: COLORS.warm }); plane.point(E.x, E.y, { r: 5, color: COLORS.second });
      G.vertexLabel(plane, 'D', D, { x: D.x + 1, y: D.y }); G.vertexLabel(plane, 'E', E, { x: E.x - 1, y: E.y });
      if (!hidden) {
        plane.text(fmt(G.dist(A, D), 2), (A.x + D.x) / 2, (A.y + D.y) / 2, { dx: -18, color: COLORS.warm, bold: true, size: 13, align: 'right' });
        plane.text(fmt(G.dist(A, E), 2), (A.x + E.x) / 2, (A.y + E.y) / 2, { dx: 18, color: COLORS.second, bold: true, size: 13 });
      }
    }
    seg(B, C, COLORS.main, 3.5);
    for (const [n, p] of [['A', A], ['B', B], ['C', C]]) { plane.point(p.x, p.y, { r: 6, color: COLORS.ink, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, cen); }
  } else {
    const { mY, B1, B2 } = linePts(), r = plane.r;
    plane.segment(r.xmin, 3, r.xmax, 3, { color: COLORS.ink, width: 2 });
    plane.segment(r.xmin, -3, r.xmax, -3, { color: COLORS.ink, width: 2 });
    plane.func(mY, { color: state.tm ? COLORS.third : COLORS.ink, width: 2 });
    plane.text('ℓ', r.xmax, 3, { dx: -14, dy: -12, bold: true }); plane.text('m', r.xmax, mY(r.xmax), { dx: -18, dy: -12, bold: true }); plane.text('n', r.xmax, -3, { dx: -14, dy: -12, bold: true });
    const [A1, C1] = state.L, [A2, C2] = state.R;
    plane.line(A1.x, A1.y, C1.x, C1.y, { color: '#c3cad2', width: 1.2 }); plane.line(A2.x, A2.y, C2.x, C2.y, { color: '#c3cad2', width: 1.2 });
    seg(A1, B1, COLORS.warm, 5); seg(B1, C1, COLORS.main, 5); seg(A2, B2, COLORS.warm, 5); seg(B2, C2, COLORS.main, 5);
    const lab = [['A', A1], ['B', B1], ['C', C1], ['A′', A2], ['B′', B2], ['C′', C2]];
    for (const [n, p] of lab) { plane.point(p.x, p.y, { r: n.startsWith('B') ? 4 : 6, color: COLORS.ink, halo: n.startsWith('B') ? null : 'rgba(31,122,209,0.12)' }); plane.text(n, p.x, p.y, { dx: n.length > 1 ? 10 : -16, dy: -12, bold: true }); }
    if (!hidden) {
      plane.text(fmt(G.dist(A1, B1), 2), (A1.x + B1.x) / 2, (A1.y + B1.y) / 2, { dx: -10, align: 'right', color: COLORS.warm, bold: true, size: 13 });
      plane.text(fmt(G.dist(B1, C1), 2), (B1.x + C1.x) / 2, (B1.y + C1.y) / 2, { dx: -10, align: 'right', color: COLORS.main, bold: true, size: 13 });
      plane.text(fmt(G.dist(A2, B2), 2), (A2.x + B2.x) / 2, (A2.y + B2.y) / 2, { dx: 10, color: COLORS.warm, bold: true, size: 13 });
      plane.text(fmt(G.dist(B2, C2), 2), (B2.x + C2.x) / 2, (B2.y + C2.y) / 2, { dx: 10, color: COLORS.main, bold: true, size: 13 });
    }
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', tri = state.mode === 'tri';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('triPanel').hidden = !tri; $('linesPanel').hidden = tri;
  for (const [k, f] of [['k', (v) => fmt(v, 2)], ['ph', (v) => `${fmt(v, 1)}°`], ['ym', (v) => fmt(v, 2)], ['tm', (v) => `${fmt(v, 1)}°`]]) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f(state[k]); $(`${k}R`).disabled = lesson.lock; }
  $('dragNote').textContent = tri ? '頂点 A・B・C をドラッグできます。' : '直線と ℓ・n の交点（A・C・A′・C′）を左右にドラッグできます。';
  let rows, ok;
  if (tri) {
    const { A, B, C, D, E } = triPts();
    if (!E) { $('ratios').textContent = 'DE と AC が交わりません'; $('verdict').textContent = ''; redraw(); return; }
    const ad = G.dist(A, D), ab = G.dist(A, B), ae = G.dist(A, E), ac = G.dist(A, C), de = G.dist(D, E), bc = G.dist(B, C), db = G.dist(D, B), ec = G.dist(E, C);
    rows = [['AD：AB', ratio(ad, ab)], ['AE：AC', ratio(ae, ac)], ['DE：BC', ratio(de, bc)], ['AD：DB', ratio(ad, db)], ['AE：EC', ratio(ae, ec)]];
    ok = Math.abs(ad / ab - ae / ac) < 1e-6;
    $('verdict').innerHTML = '<b></b>';
    hideable($('verdict').querySelector('b'), ok ? 'DE ∥ BC → AD：AB ＝ AE：AC ＝ DE：BC、AD：DB ＝ AE：EC' : 'DE と BC が平行でない → 比は等しくならない', hidden);
  } else {
    const { B1, B2 } = linePts(), [A1, C1] = state.L, [A2, C2] = state.R;
    const p = G.dist(A1, B1), q = G.dist(B1, C1), p2 = G.dist(A2, B2), q2 = G.dist(B2, C2);
    rows = [['AB：BC', ratio(p, q)], ['A′B′：B′C′', ratio(p2, q2)], ['AB ÷ BC', fmt(p / q, 3)], ['A′B′ ÷ B′C′', fmt(p2 / q2, 3)]];
    ok = Math.abs(p / q - p2 / q2) < 1e-6;
    $('verdict').innerHTML = '<b></b>';
    hideable($('verdict').querySelector('b'), ok ? (state.tm ? '（たまたま等しい）' : 'ℓ ∥ m ∥ n → AB：BC ＝ A′B′：B′C′') : 'm が平行でない → 比は等しくならない', hidden);
  }
  $('ratios').innerHTML = rows.map(([n]) => `${n} ＝ <b></b>`).join('<br>');
  $('ratios').querySelectorAll('b').forEach((b, i) => hideable(b, rows[i][1], hidden));
  $('verdict').querySelector('b').style.fontSize = '1rem';
  redraw();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['k', 'ph', 'ym', 'tm']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('parallel-ratio', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const k = Number(v.k);
    if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = Math.min(2, Math.max(-1, k));
    if (v.parallel === 'on') { state.ph = 0; state.tm = 0; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * 三角形の相似条件（中3 B(1) 図形と相似）
 * △DEF は △ABC を k 倍に拡大・縮小して回した（裏返した）もの。∠E や EF だけを無段階に変えると形がくずれる。
 * 3組の辺の比・2組の辺の比とその間の角・2組の角のどれが成り立つかを調べ、1つでも成り立てば相似になることを確かめる。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { A: { x: -4, y: 2.5 }, B: { x: -5.5, y: -1.5 }, C: { x: -1.5, y: -1.5 }, k: 1.5, rot: 0, flip: false, dev: 'angle', d: 0, guess: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 7, ymin: -4, ymax: 4.5 });
const sn = (v) => Math.round(v * 2) / 2;

function tri2() {
  const { A, B, C, k, rot, flip, dev, d } = state;
  const ab = G.dist(A, B), bc = G.dist(B, C), angB = G.rad(G.angleAt(A, B, C));
  const e = k * ab, f = k * bc * (dev === 'side' ? 1 + d / 100 : 1), ang = angB + (dev === 'angle' ? G.rad(d) : 0);
  // E を原点、EF を x 軸の向きに置いてから回す
  let E = { x: 0, y: 0 }, F = { x: f, y: 0 }, D = { x: e * Math.cos(ang), y: e * Math.sin(ang) };
  const sgn = Math.sign(G.cross(G.sub(C, B), G.sub(A, B))) || 1;
  if (sgn < 0) D.y = -D.y;
  if (flip) { D = { x: D.x, y: -D.y }; }
  const base = G.dir(B, C) + G.rad(rot);
  [D, E, F] = [D, E, F].map((p) => G.rotate(p, { x: 0, y: 0 }, base));
  const cx = (D.x + E.x + F.x) / 3, cy = (D.y + E.y + F.y) / 3;
  const off = { x: 3.6 - cx, y: 0.2 - cy };
  return [D, E, F].map((p) => G.add(p, off));
}
function analyze() {
  const { A, B, C } = state, [D, E, F] = tri2();
  const s1 = [G.dist(A, B), G.dist(B, C), G.dist(C, A)], s2 = [G.dist(D, E), G.dist(E, F), G.dist(F, D)];
  const a1 = [G.angleAt(C, A, B), G.angleAt(A, B, C), G.angleAt(B, C, A)], a2 = [G.angleAt(F, D, E), G.angleAt(D, E, F), G.angleAt(E, F, D)];
  const r = s2.map((s, i) => s / s1[i]);
  const eq = (x, y, t = 1e-6) => Math.abs(x - y) < t;
  const sss = eq(r[0], r[1]) && eq(r[1], r[2]);
  const sas = eq(r[0], r[1]) && eq(a1[1], a2[1], 1e-4);
  const aa = eq(a1[1], a2[1], 1e-4) && eq(a1[2], a2[2], 1e-4);
  return { s1, s2, a1, a2, r, sss, sas, aa, sim: sss };
}
draggable(plane, ['A', 'B', 'C'].map((n) => ({ get: () => state[n], set: (x, y) => { if (lesson.lock) return; state[n] = { x: Math.min(-0.5, sn(x)), y: sn(y) }; state.guess = null; update(); } })), () => {});

function draw() {
  const { A, B, C } = state, [D, E, F] = tri2(), z = analyze(), hidden = lesson.answer !== 'show';
  const xs = [D, E, F].map((p) => p.x), ys = [D, E, F].map((p) => p.y);
  plane.setView({ xmin: -6.5, xmax: Math.max(7, ...xs.map((x) => x + 1)), ymin: Math.min(-4, ...ys.map((y) => y - 1)), ymax: Math.max(4.5, ...ys.map((y) => y + 1)) });
  plane.begin(); plane.grid();
  const c1 = G.centroid(A, B, C), c2 = G.centroid(D, E, F);
  plane.poly([[A.x, A.y], [B.x, B.y], [C.x, C.y]], { close: true, fill: 'rgba(31,122,209,0.14)', color: COLORS.main, width: 2.5 });
  plane.poly([[D.x, D.y], [E.x, E.y], [F.x, F.y]], { close: true, fill: 'rgba(226,112,58,0.16)', color: COLORS.warm, width: 2.5 });
  const cols = [COLORS.red, COLORS.second, COLORS.third];
  [[C, A, B], [A, B, C], [B, C, A]].forEach(([p, q, r], i) => G.angleMark(plane, p, q, r, { r: 18, color: cols[i], label: `${fmt(z.a1[i], 1)}°`, size: 12, double: i === 1 }));
  [[F, D, E], [D, E, F], [E, F, D]].forEach(([p, q, r], i) => G.angleMark(plane, p, q, r, { r: 18, color: cols[i], label: hidden ? '？' : `${fmt(z.a2[i], 1)}°`, size: 12, double: i === 1 }));
  [[A, B], [B, C], [C, A]].forEach(([p, q], i) => G.edgeLabel(plane, fmt(z.s1[i], 2), p, q, c1, { size: 12, color: COLORS.main }));
  [[D, E], [E, F], [F, D]].forEach(([p, q], i) => G.edgeLabel(plane, hidden ? '？' : fmt(z.s2[i], 2), p, q, c2, { size: 12, color: COLORS.warm }));
  for (const [n, p] of [['A', A], ['B', B], ['C', C]]) { plane.point(p.x, p.y, { r: 6, color: COLORS.main, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, c1, { gap: 26 }); }
  for (const [n, p] of [['D', D], ['E', E], ['F', F]]) { plane.point(p.x, p.y, { r: 4, color: COLORS.warm }); G.vertexLabel(plane, n, p, c2, { gap: 26 }); }
}
const redraw = redrawer(draw);

function update() {
  const z = analyze(), hidden = lesson.answer !== 'show';
  $('kR').value = state.k; $('kV').textContent = fmt(state.k, 2);
  $('rotR').value = state.rot; $('rotV').textContent = `${fmt(state.rot, 0)}°`;
  $('devR').value = state.d; $('devV').textContent = state.dev === 'angle' ? `${fmt(state.d, 1)}°` : `${fmt(state.d, 1)}%`;
  $('flipChk').checked = state.flip;
  for (const el of [$('kR'), $('devR'), ...document.querySelectorAll('#devSeg button')]) el.disabled = lesson.lock;
  document.querySelectorAll('#devSeg button').forEach((b) => b.classList.toggle('active', b.dataset.d === state.dev));
  const rows = [['3組の辺の比がすべて等しい', z.sss], ['2組の辺の比とその間の角がそれぞれ等しい（AB：DE ＝ BC：EF、∠B ＝ ∠E）', z.sas], ['2組の角がそれぞれ等しい（∠B ＝ ∠E、∠C ＝ ∠F）', z.aa]];
  $('conds').innerHTML = rows.map(([t]) => `<tr><td class="mk"></td><td>${t}</td></tr>`).join('');
  [...$('conds').querySelectorAll('.mk')].forEach((td, i) => hideable(td, `<span class="${rows[i][1] ? 'ok' : 'ng'}">${rows[i][1] ? '○' : '×'}</span>`, hidden && !state.guess));
  $('meas').innerHTML = `DE/AB ＝ <b></b>、EF/BC ＝ <b></b>、FD/CA ＝ <b></b><br>結論：<b></b>`;
  const bs = $('meas').querySelectorAll('b');
  z.r.forEach((v, i) => { hideable(bs[i], fmt(v, 3), hidden); bs[i].style.fontSize = '1rem'; });
  hideable(bs[3], z.sim ? `△ABC ∽ △DEF（相似比 1：${fmt(z.r[0], 2)}）` : '相似ではない', hidden && !state.guess);
  bs[3].style.fontSize = '1rem';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  const ok = state.guess && (state.guess === 'yes') === z.sim;
  $('guessRes').textContent = state.guess ? (ok ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (ok ? 'ok' : 'ng') : ''}`;
  redraw();
}
for (const k of ['k', 'rot']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('devR').addEventListener('input', (e) => { state.d = Number(e.target.value); state.guess = null; update(); });
$('flipChk').addEventListener('change', (e) => { state.flip = e.target.checked; update(); });
document.querySelectorAll('#devSeg button').forEach((b) => b.addEventListener('click', () => { state.dev = b.dataset.d; state.guess = null; update(); }));
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('similar-conditions', (v, { entered }) => {
  if (entered) {
    const k = Number(v.k);
    if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = Math.min(2.5, Math.max(0.4, k));
    if (v.dev) { const [kind, amt] = v.dev.split(':'); state.dev = kind; state.d = Number(amt); }
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

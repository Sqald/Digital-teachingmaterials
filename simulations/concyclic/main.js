'use strict';

/*
 * 4点が同じ円周上にある条件（中3 B(2) 円周角と中心角・数A 図形の性質）
 * 2点 C・D が直線 AB の同じ側にあって ∠ACB ＝ ∠ADB なら、4点 A・B・C・D は同じ円周上にある（円周角の定理の逆）。
 * D が円の内側なら ∠ADB は大きく、外側なら小さくなる。D は円周の近くでピタッと円周上に止まる。
 * 四角形モードでは、対角の和が 180° のとき円に内接する。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { mode: 'angle', A: { x: -3.5, y: -1.5 }, B: { x: 3.5, y: -1.5 }, C: { x: -1, y: 3 }, D: { x: 2.5, y: 2.2 }, circ: true, guess: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6.5, xmax: 6.5, ymin: -4.5, ymax: 4.8 });

function circle() {
  const O = G.circumcenter(state.A, state.B, state.C);
  return O ? { O, R: G.dist(O, state.A) } : null;
}
function where() {
  const c = circle();
  if (!c) return 'none';
  const d = G.dist(state.D, c.O) - c.R;
  return Math.abs(d) < 1e-6 ? 'on' : d < 0 ? 'in' : 'out';
}

draggable(plane, ['A', 'B', 'C', 'D'].map((n) => ({ get: () => state[n], set: (x, y) => {
  if (lesson.lock && n !== 'D') return;
  let p = { x: Math.max(-6.5, Math.min(6.5, x)), y: Math.max(-4.5, Math.min(4.8, y)) };
  if (n === 'D') {
    const c = circle();
    if (c && Math.abs(G.dist(p, c.O) - c.R) * plane.sx < 10) p = G.add(c.O, G.mul(G.unit(G.sub(p, c.O)), c.R));
  }
  state[n] = p; state.guess = null; update();
} })), () => {});

function draw() {
  const { A, B, C, D } = state, c = circle(), hidden = lesson.answer !== 'show', w = where();
  plane.begin(); plane.grid();
  if (c && state.circ && (!hidden || state.guess)) plane.circle(c.O.x, c.O.y, c.R, { color: COLORS.soft, width: 1.8, dash: [7, 5] });
  const dCol = hidden && !state.guess ? COLORS.warm : w === 'on' ? COLORS.second : COLORS.warm;
  if (state.mode === 'angle') {
    plane.segment(A.x, A.y, B.x, B.y, { color: COLORS.ink, width: 2.5 });
    for (const [P, col] of [[C, COLORS.main], [D, dCol]]) {
      plane.segment(A.x, A.y, P.x, P.y, { color: col, width: 2.2 });
      plane.segment(B.x, B.y, P.x, P.y, { color: col, width: 2.2 });
      G.angleMark(plane, A, P, B, { r: 24, color: col, fill: `${col}22`, label: `${fmt(G.angleAt(A, P, B), 1)}°`, size: 13 });
    }
  } else {
    plane.poly([A, B, C, D].map((p) => [p.x, p.y]), { close: true, fill: 'rgba(31,122,209,0.08)', color: COLORS.ink, width: 2.4 });
    const P = [A, B, C, D];
    P.forEach((p, i) => G.angleMark(plane, P[(i + 3) % 4], p, P[(i + 1) % 4], { r: 22, color: i % 2 ? COLORS.warm : COLORS.main, label: `${fmt(G.angleAt(P[(i + 3) % 4], p, P[(i + 1) % 4]), 1)}°`, size: 12, double: i % 2 === 1 }));
  }
  const cen = { x: (A.x + B.x + C.x + D.x) / 4, y: (A.y + B.y + C.y + D.y) / 4 };
  for (const [n, p] of [['A', A], ['B', B], ['C', C], ['D', D]]) { plane.point(p.x, p.y, { r: 6, color: n === 'D' ? dCol : COLORS.ink, halo: 'rgba(31,122,209,0.12)' }); G.vertexLabel(plane, n, p, cen); }
}
const redraw = redrawer(draw);

function update() {
  const { A, B, C, D } = state, hidden = lesson.answer !== 'show', w = where();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('circChk').checked = state.circ;
  $('dragNote').textContent = state.mode === 'angle' ? '4つの点をドラッグできます。D は円周の近くでピタッと円周上に止まります。C と D は直線 AB の同じ側におこう。' : '4つの頂点をドラッグできます。D は円周の近くでピタッと円周上に止まります。';
  const show = !hidden || state.guess;
  if (state.mode === 'angle') {
    const side = Math.sign(G.cross(G.sub(B, A), G.sub(C, A))) === Math.sign(G.cross(G.sub(B, A), G.sub(D, A)));
    const ac = G.angleAt(A, C, B), ad = G.angleAt(A, D, B);
    $('meas').innerHTML = `∠ACB ＝ ${fmt(ac, 1)}°　∠ADB ＝ ${fmt(ad, 1)}°${side ? '' : '<br><small>C と D が直線 AB の反対側にあります</small>'}`;
    $('verdict').innerHTML = '<b></b>';
    const txt = !side ? (w === 'on' ? '反対側で円周上 → ∠ACB ＋ ∠ADB ＝ 180°' : '同じ側におくと調べられます')
      : w === 'on' ? '∠ACB ＝ ∠ADB → 4点は同じ円周上にある' : w === 'in' ? 'D は円の内側 → ∠ADB ＞ ∠ACB' : 'D は円の外側 → ∠ADB ＜ ∠ACB';
    hideable($('verdict').querySelector('b'), txt, !show);
  } else {
    const P = [A, B, C, D], ang = P.map((p, i) => G.angleAt(P[(i + 3) % 4], p, P[(i + 1) % 4]));
    $('meas').innerHTML = `∠A ＋ ∠C ＝ ${fmt(ang[0] + ang[2], 1)}°<br>∠B ＋ ∠D ＝ ${fmt(ang[1] + ang[3], 1)}°`;
    $('verdict').innerHTML = '<b></b>';
    hideable($('verdict').querySelector('b'), w === 'on' ? '対角の和が 180° → 四角形 ABCD は円に内接する' : `D は円の${w === 'in' ? '内側' : '外側'} → 対角の和は 180° にならない`, !show);
  }
  $('verdict').querySelector('b').style.fontSize = '1rem';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === w ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === w ? 'ok' : 'ng') : ''}`;
  redraw();
}
function setMode(m) {
  state.mode = m;
  if (state.mode === 'quad') { state.A = { x: -3.5, y: -1.5 }; state.B = { x: 3, y: -2 }; state.C = { x: 2.5, y: 2.5 }; state.D = { x: -2, y: 3 }; }
  else { state.A = { x: -3.5, y: -1.5 }; state.B = { x: 3.5, y: -1.5 }; state.C = { x: -1, y: 3 }; state.D = { x: 2.5, y: 2.2 }; }
  state.guess = null; update();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
$('circChk').addEventListener('change', (e) => { state.circ = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('concyclic', (v, { entered }) => {
  if (entered) {
    if (v.mode && v.mode !== state.mode) setMode(v.mode);
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

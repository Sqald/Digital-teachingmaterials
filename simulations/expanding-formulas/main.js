'use strict';

/*
 * 乗法公式（中3 A(2) 式の展開と因数分解）
 * (x＋a)(x＋b)、(x＋a)²、(x−a)²、(x＋a)(x−a) を長方形の面積図で表す。x・a・b を無段階で変えても
 * 4つ（または3つ）の部分の面積の和が全体と等しいことを数で確かめる。99² ＝ (100−1)² のような計算のくふうにも使う。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { f: 'ab', x: 6, a: 3, b: 2 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1, xmax: 12, ymin: -1, ymax: 12 });
const n = (v) => fmt(v, 2);
const COL = { x2: 'rgba(31,122,209,0.22)', ax: 'rgba(35,136,91,0.24)', bx: 'rgba(226,112,58,0.24)', ab: 'rgba(138,79,209,0.26)' };

function rect(x1, y1, x2, y2, fill, label, hidden) {
  plane.rect(x1, y1, x2, y2, { fill, stroke: COLORS.ink, width: 1.5 });
  if (Math.abs(x2 - x1) > 0.3 && Math.abs(y2 - y1) > 0.3) plane.text(hidden ? '？' : label, (x1 + x2) / 2, (y1 + y2) / 2, { align: 'center', bold: true, size: Math.min(18, 10 + 8 * Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 3) });
}
function dim(x1, x2, y, label, below = true) {
  plane.segment(x1, y, x2, y, { color: COLORS.soft, width: 1.2 });
  plane.text(label, (x1 + x2) / 2, y, { dy: below ? 14 : -12, align: 'center', bold: true, color: COLORS.soft, size: 13 });
}
function dimV(y1, y2, x, label) {
  plane.segment(x, y1, x, y2, { color: COLORS.soft, width: 1.2 });
  plane.text(label, x, (y1 + y2) / 2, { dx: -8, align: 'right', bold: true, color: COLORS.soft, size: 13 });
}

function draw() {
  const { f, x, a } = state, b = f === 'ab' ? state.b : a, hidden = lesson.answer !== 'show';
  const W = x + a, H = f === 'ab' ? x + b : f === 'sq' ? x + a : x;
  const S = Math.max(W, H) + 1.5;
  plane.setView({ xmin: -1.5, xmax: S, ymin: -1.5, ymax: S });
  plane.begin();
  if (f === 'ab' || f === 'sq') {
    // 横 x＋a、たて x＋b（下から上へ）
    rect(0, 0, x, x, COL.x2, 'x²', false);
    rect(x, 0, x + a, x, COL.ax, `${n(a)}x`, hidden);
    rect(0, x, x, x + b, COL.bx, `${n(b)}x`, hidden);
    rect(x, x, x + a, x + b, COL.ab, n(a * b), hidden);
    dim(0, x, -0.5, 'x'); dim(x, x + a, -0.5, n(a));
    dimV(0, x, -0.4, 'x'); dimV(x, x + b, -0.4, n(b));
  } else if (f === 'sqm') {
    // 1辺 x の正方形から、はば a の帯を2本とって、重なった a² をもどす
    const y = x - a;
    rect(0, 0, y, y, COL.x2, `(x−${n(a)})²`, false);
    rect(y, 0, x, y, COL.ax, `${n(a)}(x−${n(a)})`, hidden);
    rect(0, y, y, x, COL.bx, `${n(a)}(x−${n(a)})`, hidden);
    rect(y, y, x, x, COL.ab, `${n(a * a)}`, hidden);
    plane.rect(0, 0, x, x, { stroke: COLORS.red, width: 3 });
    dim(0, y, -0.5, `x−${n(a)}`); dim(y, x, -0.5, n(a));
    dimV(0, y, -0.4, `x−${n(a)}`); dimV(y, x, -0.4, n(a));
  } else {
    // x² − a²：1辺 x の正方形から1辺 a の正方形を切りとり、右の帯を上に回すと (x＋a)(x−a) の長方形
    const y = x - a;
    rect(0, 0, x, y, COL.x2, '', false);
    rect(x, 0, x + a, y, COL.ax, `${n(a)}(x−${n(a)})`, hidden);
    plane.rect(0, y, x - a, x, { fill: COL.bx, stroke: COLORS.ink, width: 1.5 });
    plane.rect(x - a, y, x, x, { stroke: COLORS.red, width: 2, dash: [6, 4] });
    plane.text('切りとった a²', x - a / 2, y + a / 2, { align: 'center', size: 12, color: COLORS.red });
    plane.text(`x(x−${n(a)})`, x / 2, y / 2, { align: 'center', bold: true, size: 16 });
    plane.text('この帯を右へ', (x - a) / 2, y + a / 2, { align: 'center', size: 12, color: COLORS.soft });
    plane.rect(0, 0, x + a, y, { stroke: COLORS.red, width: 3 });
    dim(0, x, -0.5, 'x'); dim(x, x + a, -0.5, n(a)); dimV(0, y, -0.4, `x−${n(a)}`);
  }
}
const redraw = redrawer(draw);

function update() {
  const { f, x, a } = state, b = f === 'ab' ? state.b : a, hidden = lesson.answer !== 'show';
  $('fSel').value = f; $('fSel').disabled = lesson.lock;
  if (f === 'sqm' || f === 'pm') state.a = Math.min(state.a, x);
  for (const k of ['x', 'a', 'b']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = n(state[k]); $(`${k}R`).disabled = lesson.lock; }
  $('bRow').hidden = f !== 'ab';
  const A = state.a;
  let left, right, lhsV, terms;
  if (f === 'ab') { left = `(<i>x</i> ＋ ${n(A)})(<i>x</i> ＋ ${n(b)})`; right = `<i>x</i><sup>2</sup> ＋ ${n(A + b)}<i>x</i> ＋ ${n(A * b)}`; lhsV = (x + A) * (x + b); terms = [[`${n(x)}²`, x * x], [`${n(A + b)}×${n(x)}`, (A + b) * x], [n(A * b), A * b]]; }
  else if (f === 'sq') { left = `(<i>x</i> ＋ ${n(A)})<sup>2</sup>`; right = `<i>x</i><sup>2</sup> ＋ ${n(2 * A)}<i>x</i> ＋ ${n(A * A)}`; lhsV = (x + A) ** 2; terms = [[`${n(x)}²`, x * x], [`${n(2 * A)}×${n(x)}`, 2 * A * x], [n(A * A), A * A]]; }
  else if (f === 'sqm') { left = `(<i>x</i> − ${n(A)})<sup>2</sup>`; right = `<i>x</i><sup>2</sup> − ${n(2 * A)}<i>x</i> ＋ ${n(A * A)}`; lhsV = (x - A) ** 2; terms = [[`${n(x)}²`, x * x], [`− ${n(2 * A)}×${n(x)}`, -2 * A * x], [n(A * A), A * A]]; }
  else { left = `(<i>x</i> ＋ ${n(A)})(<i>x</i> − ${n(A)})`; right = `<i>x</i><sup>2</sup> − ${n(A * A)}`; lhsV = (x + A) * (x - A); terms = [[`${n(x)}²`, x * x], [`− ${n(A * A)}`, -A * A]]; }
  $('formula').innerHTML = `${left} ＝ <span></span>`;
  hideable($('formula').querySelector('span'), right, hidden);
  const lhsTxt = { ab: `(${n(x)}＋${n(A)})(${n(x)}＋${n(b)})`, sq: `(${n(x)}＋${n(A)})²`, sqm: `(${n(x)}−${n(A)})²`, pm: `(${n(x)}＋${n(A)})(${n(x)}−${n(A)})` }[f];
  $('check').innerHTML = `x ＝ ${n(x)} のとき<br>左辺 ＝ ${lhsTxt} ＝ ${n(lhsV)}<br>右辺 ＝ <b></b>`;
  hideable($('check').querySelector('b'), `${terms.map((t) => t[0]).join(' ＋ ').replace(/＋ −/g, '−')} ＝ ${n(terms.reduce((s, t) => s + t[1], 0))}`, hidden);
  $('check').querySelector('b').style.fontSize = '1rem';
  const tr = { ab: ['103 × 104 ＝ (100＋3)(100＋4)', 100 * 100 + 7 * 100 + 12], sq: ['102² ＝ (100＋2)²', 10000 + 400 + 4], sqm: ['99² ＝ (100−1)²', 10000 - 200 + 1], pm: ['102 × 98 ＝ (100＋2)(100−2)', 10000 - 4] }[f];
  const trSteps = { ab: '＝ 100² ＋ 7×100 ＋ 12', sq: '＝ 100² ＋ 2×2×100 ＋ 2²', sqm: '＝ 100² − 2×1×100 ＋ 1²', pm: '＝ 100² − 2²' }[f];
  $('trick').innerHTML = `${tr[0]}<br>${trSteps}<br>＝ <b></b>`;
  hideable($('trick').querySelector('b'), String(tr[1]), hidden);
  redraw();
}
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; update(); });
for (const k of ['x', 'a', 'b']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('expanding-formulas', (v, { entered }) => {
  if (entered) {
    if (v.formula) state.f = v.formula;
    for (const k of ['x', 'a', 'b']) { const t = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(t)) state[k] = t; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

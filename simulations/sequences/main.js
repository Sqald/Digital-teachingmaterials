'use strict';

/*
 * 数列と漸化式（数学B (1) 数列）
 * 等差数列 aₙ ＝ a ＋ (n − 1)d、等比数列 aₙ ＝ a·rⁿ⁻¹。
 * 階差数列：bₙ ＝ aₙ₊₁ − aₙ が等差数列（b₁ から e ずつ増える）。aₙ ＝ a₁ ＋ (b₁ ＋ … ＋ bₙ₋₁)。
 * 漸化式 aₙ₊₁ ＝ paₙ ＋ q（p ≠ 1）は、α ＝ pα ＋ q をみたす α を使うと aₙ₊₁ − α ＝ p(aₙ − α)、
 * つまり aₙ − α は公比 p の等比数列になる。
 * 「次の項」で1項ずつ、前の項から次の項をつくる操作（＋d、×r など）を見せる。
 */

const { Plane, hideable, COLORS, fracText, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const N = 12;
const SL = {
  arith: [['a', -10, 10, 1, 'a₁'], ['d', -5, 5, 1, 'd']],
  geom: [['a', -4, 4, 0.5, 'a₁'], ['r', -2, 3, 0.5, 'r']],
  diff: [['a', -10, 10, 1, 'a₁'], ['b', -6, 6, 1, 'b₁'], ['e', -3, 3, 1, 'e']],
  rec: [['a', -10, 10, 1, 'a₁'], ['p', -1.5, 2, 0.5, 'p'], ['q', -6, 6, 1, 'q']],
};
const state = { kind: 'arith', a: 2, d: 3, r: 2, b: 1, e: 2, p: 0.5, q: 3, shown: 1, sum: false, alpha: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: N + 1, ymin: -5, ymax: 20, xStep: 1, xLabel: 'n', yLabel: 'aₙ', pad: { l: 44, r: 12, t: 20, b: 26 } });

function terms() {
  const t = [];
  const { kind, a } = state;
  let v = a;
  for (let n = 1; n <= N; n++) {
    t.push(v);
    if (kind === 'arith') v += state.d;
    else if (kind === 'geom') v *= state.r;
    else if (kind === 'diff') v += state.b + (n - 1) * state.e;
    else v = state.p * v + state.q;
  }
  return t;
}
const alpha = () => (state.p !== 1 ? state.q / (1 - state.p) : NaN);
const useAlpha = () => state.kind === 'rec' && state.alpha && Number.isFinite(alpha());
const F = (v) => fracText(Math.round(v * 1e6) / 1e6, 8);

function opText(n) {
  // aₙ から aₙ₊₁ をつくる操作
  const s = (v) => `${v < 0 ? '−' : '＋'}${F(Math.abs(v))}`;
  if (state.kind === 'arith') return s(state.d);
  if (state.kind === 'geom') return `×${F(state.r)}`;
  if (state.kind === 'diff') return s(state.b + (n - 1) * state.e);
  return `×${F(state.p)}${s(state.q)}`;
}

function draw() {
  const t = terms();
  const shown = t.slice(0, state.shown).map((v) => (useAlpha() ? v - alpha() : v));
  const sums = [];
  shown.reduce((s, v, i) => (sums[i] = s + v), 0);
  const all = t.map((v) => (useAlpha() ? v - alpha() : v));
  const vals = [...all, 0, ...(state.sum ? sums : [])].filter((v) => Math.abs(v) < 1e6);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max(1, (hi - lo) * 0.1);
  lo -= lo < 0 ? pad : 0; hi += pad;
  const span = hi - lo;
  const ys = Math.max(1, niceStep(span, 8));
  plane.setView({ ymin: lo, ymax: hi, yStep: ys });
  plane.yLabel = useAlpha() ? 'aₙ − α' : 'aₙ';
  plane.begin();
  plane.grid();
  plane.axes({ ox: 0 });
  shown.forEach((v, i) => {
    const n = i + 1;
    const last = n === state.shown;
    plane.rect(n - 0.35, 0, n + 0.35, v, { fill: last ? 'rgba(226,112,58,0.6)' : 'rgba(31,122,209,0.5)', stroke: last ? COLORS.warm : COLORS.main, width: 1.2 });
    if (state.shown <= 12) plane.text(F(v), n, v, { dy: v >= 0 ? -10 : 12, align: 'center', size: 12, bold: last, color: last ? COLORS.warm : COLORS.ink });
  });
  if (state.kind === 'rec' && !state.alpha && Number.isFinite(alpha()) && lesson.answer === 'show') {
    plane.segment(0, alpha(), N + 1, alpha(), { color: COLORS.third, width: 1.5, dash: [6, 4] });
    plane.text(`α ＝ ${F(alpha())}`, N + 1, alpha(), { dx: -4, dy: -10, align: 'right', color: COLORS.third, size: 13, bold: true });
  }
  if (state.sum) {
    plane.poly(sums.map((s, i) => [i + 1, s]), { color: COLORS.second, width: 2.5 });
    sums.forEach((s, i) => plane.point(i + 1, s, { r: 4, color: COLORS.second }));
  }
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, name] of SL[state.kind]) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${name}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $('sliders').append(row);
  }
}

function update() {
  document.querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('active', b.dataset.k === state.kind));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    row.querySelector('input').value = state[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = F(state[k]);
  }
  $('sumChk').checked = state.sum;
  $('alphaChk').checked = state.alpha;
  $('alphaWrap').hidden = state.kind !== 'rec';
  $('nextBtn').disabled = state.shown >= N;
  const { kind, a } = state;
  $('def').innerHTML = {
    arith: `a<sub>1</sub> ＝ ${F(a)}、a<sub>n＋1</sub> ＝ a<sub>n</sub> ${opText(1)}`,
    geom: `a<sub>1</sub> ＝ ${F(a)}、a<sub>n＋1</sub> ＝ ${F(state.r)}a<sub>n</sub>`,
    diff: `a<sub>1</sub> ＝ ${F(a)}、b<sub>n</sub> ＝ a<sub>n＋1</sub> − a<sub>n</sub> は b<sub>1</sub> ＝ ${F(state.b)}、公差 ${F(state.e)}`,
    rec: `a<sub>1</sub> ＝ ${F(a)}、a<sub>n＋1</sub> ＝ ${F(state.p)}a<sub>n</sub> ${state.q < 0 ? '−' : '＋'} ${F(Math.abs(state.q))}`,
  }[kind];
  const t = terms();
  $('terms').innerHTML = t.slice(0, state.shown).map((v, i) => `${F(v)}${i + 1 < state.shown ? ` <span class="op">${opText(i + 1)}→</span> ` : ''}`).join('') + (state.shown < N ? ' …' : '');
  const hidden = lesson.answer !== 'show';
  const n = state.shown;
  const S = t.slice(0, n).reduce((s, v) => s + v, 0);
  let general = '';
  if (kind === 'arith') general = `a<sub>n</sub> ＝ ${F(a)} ＋ (n − 1) × ${F(state.d)}${state.d ? ` ＝ ${state.d === 1 ? '' : state.d === -1 ? '−' : F(state.d)}n${a - state.d ? ` ${a - state.d < 0 ? '−' : '＋'} ${F(Math.abs(a - state.d))}` : ''}` : ''}`;
  else if (kind === 'geom') general = `a<sub>n</sub> ＝ ${F(a)} × (${F(state.r)})<sup>n−1</sup>`;
  else if (kind === 'diff') {
    // aₙ ＝ a₁ ＋ Σ_{k=1}^{n−1} (b ＋ (k − 1)e) ＝ a₁ ＋ b(n − 1) ＋ e(n − 1)(n − 2)/2
    const A = state.e / 2, B = state.b - 1.5 * state.e, C = a - state.b + state.e;
    const term = (c, x, first) => (Math.abs(c) < 1e-9 ? '' : `${c < 0 ? (first ? '−' : ' − ') : first ? '' : ' ＋ '}${Math.abs(c) === 1 && x ? '' : F(Math.abs(c))}${x}`);
    general = `a<sub>n</sub> ＝ a<sub>1</sub> ＋ (b<sub>1</sub> ＋ … ＋ b<sub>n−1</sub>) ＝ ${(term(A, 'n²', true) + term(B, 'n', !A) + term(C, '', !A && !B)) || '0'}`;
  } else if (Number.isFinite(alpha())) general = `α ＝ ${F(alpha())} とおくと a<sub>n</sub> − α ＝ (${F(a - alpha())}) × (${F(state.p)})<sup>n−1</sup>`;
  else general = `p ＝ 1 なので公差 ${F(state.q)} の等差数列`;
  $('readout').innerHTML = `a<sub>${n}</sub> ＝ ${F(t[n - 1])}　S<sub>${n}</sub> ＝ ${n > 1 ? `a<sub>1</sub> ＋ … ＋ a<sub>${n}</sub> ＝ ` : ''}${F(S)}<br>一般項：<span></span>`;
  hideable($('readout').querySelector('span'), general, hidden);
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; state.shown = 1; buildSliders(); update(); }));
$('nextBtn').addEventListener('click', () => { state.shown = Math.min(N, state.shown + 1); update(); });
$('allBtn').addEventListener('click', () => { state.shown = N; update(); });
$('backBtn').addEventListener('click', () => { state.shown = 1; update(); });
$('sumChk').addEventListener('change', (e) => { state.sum = e.target.checked; update(); });
$('alphaChk').addEventListener('change', (e) => { state.alpha = e.target.checked; update(); });
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('sequences', (v, { entered }) => {
  if (entered) {
    if (v.kind) { state.kind = v.kind; buildSliders(); }
    for (const k of ['a', 'd', 'r', 'b', 'e', 'p', 'q']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    const s = Number(v.shown);
    state.shown = v.shown !== null && v.shown !== '' && Number.isFinite(s) ? Math.max(1, Math.min(N, Math.round(s))) : 1;
    state.sum = !!v.sum;
    state.alpha = !!v.alpha;
  }
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.disabled = !!v.kind && !!v.kindLock && b.dataset.k !== v.kind; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

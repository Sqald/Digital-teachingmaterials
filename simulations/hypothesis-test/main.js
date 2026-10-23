'use strict';

/*
 * 仮説検定の考え方（数学Ⅰ (4) データの分析）
 * 「表と裏が同じ確率で出る」と仮定して、n 回投げる実験をコンピュータで何度もくり返し、
 * 実際の結果（表が k 回以上）以上にかたよる割合を調べる。基準（有意水準）以下なら仮説を正しくないと判断する。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { n: 20, k: 15, alpha: 0.05, counts: [], M: 0, theory: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { equal: false, xmin: -0.8, xmax: 20.8, ymin: 0, ymax: 0.2, xStep: 1, yStep: 0.05, xLabel: '表の回数', yLabel: '相対度数', pad: { l: 44, r: 12, t: 22, b: 28 } });

function reset() { state.counts = Array(state.n + 1).fill(0); state.M = 0; }
function run(m) {
  for (let s = 0; s < m; s++) {
    let h = 0;
    for (let i = 0; i < state.n; i++) if (Math.random() < 0.5) h++;
    state.counts[h]++;
  }
  state.M += m;
}
// 二項分布 B(n, 1/2) の確率
function binom(n, k) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c / 2 ** n;
}
const tailExact = () => { let s = 0; for (let j = state.k; j <= state.n; j++) s += binom(state.n, j); return s; };
const tailSim = () => (state.M ? state.counts.slice(state.k).reduce((a, b) => a + b, 0) / state.M : NaN);

function draw() {
  const n = state.n;
  const rel = state.counts.map((c) => (state.M ? c / state.M : 0));
  const ymax = Math.max(binom(n, Math.floor(n / 2)) * 1.25, ...rel) * 1.05;
  plane.setView({ xmin: -0.8, xmax: n + 0.8, ymax, xStep: n > 30 ? 5 : n > 20 ? 2 : 1, yStep: ymax > 0.15 ? 0.05 : 0.02 });
  plane.begin();
  plane.grid();
  plane.axes({ ox: plane.r.xmin });
  for (let h = 0; h <= n; h++) {
    const tail = h >= state.k;
    plane.rect(h - 0.4, 0, h + 0.4, rel[h], { fill: tail ? 'rgba(226,112,58,0.65)' : 'rgba(31,122,209,0.45)', stroke: tail ? COLORS.warm : COLORS.main, width: 1 });
    if (state.theory) plane.segment(h - 0.45, binom(n, h), h + 0.45, binom(n, h), { color: COLORS.red, width: 2.5 });
  }
  plane.segment(state.k - 0.5, 0, state.k - 0.5, ymax, { color: COLORS.warm, width: 2, dash: [6, 4] });
  plane.text(`${state.k} 回以上`, state.k - 0.5, ymax, { dx: 6, dy: 12, bold: true, color: COLORS.warm, size: 13 });
}
const redraw = redrawer(draw);

function update() {
  $('nRange').value = state.n; $('nVal').textContent = `${state.n} 回`;
  $('kRange').min = Math.ceil(state.n / 2); $('kRange').max = state.n;
  state.k = Math.max(Math.ceil(state.n / 2), Math.min(state.n, state.k));
  $('kRange').value = state.k; $('kVal').textContent = `${state.k} 回`;
  $('nLabel').textContent = state.n;
  $('total').textContent = `（${state.M} セット）`;
  $('theoryChk').checked = state.theory;
  document.querySelectorAll('#alphaSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.a) === state.alpha));
  $('task').textContent = `あるコインを ${state.n} 回投げたら、表が ${state.k} 回出ました。このコインは表が出やすいといえるかな？`;
  const hidden = lesson.answer !== 'show';
  const ps = tailSim();
  $('readout').innerHTML = `表が ${state.k} 回以上になった割合<br>実験：<b></b><br>計算した確率：<b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], state.M ? `${fmt(ps * 100, 1)}%（${state.M} セット中 ${Math.round(ps * state.M)} セット）` : 'まだ実験していません', hidden && state.M > 0);
  hideable(bs[1], `${fmt(tailExact() * 100, 2)}%`, hidden);
  const p = state.M >= 100 ? ps : tailExact();
  const rare = p <= state.alpha;
  const pct = state.alpha * 100;
  $('conclusion').innerHTML = '判断：<span></span>';
  hideable($('conclusion').querySelector('span'), rare
    ? `${pct}% 以下なので、めったに起こらないことが起きた。「表と裏が同じ確率」という仮説は正しくないと考えられ、<b>表が出やすいといえる</b>。`
    : `${pct}% より大きいので、めずらしいとはいえない。<b>表が出やすいとはいえない</b>（同じ確率でないとはいいきれない）。`, hidden);
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { run(Number(b.dataset.m)); update(); }));
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('nRange').addEventListener('input', (e) => { const n = Number(e.target.value); state.k = Math.round((state.k / state.n) * n); state.n = n; reset(); update(); });
$('kRange').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('theoryChk').addEventListener('change', (e) => { state.theory = e.target.checked; update(); });
document.querySelectorAll('#alphaSeg button').forEach((b) => b.addEventListener('click', () => { state.alpha = Number(b.dataset.a); update(); }));

reset();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('hypothesis-test', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n), k = Number(v.k);
    if (v.n !== null && v.n !== '' && [10, 20, 30, 40, 50].includes(n) && n !== state.n) { state.n = n; reset(); }
    if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = k;
    if (v.reset) reset();
    state.theory = !!v.theory;
  }
  $('nRange').disabled = !!v.lock;
  $('kRange').disabled = !!v.lock;
  lesson.answer = v.answer;
  update();
});

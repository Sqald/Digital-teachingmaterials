'use strict';

/*
 * 反復試行の確率（数学A (2) 場合の数と確率）
 * 1回の試行で A が起こる確率が p のとき、この試行を n 回くり返して A がちょうど r 回起こる確率は
 *   ₙCᵣ pʳ (1 − p)ⁿ⁻ʳ
 * 分数は BigInt で約分して正確に出す。実験（コンピュータでくり返す）の相対度数ともくらべる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const TRIALS = {
  die1: { name: 'さいころを投げて 1 の目が出る', a: 1, b: 6, what: 'さいころを n 回投げて、1 の目が出る' },
  coin: { name: 'コインを投げて表が出る', a: 1, b: 2, what: 'コインを n 回投げて、表が出る' },
  die3: { name: 'さいころを投げて 3 の倍数の目が出る', a: 1, b: 3, what: 'さいころを n 回投げて、3 の倍数の目が出る' },
  shoot: { name: '成功する確率 2/3 のシュート', a: 2, b: 3, what: '成功する確率が 2/3 のシュートを n 回打って、成功する' },
  lottery: { name: '当たりの確率 1/4 のくじ（もどす）', a: 1, b: 4, what: '当たりの確率 1/4 のくじを、もどしながら n 回引いて、当たる' },
};

const state = { trial: 'die1', n: 5, r: 2, kind: 'eq', sim: [], M: 0 };
const lesson = { answer: 'show', sim: true };

const plane = new Plane($('plane'), { equal: false, xmin: -0.8, xmax: 5.8, ymin: 0, ymax: 0.5, xStep: 1, yStep: 0.1, xLabel: '起こる回数', yLabel: '確率', pad: { l: 44, r: 12, t: 22, b: 28 } });

const tr = () => TRIALS[state.trial];
const big = (v) => BigInt(v);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function comb(n, r) { let c = 1n; for (let i = 1; i <= r; i++) c = (c * big(n - r + i)) / big(i); return c; }
// ちょうど k 回の確率（分子・分母）
function exactFrac(k) {
  const { a, b } = tr();
  const num = comb(state.n, k) * big(a) ** big(k) * big(b - a) ** big(state.n - k);
  return { num, den: big(b) ** big(state.n) };
}
function reduce({ num, den }) { const g = gcd(num, den) || 1n; return { num: num / g, den: den / g }; }
const asNum = ({ num, den }) => Number(num) / Number(den);
function target() {
  if (state.kind === 'eq') return exactFrac(state.r);
  let num = 0n;
  const den = big(tr().b) ** big(state.n);
  for (let k = state.r; k <= state.n; k++) num += exactFrac(k).num;
  return { num, den };
}

function resetSim() { state.sim = Array(state.n + 1).fill(0); state.M = 0; }
function runSim(m) {
  const p = tr().a / tr().b;
  for (let s = 0; s < m; s++) {
    let c = 0;
    for (let i = 0; i < state.n; i++) if (Math.random() < p) c++;
    state.sim[c]++;
  }
  state.M += m;
}

function draw() {
  const n = state.n;
  const probs = Array.from({ length: n + 1 }, (_, k) => asNum(exactFrac(k)));
  const rel = state.sim.map((c) => (state.M ? c / state.M : 0));
  const ymax = Math.max(...probs, ...rel) * 1.15 || 0.5;
  plane.setView({ xmin: -0.8, xmax: n + 0.8, ymax, xStep: n > 12 ? 2 : 1, yStep: ymax > 0.4 ? 0.1 : ymax > 0.2 ? 0.05 : 0.02 });
  plane.begin();
  plane.grid();
  plane.axes({ ox: plane.r.xmin });
  for (let k = 0; k <= n; k++) {
    const hl = state.kind === 'eq' ? k === state.r : k >= state.r;
    plane.rect(k - 0.38, 0, k + 0.38, probs[k], { fill: hl ? 'rgba(208,64,43,0.55)' : 'rgba(31,122,209,0.4)', stroke: hl ? COLORS.red : COLORS.main, width: 1.2 });
    if (state.M && lesson.sim) plane.segment(k - 0.45, rel[k], k + 0.45, rel[k], { color: COLORS.warm, width: 3 });
  }
}
const redraw = redrawer(draw);

function fracStr(f) { const r = reduce(f); return r.den === 1n ? `${r.num}` : `${r.num}/${r.den}`; }

function update() {
  const t = tr();
  $('trialSel').value = state.trial;
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('rRange').max = state.n;
  state.r = Math.min(state.r, state.n);
  $('rRange').value = state.r; $('rVal').textContent = state.r;
  document.querySelectorAll('#kindSeg button').forEach((b) => b.classList.toggle('active', b.dataset.kind === state.kind));
  $('task').textContent = `${t.what.replace('n 回', `${state.n} 回`)}のが${state.kind === 'eq' ? `ちょうど ${state.r} 回` : `${state.r} 回以上`}である確率は？`;
  const p = `${t.a}/${t.b}`, q = `${t.b - t.a}/${t.b}`;
  const hidden = lesson.answer !== 'show';
  const f = target();
  if (state.kind === 'eq') {
    $('formula').innerHTML = `<sub>${state.n}</sub>C<sub>${state.r}</sub> (${p})<sup>${state.r}</sup> (${q})<sup>${state.n - state.r}</sup> ＝ <span></span>`;
  } else {
    $('formula').innerHTML = `${state.r} 回から ${state.n} 回までの確率の和 ＝ <span></span>`;
  }
  hideable($('formula').querySelector('span'), `${fracStr(f)}（≒ ${fmt(asNum(f), 4)}）`, hidden);
  const sim = state.M ? (state.kind === 'eq' ? state.sim[state.r] : state.sim.slice(state.r).reduce((a, b) => a + b, 0)) / state.M : NaN;
  $('readout').innerHTML = `1回の確率 p ＝ ${p}<br>${state.n}C${state.r} ＝ ${comb(state.n, state.r)}（${state.n} 回のうちどの ${state.r} 回で起こるかの選び方）<br>実験：${state.M ? `${state.M} 回中 相対度数 ${fmt(sim, 3)}` : 'まだ実験していません'}`;
  redraw();
}

// ---------- 操作 ----------
for (const [id, t] of Object.entries(TRIALS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = t.name;
  $('trialSel').append(o);
}
$('trialSel').addEventListener('change', (e) => { state.trial = e.target.value; resetSim(); update(); });
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); resetSim(); update(); });
$('rRange').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.kind; update(); }));
document.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { runSim(Number(b.dataset.m)); update(); }));
$('resetBtn').addEventListener('click', () => { resetSim(); update(); });

resetSim();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('repeated-trials', (v, { entered }) => {
  if (entered) {
    if (v.trial && TRIALS[v.trial]) state.trial = v.trial;
    const n = Number(v.n), r = Number(v.r);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(20, Math.round(n)));
    if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = Math.max(0, Math.min(state.n, Math.round(r)));
    if (v.kind) state.kind = v.kind;
    resetSim();
  }
  ['trialSel', 'nRange', 'rRange'].forEach((id) => { $(id).disabled = !!v.lock; });
  lesson.answer = v.answer;
  lesson.sim = v.sim !== false;
  document.querySelectorAll('[data-m]').forEach((b) => { b.disabled = v.sim === false; });
  update();
});

'use strict';

/*
 * ランダムウォーク（数A (2) 確率・発展／数B 統計的な推測）
 * 各人が 1 歩ごとに確率 p で右（＋1）、1 − p で左（−1）へ進む。n 歩後の位置 X ＝ 2K − n（K ～ B(n, p)）。
 * 平均 E[X] ＝ n(2p − 1)、標準偏差 σ ＝ 2√(np(1 − p))。理論の分布は P(X ＝ 2k − n) ＝ nCk pᵏ (1 − p)ⁿ⁻ᵏ。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { N: 200, S: 100, p: 0.5, step: 0, pos: [], paths: [], playing: false, theory: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: -30, ymax: 30, pad: { l: 40, r: 12, t: 8, b: 24 } });
const hpl = new Plane($('hist'), { equal: false, xmin: -30, xmax: 30, ymin: 0, ymax: 0.1, pad: { l: 44, r: 12, t: 8, b: 24 } });
function reset() { state.step = 0; state.pos = new Array(state.N).fill(0); state.paths = Array.from({ length: Math.min(state.N, 40) }, () => [0]); }
function oneStep() {
  if (state.step >= state.S) return false;
  for (let i = 0; i < state.N; i++) state.pos[i] += Math.random() < state.p ? 1 : -1;
  state.paths.forEach((pa, i) => pa.push(state.pos[i]));
  state.step++;
  return true;
}
function logC(n, k) { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; }
function binom(n, k, p) { if (p <= 0) return k === 0 ? 1 : 0; if (p >= 1) return k === n ? 1 : 0; return Math.exp(logC(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }

function draw() {
  const hidden = lesson.answer !== 'show', R = Math.max(10, Math.ceil(Math.sqrt(state.S) * 3), Math.abs(state.S * (2 * state.p - 1)) + Math.sqrt(state.S) * 2);
  plane.setView({ xmin: 0, xmax: state.S, ymin: -R, ymax: R });
  plane.begin(); plane.grid(); plane.axes({ ox: 0 });
  const sd = 2 * Math.sqrt(state.S * state.p * (1 - state.p)), mean = (2 * state.p - 1);
  if (!hidden) {
    plane.func((x) => mean * x + 2 * Math.sqrt(x * state.p * (1 - state.p)), { color: 'rgba(226,112,58,0.7)', width: 2, dash: [6, 4] });
    plane.func((x) => mean * x - 2 * Math.sqrt(x * state.p * (1 - state.p)), { color: 'rgba(226,112,58,0.7)', width: 2, dash: [6, 4] });
  }
  state.paths.forEach((pa, i) => plane.poly(pa.map((y, x) => [x, y]), { color: `hsla(${(i * 47) % 360},60%,45%,0.55)`, width: 1.5 }));
  plane.segment(state.step, -R, state.step, R, { color: 'rgba(0,0,0,0.2)', width: 1, dash: [4, 4] });
  // ヒストグラム
  const n = state.step, Rh = R;
  const counts = {}; for (const x of state.pos) counts[x] = (counts[x] || 0) + 1;
  let ymax = 0.05; for (const k in counts) ymax = Math.max(ymax, counts[k] / state.N / 2);
  if (n > 0) for (let k = 0; k <= n; k++) ymax = Math.max(ymax, binom(n, k, state.p) / 2);
  hpl.setView({ xmin: -Rh, xmax: Rh, ymin: 0, ymax: ymax * 1.15 });
  hpl.begin(); hpl.grid(); hpl.axes({ oy: 0 });
  for (const k in counts) { const x = Number(k), h = counts[k] / state.N / 2; hpl.rect(x - 0.9, 0, x + 0.9, h, { fill: 'rgba(31,122,209,0.55)', stroke: COLORS.main, width: 1 }); }
  if (state.theory && !hidden && n > 0) { const pts = []; for (let k = 0; k <= n; k++) pts.push([2 * k - n, binom(n, k, state.p) / 2]); hpl.poly(pts, { color: COLORS.red, width: 2.5 }); }
  void sd;
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', n = state.step;
  $('nR').value = state.N; $('sR').value = state.S; $('pR').value = state.p;
  $('nV').textContent = `${state.N} 人`; $('sV').textContent = `${state.S} 歩`; $('pV').textContent = fmt(state.p, 2);
  for (const id of ['nR', 'sR', 'pR']) $(id).disabled = lesson.lock;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 歩かせる';
  $('theoryChk').checked = state.theory;
  const mean = state.pos.reduce((s, x) => s + x, 0) / state.N;
  const sd = Math.sqrt(state.pos.reduce((s, x) => s + (x - mean) ** 2, 0) / state.N);
  const tm = n * (2 * state.p - 1), ts = 2 * Math.sqrt(n * state.p * (1 - state.p));
  const inside = state.pos.filter((x) => Math.abs(x - tm) <= ts).length / state.N;
  $('calc').innerHTML = `${n} 歩後（${state.N} 人）<br>実際の平均 ${fmt(mean, 2)}、標準偏差 ${fmt(sd, 2)}<br>理論の平均 n(2p − 1) ＝ <b></b><br>理論の標準偏差 2√(np(1 − p)) ＝ <span></span><br>平均 ± 標準偏差 に入った割合：${fmt(inside * 100, 1)}％<small>（正規分布なら約 68％）</small>`;
  hideable($('calc').querySelector('b'), fmt(tm, 2), hidden);
  hideable($('calc').querySelector('span'), `${fmt(ts, 2)}${state.p === 0.5 ? `（√${n} ＝ ${fmt(Math.sqrt(n), 2)}）` : ''}`, hidden);
  redraw();
}
let acc = 0, last = 0;
function tick(now) { if (!state.playing) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt * 25; while (acc >= 1) { acc--; if (!oneStep()) { state.playing = false; break; } } update(); if (state.playing) requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; if (state.playing) { if (state.step >= state.S) reset(); last = performance.now(); requestAnimationFrame(tick); } update(); });
$('stepBtn').addEventListener('click', () => { oneStep(); update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; reset(); update(); });
for (const [id, k] of [['nR', 'N'], ['sR', 'S'], ['pR', 'p']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.playing = false; reset(); update(); });
$('theoryChk').addEventListener('change', (e) => { state.theory = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
reset(); update();

window.Steps.init('random-walk', (v, { entered }) => {
  if (entered) {
    for (const [k, key, lo, hi] of [['people', 'N', 1, 1000], ['steps', 'S', 10, 200], ['p', 'p', 0, 1]]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.max(lo, Math.min(hi, x)); }
    state.playing = false; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

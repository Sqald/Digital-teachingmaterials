'use strict';

/*
 * 二項分布から正規分布へ（数学B (2) 統計的な推測）
 * ゴルトンボード：玉が n 段のくぎで確率 p で右へ進む。右へ進んだ回数 X は二項分布 B(n, p) にしたがう。
 *   P(X ＝ k) ＝ ₙCₖ pᵏ(1 − p)ⁿ⁻ᵏ、平均 np、分散 np(1 − p)
 * n が大きいと、B(n, p) は正規分布 N(np, np(1 − p)) で近似できる（曲線は1目もりあたりの確率としてかく）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { n: 10, p: 0.5, counts: [], total: 0, binom: true, normal: false };
const lesson = { answer: 'show' };
const balls = []; // 落ちている途中の玉 { path: [0/1...], t }
const plane = new Plane($('plane'), { equal: false, xmin: -0.8, xmax: 10.8, ymin: 0, ymax: 0.3, xStep: 1, yStep: 0.05, xLabel: 'X', yLabel: '相対度数', pad: { l: 44, r: 12, t: 20, b: 26 } });
const board = $('board');
const bctx = board.getContext('2d');

function binom(n, k, p) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c * p ** k * (1 - p) ** (n - k);
}
const normal = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
function reset() { state.counts = Array(state.n + 1).fill(0); state.total = 0; balls.length = 0; }
const randPath = () => Array.from({ length: state.n }, () => (Math.random() < state.p ? 1 : 0));

// ---------- ボード ----------
function boardGeom() {
  const rect = board.getBoundingClientRect();
  const W = rect.width, H = rect.height;
  const n = state.n;
  const s = Math.min((W - 30) / (n + 1), (H - 40) / (n + 1.5));
  return { W, H, s, x0: W / 2, y0: 18 };
}
function drawBoard() {
  const dpr = window.devicePixelRatio || 1;
  const rect = board.getBoundingClientRect();
  board.width = Math.round(rect.width * dpr); board.height = Math.round(rect.height * dpr);
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { W, H, s, x0, y0 } = boardGeom();
  bctx.clearRect(0, 0, W, H);
  const n = state.n;
  bctx.fillStyle = '#5b6672';
  const pr = Math.max(1.5, Math.min(4, s * 0.12));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      bctx.beginPath();
      bctx.arc(x0 + (j - i / 2) * s, y0 + (i + 0.5) * s, pr, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  // 受け皿
  const yb = y0 + (n + 0.5) * s;
  bctx.strokeStyle = '#c4ccd4';
  bctx.lineWidth = 1;
  for (let k = 0; k <= n + 1; k++) {
    const x = x0 + (k - 0.5 - n / 2) * s;
    bctx.beginPath(); bctx.moveTo(x, yb); bctx.lineTo(x, H); bctx.stroke();
  }
  // たまった玉（高さは数に比例）
  const maxC = Math.max(1, ...state.counts);
  for (let k = 0; k <= n; k++) {
    const h = ((H - yb - 4) * state.counts[k]) / maxC;
    bctx.fillStyle = 'rgba(31,122,209,0.55)';
    bctx.fillRect(x0 + (k - 0.5 - n / 2) * s + 1, H - h, s - 2, h);
  }
  // 落ちている玉
  const br = Math.max(2.5, Math.min(6, s * 0.2));
  bctx.fillStyle = COLORS.warm;
  for (const b of balls) {
    const i = Math.floor(b.t), f = b.t - i;
    const right = b.path.slice(0, i).reduce((a, c) => a + c, 0);
    const xa = x0 + (right - i / 2) * s;
    const xb = i < n ? x0 + (right + b.path[i] - (i + 1) / 2) * s : xa;
    const x = xa + (xb - xa) * f;
    const y = y0 + (i + f) * s - Math.sin(Math.PI * f) * s * 0.25;
    bctx.beginPath(); bctx.arc(x, y, br, 0, Math.PI * 2); bctx.fill();
  }
}

// ---------- ヒストグラム ----------
function drawHist() {
  const { n, p } = state;
  const m = n * p, sd = Math.sqrt(n * p * (1 - p));
  const rel = state.counts.map((c) => (state.total ? c / state.total : 0));
  const probs = Array.from({ length: n + 1 }, (_, k) => binom(n, k, p));
  const ymax = Math.max(...probs, ...rel, 0.05) * 1.15;
  plane.setView({ xmin: -0.8, xmax: n + 0.8, ymax, xStep: n > 20 ? 5 : n > 10 ? 2 : 1, yStep: ymax > 0.4 ? 0.1 : ymax > 0.15 ? 0.05 : 0.02 });
  plane.begin();
  plane.grid();
  plane.axes({ ox: plane.r.xmin });
  for (let k = 0; k <= n; k++) {
    plane.rect(k - 0.42, 0, k + 0.42, rel[k], { fill: 'rgba(31,122,209,0.45)', stroke: COLORS.main, width: 1 });
    if (state.binom) plane.segment(k - 0.45, probs[k], k + 0.45, probs[k], { color: COLORS.red, width: 2.5 });
  }
  if (state.normal && sd > 0) plane.func((x) => normal(x, m, sd), { color: COLORS.third, width: 2.5 });
  plane.segment(m, 0, m, ymax, { color: COLORS.second, width: 1.5, dash: [5, 4] });
  plane.text('平均 np', m, ymax, { dx: 4, dy: 10, size: 12, color: COLORS.second });
}

function draw() { drawBoard(); drawHist(); }
const redraw = redrawer(draw);

function update() {
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('pRange').value = state.p; $('pVal').textContent = fmt(state.p, 1);
  $('nRange').disabled = $('pRange').disabled = !!lesson.lock;
  $('binomChk').checked = state.binom;
  $('normalChk').checked = state.normal;
  const { n, p } = state;
  const hidden = lesson.answer !== 'show';
  const mean = state.total ? state.counts.reduce((s, c, k) => s + c * k, 0) / state.total : NaN;
  const vr = state.total ? state.counts.reduce((s, c, k) => s + c * (k - mean) ** 2, 0) / state.total : NaN;
  $('readout').innerHTML = `落ちた玉 ${state.total} 個<br>実験の平均 ${state.total ? fmt(mean, 2) : '−'}　標準偏差 ${state.total ? fmt(Math.sqrt(vr), 2) : '−'}<br>B(${n}, ${fmt(p, 1)}) の平均 np ＝ <b></b><br>標準偏差 √(np(1−p)) ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], fmt(n * p, 2), hidden);
  hideable(bs[1], fmt(Math.sqrt(n * p * (1 - p)), 3), hidden);
  redraw();
}

// ---------- 操作 ----------
let queue = 0, last = 0, anim = null;
function land(path) { const k = path.reduce((a, c) => a + c, 0); state.counts[k]++; state.total++; }
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const speed = queue > 10 || balls.length > 10 ? 14 : 6; // 1秒に何段進むか
  if (queue > 0 && (balls.length === 0 || balls[balls.length - 1].t > 0.6)) { balls.push({ path: randPath(), t: 0 }); queue--; }
  for (const b of balls) b.t += dt * speed;
  for (let i = balls.length - 1; i >= 0; i--) if (balls[i].t >= state.n + 0.5) { land(balls[i].path); balls.splice(i, 1); }
  update();
  anim = balls.length || queue ? requestAnimationFrame(loop) : null;
}
function drop(m) {
  if (m >= 1000) { for (let i = 0; i < m; i++) land(randPath()); update(); return; }
  queue += m;
  if (!anim) { last = performance.now(); anim = requestAnimationFrame(loop); }
}
function stopAll() { queue = 0; balls.length = 0; if (anim) cancelAnimationFrame(anim); anim = null; }
document.querySelectorAll('[data-drop]').forEach((b) => b.addEventListener('click', () => drop(Number(b.dataset.drop))));
$('resetBtn').addEventListener('click', () => { stopAll(); reset(); update(); });
$('nRange').addEventListener('input', (e) => { stopAll(); state.n = Number(e.target.value); reset(); update(); });
$('pRange').addEventListener('input', (e) => { stopAll(); state.p = Number(e.target.value); reset(); update(); });
$('binomChk').addEventListener('change', (e) => { state.binom = e.target.checked; update(); });
$('normalChk').addEventListener('change', (e) => { state.normal = e.target.checked; update(); });
reset();
new ResizeObserver(redraw).observe($('plane'));
new ResizeObserver(redraw).observe(board);
update();

// ---------- 授業の流れ ----------
window.Steps.init('binomial-normal', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n), p = Number(v.p);
    let changed = !!v.reset;
    if (v.n !== null && v.n !== '' && Number.isFinite(n) && n !== state.n) { state.n = Math.max(1, Math.min(30, Math.round(n))); changed = true; }
    if (v.p !== null && v.p !== '' && Number.isFinite(p) && p !== state.p) { state.p = Math.max(0.1, Math.min(0.9, p)); changed = true; }
    if (changed) { stopAll(); reset(); }
    state.binom = v.binom !== false;
    state.normal = !!v.normal;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

'use strict';

/*
 * プログラムで動きをシミュレーション（情報Ⅰ (3)）
 * オイラー法で放物運動を計算する。x ← x ＋ vx Δt、y ← y ＋ vy Δt、vy ← vy − g Δt、空気抵抗は速さに比例。
 */
const { $, canvas, chart, range, num, loop } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const G = 9.8;
const state = { v: 20, a: 45, dt: 0.5, k: 0, th: true, pts: [], cur: null, target: 40, t: 0, running: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function start() { const r = (state.a * Math.PI) / 180; state.cur = { x: 0, y: 0, vx: state.v * Math.cos(r), vy: state.v * Math.sin(r), t: 0 }; state.pts = [[0, 0]]; }
function step1() {
  const c = state.cur; if (!c) return false;
  const nx = c.x + c.vx * state.dt, ny = c.y + c.vy * state.dt;
  c.vx -= state.k * c.vx * state.dt; c.vy -= (G + state.k * c.vy) * state.dt; c.t += state.dt;
  if (ny < 0) { const f = c.y / (c.y - ny), lx = c.x + (nx - c.x) * f; c.x = lx; c.y = 0; state.pts.push([lx, 0]); state.cur = { ...c, done: true }; return false; }
  c.x = nx; c.y = ny; state.pts.push([nx, ny]); return true;
}
const thX = () => { const r = (state.a * Math.PI) / 180; return (state.v ** 2 * Math.sin(2 * r)) / G; };
function finish() { start(); while (step1()) { if (state.pts.length > 2000) break; } }
function draw() {
  const { ctx, W, H } = canvas(cv), xM = Math.max(60, thX() * 1.12, state.pts.length ? Math.max(...state.pts.map((p) => p[0])) * 1.08 : 0, state.target + 8), yM = Math.max(10, (state.v ** 2) / (2 * G) * 1.3);
  const r = (state.a * Math.PI) / 180, th = []; for (let i = 0; i <= 60; i++) { const t = ((2 * state.v * Math.sin(r)) / G) * (i / 60); th.push([state.v * Math.cos(r) * t, state.v * Math.sin(r) * t - 0.5 * G * t * t]); }
  const hidden = lesson.answer !== 'show';
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, xM], y: [0, yM], xLabel: 'きょり（m）', yLabel: '高さ（m）', padL: 40, series: [
    ...(state.th && !hidden ? [{ data: th, color: '#9aa5b1', dash: [5, 4], width: 2 }] : []),
    { data: state.pts, color: COLORS.main, dots: state.dt >= 0.1 ? 3.5 : 0 },
  ] });
  const tx = c.X(state.target); ctx.fillStyle = COLORS.red; ctx.fillRect(tx - 10, c.y0 - 6, 20, 6); ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(tx, c.y0); ctx.lineTo(tx, c.y0 - 26); ctx.stroke(); ctx.beginPath(); ctx.moveTo(tx, c.y0 - 26); ctx.lineTo(tx + 14, c.y0 - 20); ctx.lineTo(tx, c.y0 - 14); ctx.fill();
  ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('的', tx, c.y0 - 30);
}
const redraw = redrawer(draw);
function update() {
  for (const [k, r, v, f] of [['v', 'vR', 'vV', (x) => `${x} m/s`], ['a', 'aR', 'aV', (x) => `${x}°`], ['dt', 'dtR', 'dtV', (x) => `${x} 秒`], ['k', 'kR', 'kV', (x) => x]]) { $(r).value = state[k]; $(v).textContent = f(Number(state[k].toFixed(2))); }
  $('thChk').checked = state.th;
  const done = state.cur && state.cur.done, sim = done ? state.pts[state.pts.length - 1][0] : null, th = thX(), hidden = lesson.answer !== 'show';
  $('xSim').textContent = sim === null ? '—' : `${sim.toFixed(1)} m`;
  hideable($('xTh'), `${th.toFixed(1)} m`, hidden);
  hideable($('xErr'), sim === null ? '—' : state.k > 0 ? '（空気抵抗あり）' : `${Math.abs(sim - th).toFixed(1)} m（${((Math.abs(sim - th) / th) * 100).toFixed(1)}%）`, hidden);
  $('count').textContent = `${Math.max(0, state.pts.length - 1)} 回`;
  $('hit').textContent = done ? (Math.abs(sim - state.target) < 2 ? '命中！' : `的まで ${(sim - state.target).toFixed(1)} m`) : `的は ${state.target} m`;
  $('hit').className = `pill ${done && Math.abs(sim - state.target) < 2 ? 'ok' : ''}`;
  const d = state.dt, k = state.k;
  $('prog').innerHTML = [`x = 0, y = 0`, `vx = ${state.v} * cos(${state.a}), vy = ${state.v} * sin(${state.a})`, `dt = ${Number(d.toFixed(2))}`, 'y >= 0 の間,繰り返す:', '  x = x + vx * dt', '  y = y + vy * dt', k > 0 ? `  vx = vx - ${k} * vx * dt` : '  # vx はそのまま', k > 0 ? `  vy = vy - (9.8 + ${k} * vy) * dt` : '  vy = vy - 9.8 * dt', '  表示する(x, y)'].map((l) => `<span class="ln">${l}</span>`).join('');
  const c = state.cur;
  $('calc').innerHTML = c ? `今：t＝${fmt(c.t, 2)} 秒　x＝${fmt(c.x, 2)}　y＝${fmt(c.y, 2)}<br>vx＝${fmt(c.vx, 2)}　vy＝${fmt(c.vy, 2)}<br><span class="note">Δt の間は速さが一定だとみなすので、大きいとずれる。</span>` : '速さが少しずつ変わるのを、Δt ごとの小さな直線でつなぐ。';
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > Math.max(16, state.dt * 180)) { acc = 0; const go = step1(); update(); if (!go) { $('throwBtn').textContent = '▶ 投げる'; return false; } } return true; }; })());
$('throwBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('throwBtn').textContent = '▶ 投げる'; return; } start(); looper.start(); $('throwBtn').textContent = '⏸ 止める'; });
$('stepBtn').addEventListener('click', () => { if (!state.cur || state.cur.done) start(); step1(); update(); });
$('resetBtn').addEventListener('click', () => { looper.stop(); $('throwBtn').textContent = '▶ 投げる'; state.cur = null; state.pts = []; update(); });
let tgtSeed = 1;
$('targetBtn').addEventListener('click', () => { tgtSeed = (tgtSeed * 37 + 11) % 97; state.target = 15 + (tgtSeed % 60); update(); });
for (const [k, r] of [['v', 'vR'], ['a', 'aR'], ['dt', 'dtR'], ['k', 'kR']]) range(r, (v) => { state[k] = v; if (state.cur && !looper.running) finish(); update(); });
$('thChk').addEventListener('change', (e) => { state.th = e.target.checked; update(); });
new ResizeObserver(redraw).observe(cv);
finish(); update();
window.Steps.init('euler-sim', (v, { entered }) => {
  if (entered) {
    looper.stop();
    for (const k of ['v', 'a', 'dt', 'k', 'target']) if (num(v[k]) !== null) state[k] = num(v[k]);
    finish();
  }
  lesson.answer = v.answer;
  update();
});

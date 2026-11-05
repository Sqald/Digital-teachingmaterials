'use strict';

/*
 * 感染症の広がり（情報Ⅰ (3)）
 * 左：人が動きまわり、近くの人にうつる（個体ベースのモデル）。右：同じ条件を SIR の差分方程式でも計算して点線で重ねる。
 */
const { $, canvas, chart, range, rng, loop, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const N = 220, RAD = 0.035;
const state = { b: 35, d: 8, v: 0, m: 100, seed: 2, day: 0, hist: [], people: [], eq: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(2);
const CONTACT = 4 * 0.32 * N * Math.PI * RAD * RAD; // 1 日 4 回 × うつる確率 × 半径の中にいる人の平均（動きがよくまざるとき）
const beta = () => (state.b / 100) * CONTACT * (0.5 + 0.5 * (state.m / 100));
function reset() {
  R = rng(state.seed); state.day = 0; state.hist = [];
  state.people = Array.from({ length: N }, (_, i) => { const a = R() * 6.283, mv = R() < state.m / 100; return { x: R(), y: R(), vx: Math.cos(a) * 0.035, vy: Math.sin(a) * 0.035, mv, s: R() < state.v / 100 ? 2 : 0, t: 0 }; });
  for (let i = 0; i < 3; i++) { const p = state.people[R.int(N)]; p.s = 1; p.t = 0; }
  record(); computeEq();
}
function computeEq() {
  let S = 1 - state.v / 100 - 3 / N, I = 3 / N, Rc = state.v / 100; const out = []; const g = 1 / state.d, b = beta();
  for (let t = 0; t <= 200; t++) { out.push([t, S * N, I * N, Rc * N]); const dS = -b * S * I, dI = b * S * I - g * I; S += dS; I += dI; Rc += g * I - 0; Rc = 1 - S - I; }
  state.eq = out;
}
function record() { const c = [0, 0, 0]; state.people.forEach((p) => c[p.s]++); state.hist.push([state.day, c[0], c[1], c[2]]); }
function day() {
  const P = state.people, pInf = state.b / 100 * 0.32;
  for (let sub = 0; sub < 4; sub++) {
    for (const p of P) { if (!p.mv) continue; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; p.x = Math.min(1, Math.max(0, p.x)); p.y = Math.min(1, Math.max(0, p.y)); }
    for (const a of P) { if (a.s !== 1) continue; for (const b of P) if (b.s === 0 && Math.hypot(a.x - b.x, a.y - b.y) < RAD && R() < pInf) { b.s = 1; b.t = 0; } }
  }
  for (const p of P) if (p.s === 1) { p.t++; if (p.t >= state.d * (0.6 + R() * 0.8)) p.s = 2; }
  state.day++; record();
  return state.hist[state.hist.length - 1][2] > 0;
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = Math.min(W * 0.45, H - 8), hidden = lesson.answer !== 'show';
  ctx.fillStyle = '#f8f9fa'; ctx.fillRect(2, 4, S, S); ctx.strokeStyle = '#dfe3e8'; ctx.strokeRect(2, 4, S, S);
  const col = [COLORS.main, COLORS.red, COLORS.second];
  state.people.forEach((p) => { ctx.fillStyle = col[p.s]; ctx.beginPath(); ctx.arc(2 + p.x * S, 4 + p.y * S, p.s === 1 ? 4 : 3, 0, 7); ctx.fill(); });
  const tmax = Math.max(80, state.day + 5), lim = (arr, i) => arr.filter((e) => e[0] <= tmax).map((e) => [e[0], e[i]]);
  chart(ctx, { x: S + 12, y: 0, w: W - S - 14, h: H }, { x: [0, tmax], y: [0, N], xLabel: '日', yLabel: '人数', padL: 36, series: hidden ? [] : [
    { data: lim(state.eq, 2), color: '#e8a29a', dash: [4, 4], width: 1.6 }, { data: lim(state.eq, 1), color: '#9cc3e8', dash: [4, 4], width: 1.6 }, { data: lim(state.eq, 3), color: '#9ad0b4', dash: [4, 4], width: 1.6 },
    { data: state.hist.map((h) => [h[0], h[1]]), color: COLORS.main }, { data: state.hist.map((h) => [h[0], h[2]]), color: COLORS.red, width: 3 }, { data: state.hist.map((h) => [h[0], h[3]]), color: COLORS.second },
  ] });
}
const redraw = redrawer(draw);
function update() {
  for (const [k, r, v, f] of [['b', 'bR', 'bV', (x) => `${Math.round(x)}%`], ['d', 'dR', 'dV', (x) => `${x} 日`], ['v', 'vR', 'vV', (x) => `${Math.round(x)}%`], ['m', 'mR', 'mV', (x) => `${Math.round(x)}%`]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  const r0 = beta() * state.d, hidden = lesson.answer !== 'show', pk = Math.max(...state.hist.map((h) => h[2])), last = state.hist[state.hist.length - 1];
  $('r0').textContent = r0.toFixed(2);
  hideable($('peak'), `${pk} 人（${state.hist.find((h) => h[2] === pk)[0]} 日目）`, hidden);
  hideable($('total'), `${N - last[1] - Math.round((state.v / 100) * N)} 人`, hidden);
  $('herd').textContent = r0 > 1 ? `${Math.round((1 - 1 / r0) * 100)}%` : '必要なし';
  const eff = r0 * (1 - state.v / 100);
  $('calc').innerHTML = `R₀ ＝ うつす速さ β × 治るまでの日数 ＝ ${beta().toFixed(2)} × ${state.d} ＝ ${r0.toFixed(2)}<br>ワクチンをふくむと ${r0.toFixed(2)} × (1 − ${(state.v / 100).toFixed(2)}) ＝ <b>${eff.toFixed(2)}</b>　${eff > 1 ? '<span class="pill warn">広がる</span>' : '<span class="pill ok">おさまる</span>'}`;
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 110) { acc = 0; const go = day(); update(); if (!go && state.day > 5) { $('playBtn').textContent = '▶ 始める'; return false; } } return true; }; })());
$('playBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('playBtn').textContent = '▶ 始める'; } else { const l = state.hist[state.hist.length - 1]; if (l[2] === 0) reset(); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { looper.stop(); $('playBtn').textContent = '▶ 始める'; reset(); update(); });
$('seedBtn').addEventListener('click', () => { state.seed++; looper.stop(); $('playBtn').textContent = '▶ 始める'; reset(); update(); });
for (const [k, r] of [['b', 'bR'], ['d', 'dR'], ['v', 'vR'], ['m', 'mR']]) range(r, (v) => { state[k] = v; looper.stop(); $('playBtn').textContent = '▶ 始める'; reset(); update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), S = Math.min(r.width * 0.45, r.height - 8), x = (e.clientX - r.left - 2) / S, y = (e.clientY - r.top - 4) / S; let best = null, bd = 0.05; state.people.forEach((p) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }); if (best) { best.s = 1; best.t = 0; update(); } });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('epidemic-sir', (v, { entered }) => {
  if (entered) {
    looper.stop(); $('playBtn').textContent = '▶ 始める';
    for (const k of ['b', 'd', 'v', 'm', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]);
    reset();
  }
  lesson.answer = v.answer;
  update();
});

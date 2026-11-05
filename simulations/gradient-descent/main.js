'use strict';

/*
 * 勾配降下法（情報Ⅱ (3)）。y ＝ ax ＋ b を最小二乗で求める。誤差 E ＝ 平均 (ax ＋ b − y)²。
 * x は標準化してあるので、地図の等高線はきれいな楕円になる。
 */
const { $, canvas, chart, range, rng, num, loop } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const state = { pts: [], a: -3, b: 3.5, a0: -3, b0: 3.5, lr: 0.1, path: [], seed: 2, hist: [], opt: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen() { const R = rng(state.seed), s = 0.8 + R() * 1.5, c = -1 + R() * 2; state.pts = Array.from({ length: 30 }, () => { const x = -1.6 + R() * 3.2; return [x, s * x + c + R.normal() * 0.45]; }); const n = state.pts.length, mx = state.pts.reduce((p, q) => p + q[0], 0) / n, my = state.pts.reduce((p, q) => p + q[1], 0) / n; let sxy = 0, sxx = 0; state.pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }); const a = sxy / sxx; state.opt = [a, my - a * mx]; }
const E = (a, b) => state.pts.reduce((s, [x, y]) => s + (a * x + b - y) ** 2, 0) / state.pts.length;
const grad = (a, b) => { let ga = 0, gb = 0; state.pts.forEach(([x, y]) => { const d = a * x + b - y; ga += 2 * d * x; gb += 2 * d; }); return [ga / state.pts.length, gb / state.pts.length]; };
function reset() { state.a = state.a0; state.b = state.b0; state.path = [[state.a, state.b]]; state.hist = [E(state.a, state.b)]; }
function step() { const [ga, gb] = grad(state.a, state.b); state.a -= state.lr * ga; state.b -= state.lr * gb; if (Math.abs(state.a) > 1e6 || Math.abs(state.b) > 1e6) return false; state.path.push([state.a, state.b]); state.hist.push(E(state.a, state.b)); return true; }
const MAP = { a: [-4, 6], b: [-5, 5] };
function mapGeo(W, H) { const x0 = W * 0.52, w = W * 0.47, y0 = 18, h = H - 42; return { x0, y0, w, h, X: (a) => x0 + ((a - MAP.a[0]) / (MAP.a[1] - MAP.a[0])) * w, Y: (b) => y0 + (1 - (b - MAP.b[0]) / (MAP.b[1] - MAP.b[0])) * h }; }
function draw() {
  const { ctx, W, H } = canvas(cv), hidden = lesson.answer !== 'show';
  const inside = Math.abs(state.a) < 100 && Math.abs(state.b) < 100;
  chart(ctx, { x: 0, y: 0, w: W * 0.5, h: H }, { x: [-2, 2], xTicks: 1, y: [-5, 5], yTicks: 2, xLabel: 'x', yLabel: 'y', padL: 28, series: [{ data: state.pts, color: COLORS.main, noLine: true, dots: 3.2 }, ...(inside ? [{ data: [[-2, -2 * state.a + state.b], [2, 2 * state.a + state.b]], color: COLORS.warm, width: 2.5 }] : [])] });
  const g = mapGeo(W, H), N = 60, cw = g.w / N, ch = g.h / N; let mx = 0; const vals = [];
  for (let i = 0; i < N; i++) { vals[i] = []; for (let j = 0; j < N; j++) { const a = MAP.a[0] + ((i + 0.5) / N) * (MAP.a[1] - MAP.a[0]), b = MAP.b[0] + ((j + 0.5) / N) * (MAP.b[1] - MAP.b[0]), e = Math.log(1 + E(a, b)); vals[i][j] = e; mx = Math.max(mx, e); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = vals[i][j] / mx, band = Math.floor(k * 12) % 2; ctx.fillStyle = `hsl(${210 - k * 170},60%,${(92 - k * 42 - band * 3).toFixed(0)}%)`; ctx.fillRect(g.x0 + i * cw, g.y0 + (N - 1 - j) * ch, cw + 0.5, ch + 0.5); }
  ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(g.x0, g.y0, g.w, g.h);
  ctx.save(); ctx.beginPath(); ctx.rect(g.x0, g.y0, g.w, g.h); ctx.clip();
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.beginPath(); state.path.forEach(([a, b], i) => (i ? ctx.lineTo(g.X(a), g.Y(b)) : ctx.moveTo(g.X(a), g.Y(b)))); ctx.stroke(); ctx.lineWidth = 1;
  state.path.forEach(([a, b], i) => { ctx.fillStyle = i === state.path.length - 1 ? COLORS.warm : COLORS.ink; ctx.beginPath(); ctx.arc(g.X(a), g.Y(b), i === state.path.length - 1 ? 6 : 2.5, 0, 7); ctx.fill(); });
  if (!hidden) { ctx.strokeStyle = COLORS.second; ctx.lineWidth = 2.5; const x = g.X(state.opt[0]), y = g.Y(state.opt[1]); ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); ctx.lineWidth = 1; }
  ctx.restore();
  ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('傾き a →', g.x0 + g.w / 2, H - 8); ctx.textAlign = 'left'; ctx.fillText('誤差の地図（たて：切片 b）', g.x0, 12);
  const l = canvas($('lc')), hs = state.hist.map((v, i) => [i, Math.min(v, 1e6)]), xm = Math.max(20, hs.length), ym = Math.max(1, Math.min(60, Math.max(...hs.map((p) => p[1]))));
  chart(l.ctx, { x: 0, y: 0, w: l.W, h: l.H }, { x: [0, xm], y: [0, ym], xLabel: '歩数', yLabel: '誤差', padL: 34, series: [{ data: hs, color: COLORS.warm }] });
}
const redraw = redrawer(draw);
function update() {
  $('lrR').value = state.lr; $('lrV').textContent = state.lr.toFixed(2);
  const e = E(state.a, state.b), bestE = E(state.opt[0], state.opt[1]), [ga, gb] = grad(state.a, state.b), hidden = lesson.answer !== 'show', div = state.hist.length > 3 && e > state.hist[0] * 1.05 && e > state.hist[state.hist.length - 2];
  $('loss').textContent = e > 1e5 ? '∞ に近い' : e.toFixed(3); hideable($('best'), bestE.toFixed(3), hidden); $('steps').textContent = `${state.path.length - 1} 歩`;
  const closeE = e - bestE < 0.005;
  $('status').textContent = div ? '発散！' : closeE ? '谷底' : '下っている'; $('status').className = `v ${div ? 'bad' : closeE ? 'good' : ''}`;
  $('calc').innerHTML = `今：a ＝ ${fmt(state.a, 3)}，b ＝ ${fmt(state.b, 3)}<br>坂（勾配）：∂E/∂a ＝ ${fmt(ga, 3)}，∂E/∂b ＝ ${fmt(gb, 3)}<br>次：a ← ${fmt(state.a, 3)} − ${state.lr.toFixed(2)} × ${fmt(ga, 3)} ＝ <b>${fmt(state.a - state.lr * ga, 3)}</b>`;
  $('prog').innerHTML = [`eta = ${state.lr.toFixed(2)}`, `a = ${fmt(state.a0, 1)}, b = ${fmt(state.b0, 1)}`, 'n を 1 から 100 まで 1 ずつ増やしながら,繰り返す:', '  ga = 誤差を a で微分した値(a, b)', '  gb = 誤差を b で微分した値(a, b)', '  a = a - eta * ga', '  b = b - eta * gb'].map((l) => `<span class="ln">${l}</span>`).join('');
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 120) { acc = 0; const go = step(); update(); if (!go || state.path.length > 400) { $('playBtn').textContent = '▶ 自動'; return false; } } return true; }; })());
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 自動'; };
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { stop(); reset(); update(); });
$('seedBtn').addEventListener('click', () => { stop(); state.seed++; gen(); reset(); update(); });
range('lrR', (v) => { state.lr = v; update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), g = mapGeo(r.width, r.height), x = e.clientX - r.left, y = e.clientY - r.top; if (x < g.x0 || x > g.x0 + g.w || y < g.y0 || y > g.y0 + g.h) return; stop(); state.a0 = MAP.a[0] + ((x - g.x0) / g.w) * (MAP.a[1] - MAP.a[0]); state.b0 = MAP.b[0] + (1 - (y - g.y0) / g.h) * (MAP.b[1] - MAP.b[0]); reset(); update(); });
new ResizeObserver(redraw).observe(cv);
gen(); reset(); update();
window.Steps.init('gradient-descent', (v, { entered }) => {
  if (entered) { stop(); if (num(v.seed) !== null) { state.seed = num(v.seed); gen(); } if (num(v.lr)) state.lr = num(v.lr); reset(); if (num(v.steps)) for (let i = 0; i < num(v.steps); i++) if (!step()) break; }
  lesson.answer = v.answer;
  update();
});

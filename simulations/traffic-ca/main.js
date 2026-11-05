'use strict';

/*
 * 渋滞のシミュレーション（情報Ⅰ (3)）ナーゲル・シュレッケンバーグのモデル。L＝100 マスの環状の道路。
 * ① 加速 ② 前の車に合わせて減速 ③ 確率 p でさらに 1 減速 ④ 進む。
 */
const { $, canvas, chart, range, rng, loop, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const L = 100, ROWS = 180;
const state = { n: 25, v: 5, p: 20, seed: 8, cars: [], hist: [], t: 0, flow: 0, sweep: [] , brake: new Set() };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(8);
function reset() { R = rng(state.seed); const pos = R.shuffle(Array.from({ length: L }, (_, i) => i)).slice(0, state.n).sort((a, b) => a - b); state.cars = pos.map((x) => ({ x, v: 0 })); state.hist = []; state.t = 0; state.flow = 0; state.brake.clear(); }
function advance(cars, v, p, r, brake) {
  const n = cars.length; let moved = 0;
  const next = cars.map((c, i) => {
    const front = cars[(i + 1) % n], gap = n === 1 ? L - 1 : (front.x - c.x - 1 + L) % L;
    let s = Math.min(c.v + 1, v); s = Math.min(s, gap);
    if (s > 0 && r() < p) s--;
    if (brake && brake.has(i)) s = 0;
    return s;
  });
  next.forEach((s, i) => { cars[i].v = s; cars[i].x = (cars[i].x + s) % L; moved += s; });
  return moved;
}
function step() { const m = advance(state.cars, state.v, state.p / 100, R, state.brake); state.brake.clear(); state.t++; state.flow = state.flow * 0.95 + (m / L) * 0.05; const row = new Int8Array(L).fill(-1); state.cars.forEach((c) => { row[c.x] = c.v; }); state.hist.push(row); if (state.hist.length > ROWS) state.hist.shift(); }
function sweep() {
  const r = rng(77), out = [];
  for (let n = 2; n <= 90; n += 4) { const pos = r.shuffle(Array.from({ length: L }, (_, i) => i)).slice(0, n).sort((a, b) => a - b), cars = pos.map((x) => ({ x, v: 0 })); for (let i = 0; i < 200; i++) advance(cars, state.v, state.p / 100, r); let s = 0; for (let i = 0; i < 300; i++) s += advance(cars, state.v, state.p / 100, r); out.push([n / L, s / 300 / L]); }
  state.sweep = out;
}
const colorOf = (v) => (v === 0 ? '#d0402b' : `hsl(${25 + (v / state.v) * 185},75%,${45 + 5 * (v / state.v)}%)`);
function draw() {
  const { ctx, W, H } = canvas(cv), cw = W / L, roadH = Math.max(26, H * 0.09);
  ctx.fillStyle = '#eef1f4'; ctx.fillRect(0, 2, W, roadH);
  state.cars.forEach((c, i) => { ctx.fillStyle = colorOf(c.v); ctx.fillRect(c.x * cw + 0.4, 5, cw - 0.8, roadH - 6); });
  ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('→ 車の進む向き（道は輪になっている）', 4, roadH + 15);
  const top = roadH + 22, rh = (H - top) / ROWS;
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, top, W, H - top);
  state.hist.forEach((row, j) => { const y = top + (state.hist.length - 1 - j) * rh; for (let i = 0; i < L; i++) if (row[i] >= 0) { ctx.fillStyle = colorOf(row[i]); ctx.fillRect(i * cw, y, Math.max(1, cw), Math.max(1, rh + 0.4)); } });
  ctx.fillStyle = COLORS.soft; ctx.textAlign = 'right'; ctx.fillText('↓ 時間（下が過去）', W - 4, top + 12);
  drawFd();
}
function drawFd() {
  const { ctx, W, H } = canvas($('fd')), hidden = lesson.answer !== 'show', dens = state.n / L;
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 1], xTicks: 0.2, y: [0, 0.8], yTicks: 0.2, xLabel: '密度', yLabel: '流量', padL: 32, series: hidden ? [] : [{ data: state.sweep, color: COLORS.main, dots: 2.5 }] });
  ctx.strokeStyle = COLORS.warm; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(c.X(dens), c.y0); ctx.lineTo(c.X(dens), c.y1); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  $('nR').value = state.n; $('nV').textContent = `${state.n} 台`; $('vR').value = state.v; $('vV').textContent = state.v; $('pR').value = state.p; $('pV').textContent = `${state.p}%`;
  const avg = state.cars.reduce((a, c) => a + c.v, 0) / (state.cars.length || 1), stop = state.cars.filter((c) => c.v === 0).length, hidden = lesson.answer !== 'show';
  hideable($('avg'), `${avg.toFixed(2)} マス/歩`, hidden); hideable($('flow'), ((avg * state.n) / L).toFixed(3), hidden); hideable($('stop'), `${stop} 台`, hidden);
  $('dens').textContent = `${state.n}/${L} ＝ ${(state.n / L).toFixed(2)}`;
  $('prog').innerHTML = [`速さ = 最小(速さ + 1, ${state.v})`, '速さ = 最小(速さ, 前の車とのあき)', `もし 乱数() < ${(state.p / 100).toFixed(2)} ならば:`, '  速さ = 速さ - 1', '位置 = 位置 + 速さ'].map((l) => `<span class="ln">${l.replace(/</g, '&lt;')}</span>`).join('');
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 90) { acc = 0; step(); update(); } return true; }; })());
$('playBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('playBtn').textContent = '▶ 動かす'; } else { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('sweepBtn').addEventListener('click', () => { sweep(); update(); });
range('nR', (v) => { state.n = Math.round(v); reset(); update(); });
range('vR', (v) => { state.v = Math.round(v); reset(); sweep(); update(); });
range('pR', (v) => { state.p = Math.round(v); sweep(); update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * L; let best = -1, bd = 3; state.cars.forEach((c, i) => { const d = Math.abs(c.x + 0.5 - x); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { state.brake.add(best); state.cars[best].v = 0; update(); } });
new ResizeObserver(redraw).observe(cv);
reset(); sweep(); update();
window.Steps.init('traffic-ca', (v, { entered }) => {
  if (entered) {
    for (const k of ['n', 'v', 'p', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]);
    reset(); sweep();
    if (v.warm) for (let i = 0; i < 60; i++) step();
  }
  lesson.answer = v.answer;
  update();
});

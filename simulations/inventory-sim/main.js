'use strict';

/*
 * 在庫管理のシミュレーション（情報Ⅰ (3)）
 * 1 個売ると 100 円の利益、捨てると 60 円の損、売りのがすと信用の分 20 円の損（教材用の値）。
 * 売れる数は正規分布の乱数。日もちをこえたものは古い順に捨てる（先に仕入れたものから売る）。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const DAYS = 30, GAIN = 100, WASTE = 60, LOST = 20;
const state = { mode: 'hand', mu: 25, sd: 8, lead: 2, life: 5, s: 60, q: 60, seed: 4, sim: null, heat: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function newSim() { return { day: 0, lots: [{ n: 50, age: 0 }], pending: [], hist: [[0, 50, 0, 0]], profit: 0, out: 0, lost: 0, waste: 0, R: rng(state.seed * 13 + 1), sold: 0 }; }
function dayStep(sim, order) {
  if (order > 0) sim.pending.push({ n: order, at: sim.day + state.lead });
  sim.day++;
  for (const p of sim.pending) if (p.at <= sim.day) sim.lots.push({ n: p.n, age: 0 });
  sim.pending = sim.pending.filter((p) => p.at > sim.day);
  let want = Math.max(0, Math.round(state.mu + sim.R.normal() * state.sd));
  const dem = want;
  sim.lots.sort((a, b) => b.age - a.age);
  for (const l of sim.lots) { const x = Math.min(l.n, want); l.n -= x; want -= x; sim.sold += x; sim.profit += x * GAIN; }
  if (want > 0) { sim.out++; sim.lost += want; sim.profit -= want * LOST; }
  for (const l of sim.lots) l.age++;
  const old = sim.lots.filter((l) => l.age >= state.life).reduce((a, l) => a + l.n, 0);
  sim.waste += old; sim.profit -= old * WASTE;
  sim.lots = sim.lots.filter((l) => l.age < state.life && l.n > 0);
  const stock = sim.lots.reduce((a, l) => a + l.n, 0);
  sim.hist.push([sim.day, stock, dem, order]);
  sim.lastDem = dem; sim.lastOld = old;
  return stock;
}
const ruleOrder = (sim) => { const stock = sim.lots.reduce((a, l) => a + l.n, 0) + sim.pending.reduce((a, p) => a + p.n, 0); return stock < state.s ? state.q : 0; };
function runAuto() { const sim = newSim(); while (sim.day < DAYS) dayStep(sim, ruleOrder(sim)); return sim; }
function search() {
  const S = 15, Q = 15, out = [], save = [state.s, state.q, state.seed];
  let best = { p: -Infinity };
  for (let i = 0; i < S; i++) { const row = []; for (let j = 0; j < Q; j++) { state.s = i * 10; state.q = 5 + j * 10; let t = 0; for (let k = 0; k < 8; k++) { state.seed = 100 + k; t += runAuto().profit; } t /= 8; row.push(t); if (t > best.p) best = { p: t, s: state.s, q: state.q }; } out.push(row); }
  [state.s, state.q, state.seed] = save;
  state.heat = { grid: out, best };
}
function draw() {
  const { ctx, W, H } = canvas(cv);
  if (state.mode === 'search') {
    if (!state.heat) search();
    const g = state.heat.grid, all = g.flat(), lo = Math.min(...all), hi = Math.max(...all), L = 60, B = 40, T = 22, cw = (W - L - 20) / g[0].length, ch = (H - T - B) / g.length;
    g.forEach((row, i) => row.forEach((v, j) => { const k = (v - lo) / (hi - lo || 1); ctx.fillStyle = `hsl(${k * 130}, 70%, ${45 + 20 * (1 - k)}%)`; ctx.fillRect(L + j * cw, H - B - (i + 1) * ch, cw - 1, ch - 1); }));
    const b = state.heat.best, bx = L + ((b.q - 5) / 10 + 0.5) * cw, by = H - B - (b.s / 10 + 0.5) * ch; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2.5; ctx.strokeRect(bx - cw / 2, by - ch / 2, cw, ch); ctx.lineWidth = 1;
    const sx = L + ((state.q - 5) / 10 + 0.5) * cw, sy = H - B - (state.s / 10 + 0.5) * ch; ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, 7); ctx.fill();
    ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('発注量 →', L + (W - L) / 2, H - 8); for (let j = 0; j < g[0].length; j += 2) ctx.fillText(5 + j * 10, L + (j + 0.5) * cw, H - B + 14);
    ctx.textAlign = 'right'; for (let i = 0; i < g.length; i += 2) ctx.fillText(i * 10, L - 5, H - B - (i + 0.5) * ch + 4); ctx.save(); ctx.translate(14, H / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('発注点 →', 0, 0); ctx.restore();
    ctx.textAlign = 'left'; ctx.fillText('緑ほど利益が大きい（太枠が最大、黒丸が今のルール）', L, 14);
    return;
  }
  const sim = state.sim, hs = sim.hist, ym = Math.max(100, ...hs.map((h) => h[1])) * 1.1;
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, DAYS], y: [0, ym], xLabel: '日', yLabel: '在庫（個）', padL: 40, series: [
    ...(state.mode === 'auto' ? [{ data: [[0, state.s], [DAYS, state.s]], color: COLORS.warm, dash: [5, 4], width: 1.5 }] : []),
    { data: hs.map((h) => [h[0], h[2]]), color: '#bfc7cf', width: 1.5 },
    { data: hs.map((h) => [h[0], h[1]]), color: COLORS.main, dots: 3 },
  ] });
}
const redraw = redrawer(draw);
function update() {
  for (const [k, r, v, f] of [['mu', 'muR', 'muV', (x) => `${x} 個`], ['sd', 'sdR', 'sdV', (x) => `±${x}`], ['lead', 'leadR', 'leadV', (x) => `${x} 日`], ['life', 'lifeR', 'lifeV', (x) => `${x} 日`], ['s', 'sR', 'sV', (x) => `${x} 個`], ['q', 'qR', 'qV', (x) => `${x} 個`]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  $('handRow').hidden = state.mode !== 'hand'; $('rulePanel').hidden = state.mode === 'hand';
  const sim = state.sim, hidden = lesson.answer !== 'show';
  $('dayPill').textContent = `${sim.day} / ${DAYS} 日目`;
  $('todayNote').textContent = sim.day ? `きのうは ${sim.lastDem} 個売れそうだった。在庫 ${sim.hist[sim.hist.length - 1][1]} 個（届く予定 ${sim.pending.reduce((a, p) => a + p.n, 0)} 個）` : `在庫 50 個で開店。注文は ${state.lead} 日後に届く。`;
  $('nextBtn').disabled = sim.day >= DAYS;
  hideable($('profit'), `${sim.profit.toLocaleString('ja-JP')} 円`, hidden && state.mode !== 'hand');
  $('out').textContent = `${sim.out} 日`; $('lost').textContent = `${sim.lost} 個`; $('waste').textContent = `${sim.waste} 個`;
  $('prog').innerHTML = ['在庫 = いまある数 ＋ 届く予定の数', `もし 在庫 < ${state.s} ならば:`, `  ${state.q} 個 注文する`].map((l) => `<span class="ln">${l.replace(/</g, '&lt;')}</span>`).join('');
  const b = state.heat?.best;
  $('calc').innerHTML = `1 個売れる ＋${GAIN} 円／捨てる −${WASTE} 円／売りのがす −${LOST} 円${state.mode === 'search' && b ? `<br>さがした結果：発注点 ${b.s}・発注量 ${b.q} で平均 ${Math.round(b.p).toLocaleString('ja-JP')} 円` : ''}`;
  redraw();
}
function restart() { state.heat = null; if (state.mode === 'hand') state.sim = newSim(); else state.sim = runAuto(); update(); }
$('nextBtn').addEventListener('click', () => { const n = Math.max(0, Math.round(Number($('orderIn').value) || 0)); dayStep(state.sim, n); update(); });
$('newBtn').addEventListener('click', restart);
$('seedBtn').addEventListener('click', () => { state.seed++; restart(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; restart(); });
for (const [k, r] of [['mu', 'muR'], ['sd', 'sdR'], ['lead', 'leadR'], ['life', 'lifeR'], ['s', 'sR'], ['q', 'qR']]) range(r, (v) => { state[k] = Math.round(v); restart(); });
new ResizeObserver(redraw).observe(cv);
restart();
window.Steps.init('inventory-sim', (v, { entered }) => {
  if (entered) {
    for (const k of ['mu', 'sd', 'lead', 'life', 's', 'q', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]);
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    restart();
  }
  lesson.answer = v.answer;
  update();
});

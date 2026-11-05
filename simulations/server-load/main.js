'use strict';

/*
 * アクセス集中とサーバの負荷（情報Ⅱ (4)）。ランダムに来るリクエストを、行列を持つ複数のサーバで処理する離散シミュレーション。
 * 理論曲線は M/M/c 待ち行列モデル（アーラン C の式）。1 画面の時間 ＝ 1 シミュレーション時間ではなく少し速く進めている。
 */
const { $, canvas, chart, range, rng, loop, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { l: 30, c: 3, s: 100, h: 0, b: 100, t: 0, q: [], busy: [], spike: 0, err: 0, done: 0, hist: [], rtSum: 0, rtN: 0, recent: [], dots: [] };
const cv = $('cv');
let R = rng(6);
const exp = (mean) => -Math.log(1 - R()) * mean;
function reset() { state.t = 0; state.q = []; state.busy = new Array(state.c).fill(null); state.err = 0; state.done = 0; state.hist = []; state.recent = []; state.spike = 0; state.freeAt = []; R = rng(6); next = 0; }
let next = 0;
function advance(dt) {
  state.t += dt;
  if (state.busy.length !== state.c) { state.busy = Array.from({ length: state.c }, (_, i) => state.busy[i] || null); }
  const rate = state.l * (state.t < state.spike ? 5 : 1);
  while (next <= state.t) {
    if (R() < state.h / 100) { state.recent.push(5); state.done++; }
    else if (state.q.length >= state.b) state.err++;
    else state.q.push({ at: next, id: R() });
    next += exp(1 / rate);
  }
  // 刻み幅によらず正しい時刻で計算する（前の処理が終わった瞬間から次を始める）
  for (let i = 0; i < state.c; i++) { let free = state.freeAt[i] || 0; for (;;) { const b = state.busy[i]; if (b && b.end <= state.t) { state.recent.push((b.end - b.at) * 1000); state.done++; free = b.end; state.busy[i] = null; } if (state.busy[i] || !state.q.length) break; const job = state.q.shift(); state.busy[i] = { at: job.at, end: Math.max(job.at, free) + exp(state.s / 1000) }; } state.freeAt[i] = free; }
  if (state.recent.length > 400) state.recent = state.recent.slice(-400);
  if (Math.floor(state.t * 2) !== Math.floor((state.t - dt) * 2)) { const m = state.recent.slice(-60), av = m.length ? m.reduce((a, b) => a + b, 0) / m.length : 0; state.hist.push([state.t, av, state.q.length]); if (state.hist.length > 240) state.hist.shift(); }
}
const erlangC = (c, a) => { if (a >= c) return 1; let s = 1, t = 1; for (let k = 1; k < c; k++) { t *= a / k; s += t; } const last = (t * a) / c; const q = (last * c) / (c - a); return q / (s + q); };
const effL = () => state.l * (1 - state.h / 100);
function theory(l) { const lam = l * (1 - state.h / 100), mu = 1000 / state.s, a = lam / mu; if (a >= state.c) return Infinity; const W = erlangC(state.c, a) / (state.c * mu - lam) + 1 / mu; return (W * 1000 * (1 - state.h / 100)) + 5 * (state.h / 100); }
function draw() {
  const { ctx, W, H } = canvas(cv), srvX = W * 0.62, qx = W * 0.5, top = 20, sh = Math.min(26, (H * 0.55 - 20) / Math.max(1, state.c));
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('行列', qx - 60, 14); ctx.fillText('サーバ', srvX + 45, 14);
  state.busy.forEach((b, i) => { const y = top + i * sh; ctx.fillStyle = b ? COLORS.warm : '#e7f5ee'; ctx.strokeStyle = COLORS.ink; ctx.beginPath(); ctx.roundRect(srvX, y, 90, sh - 4, 4); ctx.fill(); ctx.stroke(); });
  const qN = state.q.length, full = Math.min(1, qN / state.b); ctx.fillStyle = '#eef1f4'; ctx.fillRect(40, H * 0.2, qx - 50, 26); ctx.fillStyle = full > 0.8 ? COLORS.red : COLORS.main; ctx.fillRect(qx - 10 - (qx - 50) * full, H * 0.2, (qx - 50) * full, 26); ctx.strokeStyle = COLORS.soft; ctx.strokeRect(40, H * 0.2, qx - 50, 26); ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.fillText(`${qN} 件 / 上限 ${state.b}`, (40 + qx - 10) / 2, H * 0.2 + 42);
  if (state.t < state.spike) { ctx.fillStyle = COLORS.red; ctx.font = `700 15px ${FONT}`; ctx.fillText('アクセス殺到中！', (40 + qx - 10) / 2, H * 0.14); }
  const hs = state.hist, tmax = Math.max(60, state.t), t0 = Math.max(0, tmax - 60), ym = Math.max(500, ...hs.filter((p) => p[0] >= t0).map((p) => p[1])) * 1.1;
  chart(ctx, { x: 0, y: H * 0.55, w: W, h: H * 0.45 }, { x: [t0, tmax], y: [0, ym], xLabel: '時間（秒）', yLabel: '応答時間（ms）', padL: 50, series: [{ data: hs.filter((p) => p[0] >= t0), color: COLORS.red }] });
  const t = canvas($('th')), pts = []; let lim = 0; for (let l = 1; l <= 400; l += 1) { const v = theory(l); if (!Number.isFinite(v)) break; pts.push([l, Math.min(5000, v)]); lim = l; } if (pts.length) pts.push([lim + 0.1, 5000]);
  const q = chart(t.ctx, { x: 0, y: 0, w: t.W, h: t.H }, { x: [0, Math.max(100, Math.min(400, lim * 1.2))], y: [0, Math.min(3000, Math.max(state.s * 8, 500))], xLabel: '1 秒のアクセス', yLabel: '応答時間（ms）', padL: 44, series: [{ data: pts, color: COLORS.main }] });
  t.ctx.strokeStyle = COLORS.warm; t.ctx.setLineDash([4, 3]); t.ctx.beginPath(); t.ctx.moveTo(q.X(state.l), q.y0); t.ctx.lineTo(q.X(state.l), q.y1); t.ctx.stroke(); t.ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  for (const [k, r, v, f] of [['l', 'lR', 'lV', (x) => `${x} 件`], ['c', 'cR', 'cV', (x) => `${x} 台`], ['s', 'sR', 'sV', (x) => `${x} ms`], ['h', 'hR', 'hV', (x) => `${x}%`], ['b', 'bR', 'bV', (x) => `${x} 件`]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  const m = state.recent.slice(-60), av = m.length ? m.reduce((a, b) => a + b, 0) / m.length : 0;
  $('rt').textContent = `${Math.round(av)} ms`; $('q').textContent = `${state.q.length} 件`; $('err').textContent = `${state.err} 件`;
  const rho = (effL() * state.s) / 1000 / state.c; $('rho').textContent = `${Math.round(rho * 100)}%`; $('rho').className = `v ${rho >= 1 ? 'bad' : rho > 0.8 ? '' : 'good'}`;
  const th = theory(state.l);
  $('calc').innerHTML = `使用率 ＝ 実際の処理数 ${effL().toFixed(1)} 件/秒 × ${state.s / 1000} 秒 ÷ ${state.c} 台 ＝ <b>${rho.toFixed(2)}</b><br>応答時間の理論値：${Number.isFinite(th) ? `${Math.round(th)} ms` : '<span class="pill warn">処理が追いつかない（どんどん長くなる）</span>'}`;
  redraw();
}
const looper = loop((dt) => { for (let i = 0; i < 3; i++) advance(dt / 1000 / 3); update(); return true; });
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 動かす'; };
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('spikeBtn').addEventListener('click', () => { state.spike = state.t + 30; if (!looper.running) { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
for (const [k, r] of [['l', 'lR'], ['c', 'cR'], ['s', 'sR'], ['h', 'hR'], ['b', 'bR']]) range(r, (v) => { state[k] = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('server-load', (v, { entered }) => {
  if (entered) { stop(); for (const k of ['l', 'c', 's', 'h', 'b']) if (num(v[k]) !== null) state[k] = num(v[k]); reset(); update(); }
});

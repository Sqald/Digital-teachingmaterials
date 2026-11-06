'use strict';

/*
 * CDN とキャッシュ（応用情報 ネットワーク）。1000 個のコンテンツへのアクセス（Zipf 分布）を LRU のキャッシュに本当に流してヒット率を数える。遅れの数値は説明用。
 */
const { $, canvas, range, rng, chart, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const { box, arrow } = window.Net;
const N = 1000, NEAR = 15;
const state = { size: 20, z: 1, ttl: 1000, far: 150, on: true, reset: 0, cache: new Map(), t: 0, hit: 0, org: 0, stale: 0, ver: new Array(N).fill(0), recent: [], curve: null };
const cv = $('cv'), gr = $('gr');
let R = rng(9), cdf = [];
function buildCdf(z) { const w = Array.from({ length: N }, (_, i) => 1 / (i + 1) ** z), s = w.reduce((a, b) => a + b, 0); let c = 0; return w.map((v) => (c += v / s)); }
const pickItem = (c, r) => { let a = 0, b = N - 1; const u = r(); while (a < b) { const m = (a + b) >> 1; if (c[m] < u) a = m + 1; else b = m; } return a; };
function reset() { R = rng(9); Object.assign(state, { cache: new Map(), t: 0, hit: 0, org: 0, stale: 0, ver: new Array(N).fill(0), recent: [] }); cdf = buildCdf(state.z); }
function access() {
  const i = pickItem(cdf, R); state.t++;
  const size = state.on ? state.size : 0, e = state.cache.get(i);
  let hit = false;
  if (e && state.t - e.at <= state.ttl && size > 0) { hit = true; state.hit++; if (e.ver !== state.ver[i]) state.stale++; state.cache.delete(i); state.cache.set(i, e); }
  else { state.org++; if (e) state.cache.delete(i); if (size > 0) { state.cache.set(i, { at: state.t, ver: state.ver[i] }); while (state.cache.size > size) state.cache.delete(state.cache.keys().next().value); } }
  state.recent.push({ i, hit, a: state.t }); if (state.recent.length > 14) state.recent.shift();
}
// 大きさを変えて、同じ流れをすばやく試す
function curve() {
  const c = buildCdf(state.z), pts = []; for (const size of [0, 1, 2, 5, 10, 20, 30, 50, 75, 100]) { const r = rng(21), m = new Map(); let hit = 0, tot = 0; for (let k = 0; k < 8000; k++) { const i = pickItem(c, r), e = m.get(i); tot++; if (e !== undefined && k - e <= state.ttl && size > 0) { hit++; m.delete(i); m.set(i, e); } else { if (e !== undefined) m.delete(i); if (size > 0) { m.set(i, k); while (m.size > size) m.delete(m.keys().next().value); } } } pts.push([size, (hit / tot) * 100]); } return pts;
}
function draw() {
  const { ctx, W, H } = canvas(cv);
  box(ctx, W * 0.36, 6, W * 0.28, 36, `本体のサーバ（遠い）\n遅れ ${Math.round(state.far)} ms`, { fill: '#fbd7c3', stroke: '#e2703a', size: 11 });
  const ey = H * 0.42, eh = H * 0.28, on = state.on, last = state.recent[state.recent.length - 1];
  if (on) { box(ctx, 10, ey, W - 20, eh, '', { fill: '#eef8f2', stroke: '#23885b' }); ctx.fillStyle = '#23885b'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`近くの置き場（${state.cache.size}／${state.size} 個）古い→新しい`, 18, ey + 3); const items = [...state.cache.keys()], max = Math.min(items.length, 30), cw = (W - 40) / Math.max(30, 1); items.slice(-max).forEach((it, k) => { const hi = last && last.i === it, stale = state.cache.get(it).ver !== state.ver[it]; box(ctx, 20 + k * cw, ey + 18, cw - 2, eh - 24, String(it + 1), { fill: stale ? '#f6b8a0' : hi ? '#fff0b3' : '#fff', stroke: '#7cc8a0', size: 9, bold: false, r: 2 }); }); }
  if (last) arrow(ctx, W * 0.5, H * 0.87, last.hit && on ? W * 0.5 : W * 0.5, last.hit && on ? ey + eh + 2 : 44, { color: last.hit && on ? '#23885b' : COLORS.warm, width: last.hit && on ? 3 : 2.2, label: last.hit && on ? 'ヒット！' : '本体まで' });
  ctx.fillStyle = COLORS.ink; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`利用者（置き場まで ${NEAR} ms）`, W * 0.5, H - 5);
}
function drawCurve() { const { ctx, W, H } = canvas(gr); if (!state.curve) state.curve = curve(); chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 100], y: [0, 100], xLabel: '置き場の大きさ（全部で 1000 個のうち）', yLabel: 'ヒット率（%）', xTicks: 10, yTicks: 25, series: [{ data: state.curve, color: COLORS.main, dots: 3 }, { data: [[state.size, state.curve.reduce((b, p) => (Math.abs(p[0] - state.size) < Math.abs(b[0] - state.size) ? p : b), state.curve[0])[1]]], color: COLORS.warm, dots: 6, noLine: true }] }); }
const redraw = redrawer(() => { draw(); drawCurve(); });
let acc = 0;
const lp = loop((dt) => { acc += dt; while (acc > 60) { acc -= 60; access(); } update(); });
function update() {
  const t = state.t, h = t ? state.hit / t : 0, avg = NEAR + (1 - h) * state.far;
  $('sizeR').value = state.size; $('sizeV').textContent = `${state.size} 個`; $('zR').value = state.z; $('zV').textContent = state.z.toFixed(2); $('ttlR').value = state.ttl; $('ttlV').textContent = `${state.ttl} 回`; $('fR').value = state.far; $('fV').textContent = `${Math.round(state.far)} ms`;
  $('sHit').textContent = t ? `${(h * 100).toFixed(1)}%` : '—'; $('sAvg').textContent = t ? `${avg.toFixed(0)} ms` : '—'; $('sOrg').textContent = t ? `${state.org.toLocaleString()} 回` : '—'; $('sStale').textContent = `${state.stale} 回`;
  $('calc').innerHTML = `平均 ＝ ${NEAR} ＋ (1 − ヒット率) × ${Math.round(state.far)}<br>＝ ${NEAR} ＋ ${(1 - h).toFixed(3)} × ${Math.round(state.far)} ＝ <b>${avg.toFixed(1)} ms</b>`;
  $('msg').innerHTML = !state.on ? '置き場なし：全部のアクセスが遠くの本体まで行く。本体の負荷も大きい。' : state.stale ? '更新前の古い内容を見た人がいる。有効期間を短くするとどうなる？' : '上位の人気のものが置き場に残っている。大きさと集中のしかたを変えよう。';
  $('runBtn').textContent = lp.running ? '⏸ 止める' : '▶ アクセスを流す';
  redraw();
}
const changed = () => { reset(); state.curve = null; update(); };
$('runBtn').addEventListener('click', () => { if (lp.running) lp.stop(); else lp.start(); update(); });
$('fastBtn').addEventListener('click', () => { for (let i = 0; i < 10000; i++) access(); update(); });
$('updBtn').addEventListener('click', () => { state.ver[0]++; state.stale = 0; update(); });
$('resetBtn').addEventListener('click', changed);
$('onChk').addEventListener('change', (e) => { state.on = e.target.checked; reset(); update(); });
range('sizeR', (v) => { state.size = Math.round(v); reset(); update(); });
range('zR', (v) => { state.z = v; changed(); });
range('ttlR', (v) => { state.ttl = Math.round(v); changed(); });
range('fR', (v) => { state.far = v; update(); });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('cdn-cache', (v, { entered }) => {
  if (entered) { lp.stop(); if (num(v.size) !== null) state.size = Math.max(0, Math.round(num(v.size))); if (num(v.z) !== null) state.z = num(v.z); if (num(v.ttl) !== null) state.ttl = Math.max(1, Math.round(num(v.ttl))); if (v.on) { state.on = v.on === 'on'; $('onChk').checked = state.on; } state.curve = null; reset(); }
  update();
});

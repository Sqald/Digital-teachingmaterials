'use strict';

/*
 * TCP の輻輳制御（応用情報 ネットワーク）。古典的な TCP Reno の規則で 1 往復ごとに窓を計算する。もう 1 本の通信を足すと、同じ限界を AIMD で分け合う。
 */
const { $, canvas, range, chart, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { cap: 40, ss0: 32, flows: [], hist: [], t: 0, two: false, msg: '', sent: 0, capUsed: 0, lastLoss: null };
const lesson = {};
const cv = $('cv');
const mk = (ss, w = 1) => ({ w, ss, h: [] });
function reset() { state.flows = [mk(state.ss0)]; if (state.two) state.flows.push(mk(state.ss0, 1)); state.t = 0; state.msg = ''; state.sent = 0; state.capUsed = 0; state.lastLoss = null; state.flows.forEach((f) => f.h.push([0, f.w])); }
function grow(f) { f.w = f.w < f.ss ? Math.min(f.w * 2, Math.max(f.ss, f.w + 1)) : f.w + 1; }
const halve = (f) => { f.ss = Math.max(2, Math.floor(f.w / 2)); f.w = f.ss; };
const timeout = (f) => { f.ss = Math.max(2, Math.floor(f.w / 2)); f.w = 1; };
function step() {
  const tot = state.flows.reduce((s, f) => s + f.w, 0);
  state.t++; state.sent += Math.min(tot, state.cap); state.capUsed += state.cap;
  if (tot > state.cap) { state.flows.forEach((f, i) => { if (state.flows.length === 1 || (i === 0 ? state.t % 2 === 0 || f.w >= state.flows[1].w : f.w > state.flows[0].w || state.t % 2 === 1)) halve(f); else grow(f); }); state.lastLoss = state.t; state.msg = `${state.t} 往復目：限界（${state.cap}）を超えてパケットが失われた → 半分へ。`; }
  else { state.flows.forEach(grow); if (state.lastLoss !== state.t) state.msg = state.flows[0].w <= state.flows[0].ss ? 'スロースタート：1 往復で 2 倍に増やしている。' : '輻輳回避：1 往復で 1 ずつ増やしている。'; }
  state.flows.forEach((f) => f.h.push([state.t, f.w])); if (state.t > 400) { state.flows.forEach((f) => f.h.shift()); }
}
function draw() {
  const { ctx, W, H } = canvas(cv), span = 70, xa = Math.max(0, state.t - span), yMax = Math.max(state.cap * 1.35, ...state.flows.map((f) => f.w * 1.1), 8);
  const series = state.flows.map((f, i) => ({ data: f.h.filter((p) => p[0] >= xa), color: i ? COLORS.warm : COLORS.main }));
  series.push({ data: [[xa, state.cap], [Math.max(xa + span, state.t), state.cap]], color: '#b4471a', dash: [6, 4], width: 1.5 });
  if (state.flows.length === 2) { const a = state.flows[0].h, b = state.flows[1].h, sum = a.map((p, i) => [p[0], p[1] + (b[i] ? b[i][1] : 0)]).filter((p) => p[0] >= xa); series.push({ data: sum, color: '#7c8894', width: 1.2, dash: [2, 3] }); }
  const g = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [xa, Math.max(xa + span, state.t)], y: [0, yMax], xLabel: '時間（往復の回数）', yLabel: '送る量（窓：パケット）', series });
  ctx.fillStyle = '#b4471a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('道の限界', g.x1 - 2, g.Y(state.cap) - 2);
}
const redraw = redrawer(draw);
let acc = 0;
const lp = loop((dt) => { acc += dt; if (acc > 220) { acc = 0; step(); update(); } });
function update() {
  $('capR').value = state.cap; $('capV').textContent = state.cap; $('ssR').value = state.ss0; $('ssV').textContent = state.ss0;
  const f = state.flows[0]; $('sW').textContent = state.flows.map((x) => x.w).join(' ＋ '); $('sS').textContent = state.flows.map((x) => x.ss).join('・');
  $('sU').textContent = state.capUsed ? `${((state.sent / state.capUsed) * 100).toFixed(0)}%` : '—';
  $('phase').textContent = f.w < f.ss ? '今：スロースタート（倍々に増やす）' : '今：輻輳回避（1 ずつ増やす）';
  $('msg').textContent = state.msg || '「動かす」を押そう。窓はどのように変わる？ 限界を超えると？';
  $('runBtn').textContent = lp.running ? '⏸ 止める' : '▶ 動かす';
  redraw();
}
$('runBtn').addEventListener('click', () => { if (lp.running) lp.stop(); else lp.start(); update(); });
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('resetBtn').addEventListener('click', () => { lp.stop(); reset(); update(); });
$('lossBtn').addEventListener('click', () => { const f = state.flows[0], w0 = f.w; halve(f); state.msg = `重複 ACK で消失に気づいた：しきい値 ＝ ${w0} ÷ 2 ＝ ${f.ss}、窓も ${f.w} へ。`; f.h.push([state.t, f.w]); update(); });
$('timeoutBtn').addEventListener('click', () => { const f = state.flows[0], w0 = f.w; timeout(f); state.msg = `タイムアウト：しきい値 ＝ ${w0} ÷ 2 ＝ ${f.ss}、窓は 1 からやりなおし。`; f.h.push([state.t, f.w]); update(); });
$('twoChk').addEventListener('change', (e) => { state.two = e.target.checked; reset(); update(); });
range('capR', (v) => { state.cap = Math.round(v); update(); });
range('ssR', (v) => { state.ss0 = Math.round(v); reset(); update(); });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('tcp-congestion', (v, { entered }) => {
  if (entered) { lp.stop(); if (num(v.cap) !== null) state.cap = Math.round(num(v.cap)); if (num(v.ss) !== null) state.ss0 = Math.round(num(v.ss)); if (v.two) { state.two = v.two === 'on'; $('twoChk').checked = state.two; } reset(); const n = num(v.run); if (n) for (let i = 0; i < n; i++) step(); }
  update();
});

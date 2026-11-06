'use strict';

/*
 * スライディングウィンドウ（応用情報 ネットワーク）。パケットの送信と ACK を時間で進めるシミュレーションと、スループット＝min(窓×MSS÷RTT, 回線) の式を比べる。1 パケットは 1500 バイトとする。
 */
const { $, canvas, seg, range, chart, loop, num } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const MSS = 1500 * 8; // ビット
const state = { w: 4, rtt: 100, b: 10, sp: 1, t: 0, base: 0, next: 0, flying: [], acks: [], busy: 0, done: 0, hist: [] };
const lesson = { answer: 'show' };
const cv = $('cv'), gr = $('gr');
const sendTime = () => MSS / (state.b * 1e6) * 1000; // ミリ秒
const theory = (w = state.w) => Math.min((w * MSS) / (state.rtt / 1000) / 1e6, state.b);
const bdp = () => (state.b * 1e6 * (state.rtt / 1000)) / MSS;
function reset() { Object.assign(state, { t: 0, base: 0, next: 0, flying: [], acks: [], busy: 0, done: 0, hist: [] }); }
// 時間を dt ミリ秒進める（1 ms より小さい刻み）
function advance(dt) {
  const end = state.t + dt;
  while (state.t < end) {
    const h = Math.min(0.25, end - state.t); state.t += h;
    state.flying = state.flying.filter((p) => { if (p.at + state.rtt / 2 <= state.t) { state.acks.push({ n: p.n, at: state.t }); return false; } return true; });
    state.acks = state.acks.filter((a) => { if (a.at + state.rtt / 2 <= state.t) { state.base = Math.max(state.base, a.n + 1); state.done = state.base; return false; } return true; });
    if (state.busy <= state.t && state.next < state.base + state.w) { const st = sendTime(); state.flying.push({ n: state.next, at: state.t + st }); state.next++; state.busy = state.t + st; }
  }
}
const measured = () => (state.t > 0 ? (state.done * MSS) / (state.t / 1000) / 1e6 : 0);
function draw() {
  const { ctx, W, H } = canvas(cv), cell = Math.max(14, Math.min(26, W / 34)), top = 22, lane = H * 0.42, laneH = H * 0.36, n = Math.floor((W - 20) / cell), first = Math.max(0, state.base - Math.floor(n / 4)), x = (i) => 10 + (i - first) * cell;
  for (let i = first; i < first + n; i++) { ctx.fillStyle = i < state.base ? '#d5efe2' : i < state.next ? '#fff0b3' : '#f4f5f7'; ctx.strokeStyle = '#9aa5b1'; ctx.fillRect(x(i), top, cell, cell + 4); ctx.strokeRect(x(i), top, cell, cell + 4); }
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.strokeRect(x(state.base) - 1, top - 4, Math.min(state.w, n) * cell + 2, cell + 12); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`緑：ACK が返った　黄：送ったが ACK 待ち　オレンジの枠：窓（${state.w} 個）`, 10, top - 6 + 1 > 12 ? top - 6 : 12);
  const L = 44, Rr = W - 44; ctx.fillStyle = '#f6f9fc'; ctx.fillRect(L, lane, Rr - L, laneH); ctx.strokeStyle = '#9aa5b1'; ctx.strokeRect(L, lane, Rr - L, laneH); ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('送', 24, lane + laneH / 2); ctx.fillText('受', W - 24, lane + laneH / 2);
  ctx.beginPath(); ctx.strokeStyle = '#d3dae1'; ctx.moveTo(L, lane + laneH / 2); ctx.lineTo(Rr, lane + laneH / 2); ctx.stroke();
  state.flying.forEach((p) => { const f = Math.max(0, Math.min(1, (state.t - p.at) / (state.rtt / 2))); ctx.fillStyle = '#e8b400'; ctx.fillRect(L + f * (Rr - L) - 6, lane + laneH * 0.14, 12, laneH * 0.22); });
  state.acks.forEach((a) => { const f = Math.max(0, Math.min(1, (state.t - a.at) / (state.rtt / 2))); ctx.fillStyle = '#23885b'; ctx.beginPath(); ctx.arc(Rr - f * (Rr - L), lane + laneH * 0.76, 5, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('上：データ → 　下：← ACK', W / 2, lane + laneH + 5);
}
function drawGraph() {
  const { ctx, W, H } = canvas(gr), max = Math.max(state.b * 1.15, 1), data = []; for (let w = 1; w <= 32; w++) data.push([w, theory(w)]);
  const hide = lesson.answer !== 'show';
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [1, 32], y: [0, max], xLabel: '窓の大きさ（パケット）', yLabel: '速さ（Mbps）', xTicks: 4, series: hide ? [] : [{ data, color: COLORS.main }, { data: [[state.w, theory()]], color: COLORS.warm, dots: 6, noLine: true }] });
}
const redraw = redrawer(() => { draw(); drawGraph(); });
const lp = loop((dt) => { advance(dt * state.sp * 0.5); update(); });
function update() {
  $('wR').value = state.w; $('wV').textContent = `${state.w} 個`; $('rR').value = state.rtt; $('rV').textContent = `${Math.round(state.rtt)} ms`; $('bR').value = state.b; $('bV').textContent = `${state.b} Mbps`;
  const rate = (state.w * MSS) / (state.rtt / 1000) / 1e6, th = theory(), hide = lesson.answer !== 'show', B = bdp();
  hideable($('calc'), `窓の量 ＝ ${state.w} × 1500 B × 8 ＝ ${(state.w * MSS).toLocaleString()} ビット<br>窓 ÷ 往復 ＝ ${(state.w * MSS).toLocaleString()} ÷ ${(state.rtt / 1000).toFixed(3)} 秒 ＝ ${rate.toFixed(2)} Mbps<br>回線 ${state.b} Mbps とくらべて小さいほう ＝ <b>${th.toFixed(2)} Mbps</b><br>ちょうどよい窓 ＝ 回線 × 往復 ＝ ${B.toFixed(1)} 個ぶん`, hide);
  $('sDone').textContent = `${state.done} 個`; $('sMeas').textContent = state.t > 500 ? `${measured().toFixed(2)} Mbps` : '—';
  $('msg').innerHTML = rate >= state.b ? '回線がいっぱい。これ以上窓を大きくしても速くならない。' : `窓が小さくて、回線の ${((rate / state.b) * 100).toFixed(0)}% しか使えていない。`;
  $('runBtn').textContent = lp.running ? '⏸ 止める' : '▶ 送る';
  redraw();
}
const changed = () => { reset(); update(); };
$('runBtn').addEventListener('click', () => { if (lp.running) lp.stop(); else lp.start(); update(); });
$('resetBtn').addEventListener('click', changed);
seg('spSeg', (v) => { state.sp = Number(v); });
range('wR', (v) => { state.w = Math.max(1, Math.round(v)); changed(); });
range('rR', (v) => { state.rtt = Math.max(1, v); changed(); });
range('bR', (v) => { state.b = Math.max(1, v); changed(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('sliding-window', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { lp.stop(); if (num(v.w) !== null) state.w = Math.max(1, Math.round(num(v.w))); if (num(v.rtt) !== null) state.rtt = Math.max(1, num(v.rtt)); if (num(v.b) !== null) state.b = Math.max(1, num(v.b)); reset(); }
  update();
});

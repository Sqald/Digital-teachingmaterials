'use strict';

/*
 * ニューラルネットワーク（情報Ⅱ (3)）。ニューロン 1 個、または入力 2 → かくれ 2 → 出力 1 の小さなネットワーク。
 * 誤差は 2 乗誤差で、勾配は微分の式で計算する（本物の誤差逆伝播）。
 */
const { $, canvas, seg, range, rng, num, loop } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const DATA = [[0, 0], [0, 1], [1, 0], [1, 1]];
const GOALS = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], XOR: [0, 1, 1, 0] };
const sig = (x) => 1 / (1 + Math.exp(-x));
const state = { net: 'one', goal: 'AND', w: [1, 1, -0.5], W: [], lr: 1, epoch: 0, seed: 3, lossH: [] };
const lesson = { answer: 'show' };
function randomize() { const R = rng(state.seed++); state.w = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]; state.W = Array.from({ length: 9 }, () => R() * 4 - 2); state.epoch = 0; state.lossH = []; }
function fwd(x, y) {
  if (state.net === 'one') { const [a, b, c] = state.w, s = a * x + b * y + c; return { out: sig(s), s }; }
  const W = state.W, h1 = sig(W[0] * x + W[1] * y + W[2]), h2 = sig(W[3] * x + W[4] * y + W[5]), s = W[6] * h1 + W[7] * h2 + W[8]; return { out: sig(s), h1, h2, s };
}
const lossOf = () => DATA.reduce((a, [x, y], i) => a + (fwd(x, y).out - GOALS[state.goal][i]) ** 2, 0) / 4;
function trainStep() {
  const T = GOALS[state.goal], lr = state.lr;
  if (state.net === 'one') { const g = [0, 0, 0]; DATA.forEach(([x, y], i) => { const o = fwd(x, y).out, d = 2 * (o - T[i]) * o * (1 - o); g[0] += d * x; g[1] += d * y; g[2] += d; }); state.w = state.w.map((v, i) => v - (lr * g[i]) / 4); }
  else { const g = new Array(9).fill(0), W = state.W; DATA.forEach(([x, y], i) => { const f = fwd(x, y), o = f.out, d = 2 * (o - T[i]) * o * (1 - o); g[6] += d * f.h1; g[7] += d * f.h2; g[8] += d; const d1 = d * W[6] * f.h1 * (1 - f.h1), d2 = d * W[7] * f.h2 * (1 - f.h2); g[0] += d1 * x; g[1] += d1 * y; g[2] += d1; g[3] += d2 * x; g[4] += d2 * y; g[5] += d2; }); state.W = state.W.map((v, i) => v - (lr * g[i]) / 4); }
  state.epoch++; if (state.epoch % 20 === 0) state.lossH.push(lossOf());
}
function drawNet() {
  const { ctx, W, H } = canvas($('net')), two = state.net === 'two', px = [W * 0.14, W * 0.5, W * 0.86];
  const inp = [[px[0], H * 0.28], [px[0], H * 0.72]], out = [px[2], H * 0.5], hid = [[px[1], H * 0.25], [px[1], H * 0.75]];
  const edge = (a, b, w) => { ctx.strokeStyle = w >= 0 ? COLORS.main : COLORS.red; ctx.lineWidth = Math.min(8, 0.6 + Math.abs(w) * 0.9); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(fmt(w, 1), a[0] * 0.65 + b[0] * 0.35, a[1] * 0.65 + b[1] * 0.35 - 5); };
  const node = (p, t) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], 19, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, p[0], p[1]); ctx.textBaseline = 'alphabetic'; };
  if (!two) { edge(inp[0], out, state.w[0]); edge(inp[1], out, state.w[1]); node(out, `b=${fmt(state.w[2], 1)}`); }
  else { const w = state.W; edge(inp[0], hid[0], w[0]); edge(inp[1], hid[0], w[1]); edge(inp[0], hid[1], w[3]); edge(inp[1], hid[1], w[4]); edge(hid[0], out, w[6]); edge(hid[1], out, w[7]); node(hid[0], fmt(w[2], 1)); node(hid[1], fmt(w[5], 1)); node(out, fmt(w[8], 1)); }
  node(inp[0], 'A'); node(inp[1], 'B');
  ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('青：正の重み　赤：負の重み　円の中：バイアス', 4, H - 5);
}
function drawMap() {
  const { ctx, W, H } = canvas($('map')), S = Math.min(W, H) - 24, x0 = (W - S) / 2, y0 = 4, N = 44, s = S / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const o = fwd((i + 0.5) / N, 1 - (j + 0.5) / N).out; ctx.fillStyle = `rgb(${Math.round(226 * o + 220 * (1 - o))},${Math.round(112 * o + 235 * (1 - o))},${Math.round(58 * o + 250 * (1 - o))})`; ctx.fillRect(x0 + i * s, y0 + j * s, s + 0.5, s + 0.5); }
  DATA.forEach(([x, y], i) => { const t = GOALS[state.goal][i]; ctx.fillStyle = t ? COLORS.warm : COLORS.main; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x0 + (x * 0.86 + 0.07) * S, y0 + (1 - (y * 0.86 + 0.07)) * S, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; });
  ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('A → （たて：B）橙に近いほど出力が 1', W / 2, H - 5);
}
const redraw = redrawer(() => { drawNet(); drawMap(); });
function renderSliders() {
  const box = $('sliders'), names = state.net === 'one' ? ['A の重み', 'B の重み', 'バイアス'] : ['A→上', 'B→上', '上の b', 'A→下', 'B→下', '下の b', '上→出', '下→出', '出の b'], arr = state.net === 'one' ? state.w : state.W;
  box.innerHTML = names.map((n, i) => `<div class="slider"><span class="name">${n}</span><input type="range" id="w${i}" min="-10" max="10" step="0.1" data-snap="0,1,-1" aria-label="${n}"><span class="val" id="wv${i}"></span></div>`).join('');
  names.forEach((_, i) => $(`w${i}`).addEventListener('input', (e) => { (state.net === 'one' ? state.w : state.W)[i] = Number(e.target.value); update(); }));
}
function update() {
  const arr = state.net === 'one' ? state.w : state.W, hidden = lesson.answer !== 'show';
  arr.forEach((v, i) => { const el = $(`w${i}`); if (el && document.activeElement !== el) el.value = v; if ($(`wv${i}`)) $(`wv${i}`).textContent = fmt(v, 2); });
  $('lrR').value = state.lr; $('lrV').textContent = state.lr.toFixed(2);
  const T = GOALS[state.goal];
  $('tt').innerHTML = `<tr><th>A</th><th>B</th><th>正解（${state.goal}）</th><th>出力</th><th>合っている？</th></tr>${DATA.map(([x, y], i) => { const o = fwd(x, y).out, ok = (o >= 0.5 ? 1 : 0) === T[i]; return `<tr><td>${x}</td><td>${y}</td><td>${T[i]}</td><td>${hidden ? '？' : o.toFixed(3)}</td><td class="${hidden ? '' : ok ? 'good' : 'bad'}">${hidden ? '？' : ok ? '○' : '×'}</td></tr>`; }).join('')}`;
  $('epoch').textContent = `学習 ${state.epoch} 回`; $('loss').textContent = `誤差 ${lossOf().toFixed(4)}`;
  const [x, y] = [1, 1], f = fwd(x, y);
  $('calc').innerHTML = state.net === 'one' ? `A＝1, B＝1 のとき<br>${fmt(state.w[0], 2)}×1 ＋ ${fmt(state.w[1], 2)}×1 ＋ (${fmt(state.w[2], 2)}) ＝ ${fmt(f.s, 2)}<br>シグモイド(${fmt(f.s, 2)}) ＝ <b>${f.out.toFixed(3)}</b>` : `A＝1, B＝1 のとき<br>上 ${f.h1.toFixed(2)}・下 ${f.h2.toFixed(2)} → 出力 <b>${f.out.toFixed(3)}</b>`;
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 30) { acc = 0; for (let i = 0; i < 12; i++) trainStep(); update(); if (state.epoch > 20000 || lossOf() < 0.002) { $('trainBtn').textContent = '▶ 学習する'; return false; } } return true; }; })());
$('trainBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('trainBtn').textContent = '▶ 学習する'; } else { looper.start(); $('trainBtn').textContent = '⏸ 止める'; } });
$('randBtn').addEventListener('click', () => { randomize(); update(); });
const setNet = seg('netSeg', (v) => { state.net = v; looper.stop(); $('trainBtn').textContent = '▶ 学習する'; state.epoch = 0; renderSliders(); update(); });
const setGoal = seg('goalSeg', (v) => { state.goal = v; state.epoch = 0; update(); });
range('lrR', (v) => { state.lr = v; update(); });
new ResizeObserver(redraw).observe($('net')); new ResizeObserver(redraw).observe($('map'));
randomize(); state.w = [1, 1, -0.5]; renderSliders(); update();
window.Steps.init('neural-network', (v, { entered }) => {
  if (entered) {
    looper.stop(); $('trainBtn').textContent = '▶ 学習する';
    if (num(v.seed) !== null) state.seed = num(v.seed);
    if (v.net) { state.net = v.net; setNet(v.net); state.epoch = 0; renderSliders(); }
    if (v.goal) { state.goal = v.goal; setGoal(v.goal); }
    if (v.random) randomize();
    if (num(v.lr)) state.lr = num(v.lr);
  }
  lesson.answer = v.answer;
  update();
});

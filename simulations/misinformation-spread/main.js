'use strict';

/*
 * デマの広がり方（情報Ⅰ (1)）
 * 種から人のつながり（人気者がいる：優先的選択、みんな同じくらい：ランダム）を作り、1 日ごとに
 * デマを信じた人が友だちへ確率 p で伝える。指定した日から、信頼できる発信者（友だちが多い 3 人）が訂正を出し、
 * 訂正を見た人は確率 q で伝え、もうデマを広げない。
 */
const { $, canvas, rng, range, seg, loop, num, chart } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const N = 90;
const state = { p: 20, d: 6, q: 30, net: 'hub', seed: 3, day: 0, src: null };
const lesson = { answer: 'show' };
let nodes = [], edges = [], status = [], history = [], fixedOnce = false;
const cv = $('cv');
function build() {
  const r = rng(state.seed * 97 + (state.net === 'hub' ? 1 : 2));
  const adj = Array.from({ length: N }, () => new Set());
  const add = (a, b) => { if (a !== b) { adj[a].add(b); adj[b].add(a); } };
  if (state.net === 'hub') {
    const bag = [0, 1, 2]; add(0, 1); add(1, 2); add(0, 2);
    for (let i = 3; i < N; i++) { for (let k = 0; k < 2; k++) { const t = bag[r.int(bag.length)]; add(i, t); bag.push(t, i); } }
  } else {
    for (let i = 0; i < N; i++) { add(i, (i + 1) % N); }
    for (let e = 0; e < N; e++) add(r.int(N), r.int(N));
  }
  // ばねで配置する
  nodes = Array.from({ length: N }, (_, i) => ({ x: 0.5 + 0.45 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / N), y: 0.5 + 0.45 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / N), deg: adj[i].size, adj: [...adj[i]] }));
  for (let it = 0; it < 240; it++) {
    const f = nodes.map(() => [0, 0]);
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, d2 = dx * dx + dy * dy + 1e-4, k = 0.00005 / d2; f[a][0] += dx * k; f[a][1] += dy * k; f[b][0] -= dx * k; f[b][1] -= dy * k; }
    for (let a = 0; a < N; a++) for (const b of nodes[a].adj) { f[a][0] += (nodes[b].x - nodes[a].x) * 0.018; f[a][1] += (nodes[b].y - nodes[a].y) * 0.018; }
    for (let a = 0; a < N; a++) { nodes[a].x = Math.min(0.97, Math.max(0.03, nodes[a].x + Math.max(-0.02, Math.min(0.02, f[a][0] + (0.5 - nodes[a].x) * 0.012)))); nodes[a].y = Math.min(0.96, Math.max(0.04, nodes[a].y + Math.max(-0.02, Math.min(0.02, f[a][1] + (0.5 - nodes[a].y) * 0.012)))); }
  }
  edges = []; adj.forEach((s, a) => s.forEach((b) => { if (a < b) edges.push([a, b]); }));
}
// 0: 知らない 1: デマを信じて広げる 2: 訂正を知っている（もう広げない。デマを見たことがある場合は seen も立つ）
let seen = [], R = rng(1);
function reset(src = state.src) { state.src = src; state.day = 0; status = new Array(N).fill(0); seen = new Array(N).fill(false); R = rng(state.seed + 11); fixedOnce = false; if (src !== null) { status[src] = 1; seen[src] = true; } history = [[0, src === null ? 0 : 1, 0]]; }
function advance() {
  if (state.src === null) return false;
  const next = status.slice(), p = state.p / 100, q = state.q / 100;
  if (state.day + 1 >= state.d && !fixedOnce) { fixedOnce = true; [...nodes.keys()].sort((a, b) => nodes[b].deg - nodes[a].deg).filter((i) => i !== state.src).slice(0, 3).forEach((i) => { next[i] = 2; }); }
  for (let i = 0; i < N; i++) for (const j of nodes[i].adj) {
    if (status[i] === 1 && status[j] === 0 && next[j] === 0 && R() < p) { next[j] = 1; seen[j] = true; }
    if (status[i] === 2 && status[j] !== 2 && R() < q) next[j] = 2;
  }
  const changed = next.some((v, i) => v !== status[i]);
  status = next; state.day++;
  history.push([state.day, seen.filter(Boolean).length, status.filter((v) => v === 2).length]);
  return changed || !fixedOnce;
}
const pos = (n, W, H) => [n.x * (W * 0.62 - 20) + 10, n.y * (H - 20) + 10];
function draw() {
  const { ctx, W, H } = canvas(cv);
  ctx.strokeStyle = '#dfe3e8'; ctx.lineWidth = 1;
  for (const [a, b] of edges) { const [x1, y1] = pos(nodes[a], W, H), [x2, y2] = pos(nodes[b], W, H); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  nodes.forEach((n, i) => { const [x, y] = pos(n, W, H), r = 3.5 + Math.sqrt(n.deg) * 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = status[i] === 1 ? COLORS.red : status[i] === 2 ? COLORS.second : '#cfd5db'; ctx.fill(); if (i === state.src) { ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ink; ctx.stroke(); ctx.lineWidth = 1; } });
  const days = Math.max(25, state.day + 1);
  const box = { x: W * 0.63, y: 6, w: W * 0.36, h: H - 12 };
  if (lesson.answer === 'show') chart(ctx, box, { x: [0, days], y: [0, N], xLabel: '日', yLabel: '人', padL: 34, series: [{ data: history.map((h) => [h[0], h[1]]), color: COLORS.red }, { data: history.map((h) => [h[0], h[2]]), color: COLORS.second }] });
  else { chart(ctx, box, { x: [0, days], y: [0, N], xLabel: '日', yLabel: '人（予想しよう）', padL: 34, series: [] }); }
  if (state.src === null) { ctx.fillStyle = COLORS.ink; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('最初に流す人を押してみよう', W * 0.31, 24); }
}
const redraw = redrawer(draw);
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 280) { acc = 0; const go = advance(); update(); if (!go || state.day > 80) { $('playBtn').textContent = '▶ 広げる'; return false; } } return true; }; })());
function update() {
  $('pR').value = state.p; $('pV').textContent = `${Math.round(state.p)}%`;
  $('dR').value = state.d; $('dV').textContent = `${state.d} 日目`;
  $('qR').value = state.q; $('qV').textContent = `${Math.round(state.q)}%`;
  const avgDeg = nodes.reduce((s, n) => s + n.deg, 0) / N, hidden = lesson.answer !== 'show';
  const s = seen.filter(Boolean).length, f = status.filter((v) => v === 2).length;
  hideable($('reach'), `${s} / ${N} 人`, hidden); hideable($('fix'), `${f} 人`, hidden);
  $('day').textContent = `${state.day} 日`;
  const r0 = avgDeg * state.p / 100;
  $('r0').innerHTML = `友だちの数の平均 ${avgDeg.toFixed(1)} 人 × 共有する確率 ${Math.round(state.p)}% ＝ <b>${r0.toFixed(2)}</b> 人<br><span class="note">1 人が 1 日に広げる人数の目安。${r0 > 1 ? '1 より大きいので一気に広がりやすい。' : r0 > 0.3 ? '1 より小さくても、数日続くと広がることがある。' : 'ほとんど広がらない。'}</span>`;
  redraw();
}
const pickAt = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 18; nodes.forEach((n, i) => { const [a, b] = pos(n, r.width, r.height), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = i; } }); return best; };
cv.addEventListener('click', (e) => { const i = pickAt(e); if (i === null) return; looper.stop(); $('playBtn').textContent = '▶ 広げる'; reset(i); update(); });
$('playBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('playBtn').textContent = '▶ 広げる'; } else { if (state.src === null) reset(nodes.reduce((b, n, i) => (n.deg > nodes[b].deg ? i : b), 0)); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('stepBtn').addEventListener('click', () => { if (state.src === null) return; advance(); update(); });
$('resetBtn').addEventListener('click', () => { looper.stop(); $('playBtn').textContent = '▶ 広げる'; reset(); update(); });
$('seedBtn').addEventListener('click', () => { state.seed++; build(); reset(null); update(); });
const setNet = seg('netSeg', (v) => { state.net = v; looper.stop(); build(); reset(null); update(); });
range('pR', (v) => { state.p = v; update(); });
range('dR', (v) => { state.d = v; update(); });
range('qR', (v) => { state.q = v; update(); });
new ResizeObserver(redraw).observe(cv);
build(); reset(null); update();
window.Steps.init('misinformation-spread', (v, { entered }) => {
  if (entered) {
    looper.stop(); $('playBtn').textContent = '▶ 広げる';
    if (num(v.seed) !== null) state.seed = num(v.seed);
    if (v.net) { state.net = v.net; setNet(v.net); }
    build();
    if (num(v.p) !== null) state.p = num(v.p);
    if (num(v.d) !== null) state.d = num(v.d);
    if (num(v.q) !== null) state.q = num(v.q);
    reset(v.start === 'hub' ? nodes.reduce((b, n, i) => (n.deg > nodes[b].deg ? i : b), 0) : v.start === 'edge' ? nodes.reduce((b, n, i) => (n.deg < nodes[b].deg ? i : b), 0) : null);
  }
  lesson.answer = v.answer;
  update();
});

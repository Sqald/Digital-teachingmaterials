'use strict';

/*
 * お絵かきの塗りつぶし（フラッドフィル）。40×30 のマスで、キュー（幅優先）かスタック（深さ優先）、4 近傍か 8 近傍で、同じ色のマスを本当に広げて塗る。塗った順番を色の明るさで示し、入れ物の最大の大きさを数える。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const GW = 40, GH = 30;
const state = { ord: 'queue', nb: 4, tool: 'fill', grid: null, order: null, shown: 0, sp: 10, maxQ: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function picture() {
  const g = new Uint8Array(GW * GH), set = (x, y) => { if (x >= 0 && y >= 0 && x < GW && y < GH) g[y * GW + x] = 1; };
  for (let x = 4; x <= 20; x++) { set(x, 12); set(x, 26); } for (let y = 12; y <= 26; y++) { set(4, y); set(20, y); }
  for (let k = 0; k <= 8; k++) { set(4 + k, 12 - k); set(20 - k, 12 - k); }
  for (let k = 0; k < 7; k++) { set(26 + k, 6 + k); set(26 + k, 7 + k); } for (let k = 0; k < 7; k++) { set(38 - k, 6 + k); set(38 - k, 7 + k); }
  for (let x = 26; x <= 38; x++) { set(x, 22); } for (let k = 0; k <= 9; k++) { set(26 + Math.round(k * 0.6), 22 - k); set(38 - Math.round(k * 0.6), 22 - k); }
  // ななめの線だけでかこった円（8 近傍だともれる）
  for (let a = 0; a < 64; a++) { const t = (a / 64) * 2 * Math.PI; set(Math.round(31 + 5 * Math.cos(t)), Math.round(14 + 5 * Math.sin(t))); }
  return g;
}
function fill(sx, sy) {
  const g = state.grid, start = sy * GW + sx, col = g[start], seen = new Uint8Array(GW * GH), order = []; let box = [start], maxQ = 1; seen[start] = 1;
  const nbs = state.nb === 4 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let head = 0;
  while (state.ord === 'queue' ? head < box.length : box.length) {
    const c = state.ord === 'queue' ? box[head++] : box.pop(); order.push(c); const x = c % GW, y = Math.floor(c / GW);
    nbs.forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return; const k = ny * GW + nx; if (seen[k] || g[k] !== col) return; seen[k] = 1; box.push(k); });
    maxQ = Math.max(maxQ, state.ord === 'queue' ? box.length - head : box.length);
  }
  state.order = order; state.maxQ = maxQ; state.shown = 0; render(); anim.start();
}
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / GW, H / GH), ox = (W - GW * s) / 2, oy = (H - GH * s) / 2; view = { s, ox, oy };
  ctx.fillStyle = '#fff'; ctx.fillRect(ox, oy, GW * s, GH * s);
  if (state.order) { const n = state.order.length; for (let i = 0; i < Math.min(state.shown, n); i++) { const c = state.order[i], t = i / Math.max(1, n - 1); ctx.fillStyle = `hsl(${45 - 30 * t},95%,${60 - 20 * t}%)`; ctx.fillRect(ox + (c % GW) * s, oy + Math.floor(c / GW) * s, s + 0.5, s + 0.5); } }
  for (let i = 0; i < GW * GH; i++) if (state.grid[i]) { ctx.fillStyle = '#1f2933'; ctx.fillRect(ox + (i % GW) * s, oy + Math.floor(i / GW) * s, s + 0.5, s + 0.5); }
  ctx.strokeStyle = '#eef0f2'; ctx.lineWidth = 0.5; for (let x = 0; x <= GW; x++) { ctx.beginPath(); ctx.moveTo(ox + x * s, oy); ctx.lineTo(ox + x * s, oy + GH * s); ctx.stroke(); } for (let y = 0; y <= GH; y++) { ctx.beginPath(); ctx.moveTo(ox, oy + y * s); ctx.lineTo(ox + GW * s, oy + y * s); ctx.stroke(); } ctx.lineWidth = 1;
}
const redraw = redrawer(draw);
const anim = loop(() => { if (!state.order) return false; state.shown += state.sp; render(); if (state.shown >= state.order.length) return false; });
function render() {
  const hide = lesson.answer !== 'show';
  $('spR').value = state.sp; $('spV').textContent = state.sp;
  $('sN').textContent = state.order ? (hide ? '？' : `${state.order.length} マス`) : '—'; $('sM').textContent = state.order ? (hide ? '？' : `${state.maxQ} 個`) : '—';
  $('calc').innerHTML = !state.order ? 'バケツで絵のどこかを押そう。' : hide ? '予想してから開こう。' : `${state.ord === 'queue' ? 'キュー（先に入れた順に取り出す）' : 'スタック（あとに入れた順に取り出す）'}、${state.nb === 4 ? '上下左右' : 'ななめもふくむ 8 方向'}のとなり<br>塗ったマス ${state.order.length} 個、入れ物にたまった最大 ${state.maxQ} 個<br><span class="note">明るい黄色ほど先に塗った所</span>`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { if (!view) return; const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - view.ox) / view.s), y = Math.floor((e.clientY - r.top - view.oy) / view.s); if (x < 0 || y < 0 || x >= GW || y >= GH) return; if (state.tool === 'pen') { state.grid[y * GW + x] ^= 1; state.order = null; render(); } else fill(x, y); });
const setOrd = seg('ordSeg', (v) => { state.ord = v; render(); });
const setNb = seg('nbSeg', (v) => { state.nb = Number(v); render(); });
seg('toolSeg', (v) => { state.tool = v; });
$('clrBtn').addEventListener('click', () => { state.order = null; render(); });
$('resetBtn').addEventListener('click', () => { state.grid = picture(); state.order = null; render(); });
$('spR').addEventListener('input', (e) => { state.sp = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
state.grid = picture(); render();
window.Steps.init('flood-fill', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.ord) { state.ord = v.ord; setOrd(v.ord); } if (v.nb) { state.nb = Number(v.nb); setNb(v.nb); } if (v.reset) state.grid = picture(); state.order = null; if (v.at) { const m = String(v.at).match(/(\d+)\D+(\d+)/); if (m) { fill(Math.min(GW - 1, Number(m[1])), Math.min(GH - 1, Number(m[2]))); state.shown = state.order.length; } } }
  render();
});

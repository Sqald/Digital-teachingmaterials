'use strict';

/*
 * 検索の順位のきまり方（情報Ⅰ (4)・情報Ⅱ）。PageRank をくり返しの計算（べき乗法）で求める。ランダムウォークでも確かめられる。ページは架空。
 */
const { $, canvas, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const EX = {
  small: { n: [['学校', 0.2, 0.3], ['部活', 0.5, 0.15], ['図書室', 0.8, 0.3], ['ブログ', 0.3, 0.8], ['時間割', 0.7, 0.8]], e: [[0, 1], [0, 2], [1, 0], [2, 0], [3, 0], [3, 1], [4, 0], [4, 2]] },
  hub: { n: [['人気店', 0.5, 0.5], ['A', 0.15, 0.2], ['B', 0.85, 0.2], ['C', 0.15, 0.8], ['D', 0.85, 0.8], ['E', 0.5, 0.1]], e: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [0, 5]] },
  farm: { n: [['ふつうの店', 0.2, 0.3], ['友人', 0.2, 0.8], ['客', 0.45, 0.2], ['ねらう店', 0.75, 0.5], ['にせ 1', 0.92, 0.15], ['にせ 2', 0.95, 0.5], ['にせ 3', 0.92, 0.85]], e: [[1, 0], [2, 0], [0, 1], [4, 3], [5, 3], [6, 3], [3, 4], [3, 5], [3, 6]] },
  cycle: { n: [['1', 0.5, 0.15], ['2', 0.85, 0.5], ['3', 0.5, 0.85], ['4', 0.15, 0.5]], e: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  blank: { n: [['A', 0.3, 0.5], ['B', 0.7, 0.5]], e: [] },
};
const state = { nodes: [], edges: [], d: 0.85, r: [], iter: 0, tool: 'link', from: null, walkers: [], visits: [], total: 0, drag: null, ex: 'small', seed: 2 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(2);
function load(k) { state.ex = k; $('exSel').value = k; const e = EX[k]; state.nodes = e.n.map(([n, x, y]) => ({ n, x, y })); state.edges = e.e.map((q) => q.slice()); resetCalc(); solve(); }
function resetCalc() { const n = state.nodes.length; state.r = new Array(n).fill(n ? 1 / n : 0); state.iter = 0; state.visits = new Array(n).fill(0); state.total = 0; state.walkers = []; }
function iterate() { const n = state.nodes.length, out = state.nodes.map((_, i) => state.edges.filter((e) => e[0] === i).map((e) => e[1])), nx = new Array(n).fill((1 - state.d) / (n || 1)); let dang = 0; state.r.forEach((v, i) => { if (!out[i].length) dang += v; else out[i].forEach((j) => { nx[j] += (state.d * v) / out[i].length; }); }); nx.forEach((_, i) => { nx[i] += (state.d * dang) / n; }); state.r = nx; state.iter++; }
function solve() { for (let i = 0; i < 100; i++) iterate(); }
const rad = (i) => 16 + Math.sqrt(state.r[i] || 0) * 55;
function draw() {
  const { ctx, W, H } = canvas(cv), X = (d) => d.x * W, Y = (d) => d.y * H;
  state.edges.forEach(([a, b]) => { const A = state.nodes[a], B = state.nodes[b]; if (!A || !B) return; const dx = X(B) - X(A), dy = Y(B) - Y(A), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy * 4, ny = ux * 4, x1 = X(A) + ux * rad(a) + nx, y1 = Y(A) + uy * rad(a) + ny, x2 = X(B) - ux * (rad(b) + 3) + nx, y2 = Y(B) - uy * (rad(b) + 3) + ny; ctx.strokeStyle = '#5b6672'; ctx.fillStyle = '#5b6672'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - ux * 9 - uy * 4, y2 - uy * 9 + ux * 4); ctx.lineTo(x2 - ux * 9 + uy * 4, y2 - uy * 9 - ux * 4); ctx.fill(); ctx.lineWidth = 1; });
  const order = state.r.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  state.nodes.forEach((d, i) => { const rr = rad(i), top = order[0] && order[0][1] === i, sel = state.from === i; ctx.fillStyle = top && lesson.answer === 'show' ? '#fbd7c3' : '#e3effb'; ctx.strokeStyle = sel ? COLORS.warm : COLORS.main; ctx.lineWidth = sel ? 3.5 : 1.5; ctx.beginPath(); ctx.arc(X(d), Y(d), rr, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.n, X(d), Y(d) - (lesson.answer === 'show' ? 6 : 0)); if (lesson.answer === 'show') { ctx.font = `11px ${FONT}`; ctx.fillText(`${(state.r[i] * 100).toFixed(1)}%`, X(d), Y(d) + 8); } });
  state.walkers.forEach((w) => { const a = state.nodes[w.a], b = state.nodes[w.b]; if (!a || !b) return; const x = X(a) + (X(b) - X(a)) * w.t, y = Y(a) + (Y(b) - Y(a)) * w.t; ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); });
}
const redraw = redrawer(draw);
function update() {
  $('dR').value = state.d; $('dV').textContent = state.d.toFixed(2); $('iter').textContent = `計算 ${state.iter} 回`;
  const hidden = lesson.answer !== 'show', order = state.r.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  $('rank').innerHTML = `<tr><th>順位</th><th>ページ</th><th class="num">スコア</th><th class="num">歩く人の割合</th><th class="num">リンクされた数</th></tr>${order.map(([v, i], k) => `<tr><td>${k + 1}</td><td>${state.nodes[i].n}</td><td class="num">${hidden ? '？' : `${(v * 100).toFixed(1)}%`}</td><td class="num">${state.total ? `${((state.visits[i] / state.total) * 100).toFixed(1)}%` : '—'}</td><td class="num">${state.edges.filter((e) => e[1] === i).length}</td></tr>`).join('')}`;
  $('calc').innerHTML = `スコア ＝ ${(1 - state.d).toFixed(2)} ÷ ページ数 ＋ ${state.d.toFixed(2)} × (リンク元のスコア ÷ リンク元の出すリンク数 の合計)<br><span class="note">外へのリンクがないページの分は全ページに分ける。</span>`;
  redraw();
}
function stepWalkers(dt) {
  if (state.walkers.length < 60 && state.nodes.length) state.walkers.push({ a: R.int(state.nodes.length), b: 0, t: 1 });
  state.walkers.forEach((w) => { w.t += dt * 0.004; if (w.t >= 1) { const at = w.t >= 1 && w.b !== undefined ? (w.fresh ? w.b : w.a) : w.a; const cur = w.fresh ? w.b : w.a; state.visits[cur]++; state.total++; const out = state.edges.filter((e) => e[0] === cur).map((e) => e[1]); const nx = out.length && R() < state.d ? R.pick(out) : R.int(state.nodes.length); w.a = cur; w.b = nx; w.t = 0; w.fresh = true; } });
}
let raf = null, last = 0;
const tick = (t) => { const dt = Math.min(60, t - last); last = t; stepWalkers(dt); update(); raf = requestAnimationFrame(tick); };
const stop = () => { cancelAnimationFrame(raf); raf = null; $('walkBtn').textContent = '▶ ランダムに歩く人を動かす'; };
$('walkBtn').addEventListener('click', () => { if (raf) { stop(); return; } last = performance.now(); raf = requestAnimationFrame(tick); $('walkBtn').textContent = '⏸ 止める'; });
$('stepBtn').addEventListener('click', () => { iterate(); update(); });
$('calcBtn').addEventListener('click', () => { solve(); update(); });
$('exSel').addEventListener('change', (e) => { stop(); load(e.target.value); update(); });
range('dR', (v) => { state.d = v; solve(); update(); });
const setTool = seg('toolSeg', (v) => { state.tool = v; state.from = null; redraw(); });
const hit = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, bd = Infinity; state.nodes.forEach((d, i) => { const dist = Math.hypot(d.x * r.width - x, d.y * r.height - y); if (dist < rad(i) + 4 && dist < bd) { bd = dist; b = i; } }); return b; };
cv.addEventListener('pointerdown', (e) => {
  const i = hit(e), r = cv.getBoundingClientRect();
  if (state.tool === 'page') { if (i < 0 && state.nodes.length < 16) { state.nodes.push({ n: String.fromCharCode(65 + state.nodes.length), x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); resetCalc(); solve(); update(); } return; }
  if (i < 0) { state.from = null; redraw(); return; }
  if (state.tool === 'move') { state.drag = i; cv.setPointerCapture?.(e.pointerId); return; }
  if (state.tool === 'del') { state.nodes.splice(i, 1); state.edges = state.edges.filter((q) => q[0] !== i && q[1] !== i).map((q) => q.map((v) => (v > i ? v - 1 : v))); stop(); resetCalc(); solve(); update(); return; }
  if (state.from === null) { state.from = i; redraw(); return; }
  if (state.from !== i) { const k = state.edges.findIndex((q) => q[0] === state.from && q[1] === i); if (k >= 0) state.edges.splice(k, 1); else state.edges.push([state.from, i]); resetCalc(); solve(); }
  state.from = null; update();
});
cv.addEventListener('pointermove', (e) => { if (state.drag === null) return; const r = cv.getBoundingClientRect(); state.nodes[state.drag].x = Math.max(0.04, Math.min(0.96, (e.clientX - r.left) / r.width)); state.nodes[state.drag].y = Math.max(0.05, Math.min(0.95, (e.clientY - r.top) / r.height)); redraw(); });
window.addEventListener('pointerup', () => { state.drag = null; });
new ResizeObserver(redraw).observe(cv);
load('small'); update();
window.Steps.init('pagerank', (v, { entered }) => {
  if (entered) { stop(); if (v.ex) load(v.ex); if (num(v.d) !== null) state.d = num(v.d); if (v.tool) { state.tool = v.tool; setTool(v.tool); } solve(); }
  lesson.answer = v.answer;
  update();
});

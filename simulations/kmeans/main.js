'use strict';

/*
 * k-平均法（情報Ⅱ (3)）。割り当てと更新を 1 手ずつ行う。✕ の中心はドラッグして動かせる。
 */
const { $, canvas, chart, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const PAL = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third, '#c58a00', '#3aa6a6', '#d0402b', '#6b7280'];
const state = { ds: 'three', pts: [], k: 3, cent: [], label: [], phase: 'assign', steps: 0, done: false, seed: 1, elbow: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(9);
function gen() {
  const r = rng(5), pts = [], blob = (cx, cy, n, s = 0.6) => { for (let i = 0; i < n; i++) pts.push([cx + r.normal() * s, cy + r.normal() * s]); };
  if (state.ds === 'three') { blob(2.5, 2.8, 35); blob(7, 2.8, 35); blob(4.9, 7, 35); }
  else if (state.ds === 'five') { blob(2, 2.2, 22, 0.5); blob(8, 2.2, 22, 0.5); blob(2, 7.8, 22, 0.5); blob(8, 7.8, 22, 0.5); blob(5, 5, 22, 0.5); }
  else if (state.ds === 'ring') { for (let i = 0; i < 70; i++) { const t = r() * 6.283, q = 3.6 + r.normal() * 0.2; pts.push([5 + q * Math.cos(t), 5 + q * Math.sin(t)]); } blob(5, 5, 30, 0.5); }
  else if (state.ds === 'even') { for (let i = 0; i < 100; i++) pts.push([0.5 + r() * 9, 0.5 + r() * 9]); }
  state.pts = pts.map(([x, y]) => [Math.max(0.1, Math.min(9.9, x)), Math.max(0.1, Math.min(9.9, y))]);
}
function randCent() { state.cent = Array.from({ length: state.k }, () => (state.pts.length ? R.pick(state.pts).slice() : [R() * 10, R() * 10])); state.label = new Array(state.pts.length).fill(-1); state.phase = 'assign'; state.steps = 0; state.done = false; }
const near = (p, cs) => { let b = 0, bd = Infinity; cs.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
const sseOf = (cs, lab) => state.pts.reduce((s, p, i) => { const c = cs[lab[i]]; return c ? s + (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 : s; }, 0);
function step() {
  if (state.done || !state.pts.length) return false;
  if (state.phase === 'assign') { const nl = state.pts.map((p) => near(p, state.cent)); const same = nl.every((v, i) => v === state.label[i]); state.label = nl; state.phase = 'update'; state.steps++; if (same) { state.done = true; return false; } }
  else { state.cent = state.cent.map((c, i) => { const a = state.pts.filter((_, j) => state.label[j] === i); return a.length ? [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length] : c; }); state.phase = 'assign'; state.steps++; }
  return true;
}
function solveFull(k, seed) { const r = rng(seed); let cs = Array.from({ length: k }, () => r.pick(state.pts).slice()), lab = []; for (let t = 0; t < 40; t++) { const nl = state.pts.map((p) => near(p, cs)); if (nl.join() === lab.join()) break; lab = nl; cs = cs.map((c, i) => { const a = state.pts.filter((_, j) => lab[j] === i); return a.length ? [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length] : c; }); } return { cs, lab, s: sseOf(cs, lab) }; }
function calcElbow() { state.elbow = []; if (state.pts.length < 8) return; for (let k = 1; k <= 8; k++) { let b = Infinity; for (let t = 0; t < 6; t++) b = Math.min(b, solveFull(k, t * 13 + k).s); state.elbow.push([k, b]); } }
const geo = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width, r.height) - 8; return { s, x0: (r.width - s) / 2, y0: 4, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, x0, y0 } = geo(), X = (v) => x0 + (v / 10) * s, Y = (v) => y0 + (1 - v / 10) * s;
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(x0, y0, s, s); ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(x0, y0, s, s);
  state.pts.forEach((p, i) => { const l = state.label[i]; if (l >= 0 && state.cent[l]) { ctx.strokeStyle = `${PAL[l]}33`; ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(state.cent[l][0]), Y(state.cent[l][1])); ctx.stroke(); } ctx.fillStyle = l >= 0 ? PAL[l] : '#9aa5b1'; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 3.6, 0, 7); ctx.fill(); });
  state.cent.forEach((c, i) => { const x = X(c[0]), y = Y(c[1]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); ctx.stroke(); ctx.strokeStyle = PAL[i]; ctx.lineWidth = 3.5; ctx.stroke(); ctx.lineWidth = 1; });
  const e = canvas($('elbow')), hidden = lesson.answer !== 'show', ym = Math.max(1, ...state.elbow.map((p) => p[1]));
  const q = chart(e.ctx, { x: 0, y: 0, w: e.W, h: e.H }, { x: [1, 8], xTicks: 1, y: [0, ym * 1.05], xLabel: 'k', yLabel: 'まとまりの悪さ', padL: 44, series: hidden ? [] : [{ data: state.elbow, color: COLORS.main, dots: 3 }] });
  e.ctx.strokeStyle = COLORS.warm; e.ctx.setLineDash([4, 3]); e.ctx.beginPath(); e.ctx.moveTo(q.X(state.k), q.y0); e.ctx.lineTo(q.X(state.k), q.y1); e.ctx.stroke(); e.ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  $('kR').value = state.k; $('kV').textContent = state.k; $('dsSel').value = state.ds;
  const hidden = lesson.answer !== 'show';
  hideable($('sse'), state.label.some((l) => l >= 0) ? sseOf(state.cent, state.label).toFixed(1) : '—', hidden);
  $('steps').textContent = `${state.steps} 手`;
  $('phase').innerHTML = state.done ? '<span class="pill ok">落ち着いた</span> もう組が変わらない。結果はこれでおわり。' : state.phase === 'assign' ? '次：各点を<b>いちばん近い ✕</b> の組に入れる。' : '次：各 ✕ を<b>組の点の平均</b>に動かす。';
  redraw();
}
function restart() { R = rng(state.seed); randCent(); calcElbow(); update(); }
let timer = null;
const stopRun = () => { clearInterval(timer); timer = null; $('runBtn').textContent = '▶ 最後まで'; };
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('runBtn').addEventListener('click', () => { if (timer) { stopRun(); return; } $('runBtn').textContent = '⏸ 止める'; timer = setInterval(() => { const go = step(); update(); if (!go) stopRun(); }, 450); });
$('randBtn').addEventListener('click', () => { stopRun(); state.seed++; R = rng(state.seed); randCent(); update(); });
$('tenBtn').addEventListener('click', () => { stopRun(); let best = null; const list = []; for (let t = 0; t < 10; t++) { const q = solveFull(state.k, state.seed * 7 + t); list.push(q.s); if (!best || q.s < best.s) best = q; } state.cent = best.cs; state.label = best.lab; state.done = true; update(); $('phase').innerHTML = `10 回の結果：${list.map((v) => v.toFixed(0)).join('・')}<br>いちばん小さいものを選んだ。はじめの位置で結果がちがう！`; });
$('dsSel').addEventListener('change', (e) => { stopRun(); state.ds = e.target.value; if (state.ds === 'own') state.pts = []; else gen(); restart(); });
range('kR', (v) => { stopRun(); state.k = Math.round(v); R = rng(state.seed); randCent(); update(); });
let drag = null;
const toP = (e) => { const { s, x0, y0, r } = geo(); return [((e.clientX - r.left - x0) / s) * 10, (1 - (e.clientY - r.top - y0) / s) * 10]; };
cv.addEventListener('pointerdown', (e) => { const p = toP(e); let b = -1, bd = 0.6; state.cent.forEach((c, i) => { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { drag = b; state.done = false; state.phase = 'assign'; cv.setPointerCapture?.(e.pointerId); return; } if (p[0] >= 0 && p[0] <= 10 && p[1] >= 0 && p[1] <= 10) { state.pts.push(p); state.label.push(-1); state.done = false; calcElbow(); update(); } });
cv.addEventListener('pointermove', (e) => { if (drag !== null) { state.cent[drag] = toP(e); redraw(); } });
window.addEventListener('pointerup', () => { drag = null; });
new ResizeObserver(redraw).observe(cv);
gen(); restart();
window.Steps.init('kmeans', (v, { entered }) => {
  if (entered) { stopRun(); if (v.ds) { state.ds = v.ds; if (v.ds === 'own') state.pts = []; else gen(); } if (num(v.k)) state.k = num(v.k); if (num(v.seed) !== null) state.seed = num(v.seed); restart(); }
  lesson.answer = v.answer;
  update();
});

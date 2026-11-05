'use strict';

/*
 * 迷路を解く（情報Ⅰ (3)）。格子の上で幅優先・深さ優先・A* を実際に動かす。
 */
const { $, canvas, seg, range, rng, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const W0 = 41, H0 = 23;
const state = { g: new Uint8Array(W0 * H0), s: [1, 1], t: [W0 - 2, H0 - 2], alg: 'bfs', pen: 'wall', run: null, sp: 40, seed: 1, log: [], map: 'maze' };
const cv = $('cv');
const I = (x, y) => y * W0 + x;
function genMaze(seed) { const R = rng(seed); state.g.fill(1); const st = [[1, 1]]; state.g[I(1, 1)] = 0; while (st.length) { const [x, y] = st[st.length - 1], opts = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => { const X = x + dx, Y = y + dy; return X > 0 && Y > 0 && X < W0 - 1 && Y < H0 - 1 && state.g[I(X, Y)]; }); if (!opts.length) { st.pop(); continue; } const [dx, dy] = R.pick(opts); state.g[I(x + dx / 2, y + dy / 2)] = 0; state.g[I(x + dx, y + dy)] = 0; st.push([x + dx, y + dy]); } for (let i = 0; i < 40; i++) { const x = 1 + R.int(W0 - 2), y = 1 + R.int(H0 - 2); state.g[I(x, y)] = 0; } state.s = [1, 1]; state.t = [W0 - 2, H0 - 2]; }
function setMap(m) { state.map = m; state.log = []; if (m === 'maze') genMaze(state.seed); else { state.g.fill(0); if (m === 'open') { state.s = [2, 11]; state.t = [38, 11]; } if (m === 'wall') { for (let y = 3; y < 20; y++) state.g[I(20, y)] = 1; for (let x = 12; x <= 20; x++) { state.g[I(x, 3)] = 1; state.g[I(x, 19)] = 1; } state.s = [6, 11]; state.t = [36, 11]; } if (m === 'blank') { state.s = [2, 2]; state.t = [38, 20]; } } reset(); }
function reset() { state.run = { open: [state.s.slice()], came: new Map([[I(...state.s), -1]]), g: new Map([[I(...state.s), 0]]), seen: new Set(), done: false, path: null, cur: null }; }
const h = (x, y) => Math.abs(x - state.t[0]) + Math.abs(y - state.t[1]);
function step() {
  const r = state.run; if (r.done || !r.open.length) { r.done = true; return false; }
  let cur;
  if (state.alg === 'bfs') cur = r.open.shift(); else if (state.alg === 'dfs') cur = r.open.pop(); else { let b = 0, bv = Infinity; r.open.forEach(([x, y], i) => { const f = r.g.get(I(x, y)) + h(x, y); if (f < bv) { bv = f; b = i; } }); cur = r.open.splice(b, 1)[0]; }
  r.cur = cur; const [x, y] = cur; if (r.seen.has(I(x, y))) return true; r.seen.add(I(x, y));
  if (x === state.t[0] && y === state.t[1]) { const p = []; let c = I(x, y); while (c !== -1) { p.push([c % W0, Math.floor(c / W0)]); c = r.came.get(c); } r.path = p.reverse(); r.done = true; state.log.unshift({ a: state.alg, seen: r.seen.size, len: p.length - 1 }); if (state.log.length > 6) state.log.pop(); return false; }
  const nb = [[0, -1], [1, 0], [0, 1], [-1, 0]]; if (state.alg === 'dfs') nb.reverse();
  for (const [dx, dy] of nb) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W0 || Y >= H0 || state.g[I(X, Y)]) continue; const k = I(X, Y), ng = r.g.get(I(x, y)) + 1; if (state.alg === 'dfs') { if (!r.seen.has(k)) { if (!r.came.has(k) || !r.seen.has(k)) { r.came.set(k, I(x, y)); r.g.set(k, ng); r.open.push([X, Y]); } } } else if (!r.g.has(k) || ng < r.g.get(k)) { r.g.set(k, ng); r.came.set(k, I(x, y)); r.open.push([X, Y]); } }
  return true;
}
const geo = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / W0, r.height / H0); return { s, x0: (r.width - s * W0) / 2, y0: (r.height - s * H0) / 2, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, x0, y0 } = geo(), r = state.run, inOpen = new Set(r.open.map(([x, y]) => I(x, y)));
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const k = I(x, y); ctx.fillStyle = state.g[k] ? '#3a4550' : r.seen.has(k) ? '#bcd6ef' : inOpen.has(k) ? '#fff3b8' : '#fff'; ctx.fillRect(x0 + x * s, y0 + y * s, s + 0.5, s + 0.5); }
  if (r.path) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = Math.max(2, s * 0.4); ctx.lineJoin = 'round'; ctx.beginPath(); r.path.forEach(([x, y], i) => { const X = x0 + (x + 0.5) * s, Y = y0 + (y + 0.5) * s; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); ctx.lineWidth = 1; }
  [[state.s, COLORS.second, 'S'], [state.t, COLORS.red, 'G']].forEach(([p, c, t]) => { ctx.fillStyle = c; ctx.fillRect(x0 + p[0] * s, y0 + p[1] * s, s, s); ctx.fillStyle = '#fff'; ctx.font = `700 ${s * 0.8}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x0 + (p[0] + 0.5) * s, y0 + (p[1] + 0.5) * s); });
}
const redraw = redrawer(draw);
const NM = { bfs: '幅優先', dfs: '深さ優先', astar: 'A*' };
function update() {
  const r = state.run; $('seen').textContent = `${r.seen.size} マス`; $('plen').textContent = r.path ? `${r.path.length - 1} 歩` : r.done ? '道がない' : '—'; $('front').textContent = `${r.open.length} 個`; $('spR').value = state.sp; $('spV').textContent = `${state.sp}/フレーム`;
  $('log').innerHTML = `<tr><th>方法</th><th class="num">調べたマス</th><th class="num">道の長さ</th></tr>${state.log.map((l) => `<tr><td>${NM[l.a]}</td><td class="num">${l.seen}</td><td class="num">${l.len}</td></tr>`).join('')}`;
  const line = { bfs: 'cur = Open の最初を取り出す      # キュー', dfs: 'cur = Open の最後を取り出す      # スタック', astar: 'cur = Open の中で「歩数＋残りの見積もり」が最小のもの' }[state.alg];
  $('prog').innerHTML = ['Open = [スタート]', 'Open が空でない間,繰り返す:', `  ${line}`, '  もし cur がゴール ならば: 終わり', '  cur のとなりのまだ調べていないマスを Open に足す'].map((l, i) => `<span class="ln ${i === 2 ? 'now' : ''}">${l}</span>`).join('');
  redraw();
}
let raf = null;
function run() { cancelAnimationFrame(raf); const tick = () => { let go = true; for (let i = 0; i < state.sp && go; i++) go = step(); update(); if (go) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
$('runBtn').addEventListener('click', () => { if (state.run.done) reset(); run(); });
$('stepBtn').addEventListener('click', () => { cancelAnimationFrame(raf); step(); update(); });
$('resetBtn').addEventListener('click', () => { cancelAnimationFrame(raf); reset(); update(); });
const setAlg = seg('algSeg', (v) => { cancelAnimationFrame(raf); state.alg = v; reset(); update(); });
const setPen = seg('penSeg', (v) => { state.pen = v; });
$('mapSel').addEventListener('change', (e) => { cancelAnimationFrame(raf); setMap(e.target.value); update(); });
$('newBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.seed++; setMap('maze'); $('mapSel').value = 'maze'; update(); });
range('spR', (v) => { state.sp = Math.round(v); update(); });
let painting = null;
const cell = (e) => { const { s, x0, y0, r } = geo(), x = Math.floor((e.clientX - r.left - x0) / s), y = Math.floor((e.clientY - r.top - y0) / s); return x >= 0 && y >= 0 && x < W0 && y < H0 ? [x, y] : null; };
cv.addEventListener('pointerdown', (e) => { const c = cell(e); if (!c) return; cancelAnimationFrame(raf); if (state.pen === 'start') { state.s = c; state.g[I(...c)] = 0; } else if (state.pen === 'goal') { state.t = c; state.g[I(...c)] = 0; } else { painting = state.g[I(...c)] ? 0 : 1; state.g[I(...c)] = painting; cv.setPointerCapture?.(e.pointerId); } reset(); update(); });
cv.addEventListener('pointermove', (e) => { if (painting === null) return; const c = cell(e); if (c && !(c[0] === state.s[0] && c[1] === state.s[1]) && !(c[0] === state.t[0] && c[1] === state.t[1])) { state.g[I(...c)] = painting; update(); } });
window.addEventListener('pointerup', () => { if (painting !== null) { painting = null; reset(); update(); } });
new ResizeObserver(redraw).observe(cv);
setMap('maze'); update();
window.Steps.init('maze-search', (v, { entered }) => {
  if (entered) { cancelAnimationFrame(raf); if (num(v.seed) !== null) state.seed = num(v.seed); if (v.map) { $('mapSel').value = v.map; setMap(v.map); } if (v.alg) { state.alg = v.alg; setAlg(v.alg); } reset(); update(); }
});

'use strict';

/*
 * 強化学習（情報Ⅱ (3)）。Q 学習：Q(s,a) ← Q(s,a) ＋ α[ r ＋ γ max Q(s',a') − Q(s,a) ]。
 * ごほうび：ゴール +10、落とし穴 −10、1 歩ごとに −0.1。
 */
const { $, canvas, chart, seg, range, rng, loop, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT, fmt } = window.Plot;
const W0 = 10, H0 = 6, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const state = { grid: [], start: [0, 5], goal: [9, 0], Q: null, e: 0.2, a: 0.5, g: 0.9, ep: 0, hist: [], wins: [], robot: null, pen: 'wall', lastUpdate: null };
const cv = $('cv');
let R = rng(4);
const idx = (x, y) => y * W0 + x;
function mapDefault() { state.grid = new Array(W0 * H0).fill(0); [[3, 1], [3, 2], [3, 3], [6, 2], [6, 3], [6, 4], [6, 5]].forEach(([x, y]) => { state.grid[idx(x, y)] = 1; }); [[8, 2], [4, 5]].forEach(([x, y]) => { state.grid[idx(x, y)] = 2; }); state.start = [0, 5]; state.goal = [9, 0]; }
function clearQ() { state.Q = Array.from({ length: W0 * H0 }, () => [0, 0, 0, 0]); state.ep = 0; state.hist = []; state.wins = []; state.robot = null; state.lastUpdate = null; }
function move(x, y, a) { const nx = x + DIR[a][0], ny = y + DIR[a][1]; if (nx < 0 || ny < 0 || nx >= W0 || ny >= H0 || state.grid[idx(nx, ny)] === 1) return [x, y, -0.3, false]; const t = state.grid[idx(nx, ny)]; if (nx === state.goal[0] && ny === state.goal[1]) return [nx, ny, 10, true]; if (t === 2) return [nx, ny, -10, true]; return [nx, ny, -0.1, false]; }
const best = (q) => { let b = 0; for (let i = 1; i < 4; i++) if (q[i] > q[b] || (q[i] === q[b] && R() < 0.5)) b = i; return b; };
function episode(record) { let [x, y] = state.start, n = 0, won = false; const path = [[x, y]]; while (n < 200) { const q = state.Q[idx(x, y)], a = R() < state.e ? R.int(4) : best(q), [nx, ny, r, done] = move(x, y, a), nq = state.Q[idx(nx, ny)], tgt = r + (done ? 0 : state.g * Math.max(...nq)), old = q[a]; q[a] += state.a * (tgt - q[a]); if (record) state.lastUpdate = { x, y, a, r, old, nw: q[a], max: done ? 0 : Math.max(...nq) }; x = nx; y = ny; n++; path.push([x, y]); if (done) { won = r > 0; break; } } state.ep++; state.hist.push(n); state.wins.push(won ? 1 : 0); return { path, n, won }; }
function greedy() { let [x, y] = state.start; const path = [[x, y]]; for (let i = 0; i < 80; i++) { const q = state.Q[idx(x, y)]; let a = 0; for (let k = 1; k < 4; k++) if (q[k] > q[a]) a = k; const [nx, ny, , done] = move(x, y, a); if (nx === x && ny === y) break; x = nx; y = ny; path.push([x, y]); if (done) break; } return path; }
const geo = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / W0, r.height / H0); return { s, x0: (r.width - s * W0) / 2, y0: (r.height - s * H0) / 2, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, x0, y0 } = geo(), mx = Math.max(1, ...state.Q.flat().map(Math.abs));
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
    const t = state.grid[idx(x, y)], X = x0 + x * s, Y = y0 + y * s, q = state.Q[idx(x, y)], v = Math.max(...q), goal = x === state.goal[0] && y === state.goal[1], start = x === state.start[0] && y === state.start[1];
    ctx.fillStyle = t === 1 ? '#5b6672' : t === 2 ? '#f5b9a6' : goal ? '#a8dcc0' : v > 0 ? `rgba(35,136,91,${Math.min(0.45, v / mx)})` : v < 0 ? `rgba(208,64,43,${Math.min(0.3, -v / mx)})` : '#fff'; ctx.fillRect(X, Y, s, s);
    ctx.strokeStyle = '#dfe3e8'; ctx.strokeRect(X, Y, s, s);
    if (t === 0 && !goal) { const b = q.indexOf(Math.max(...q)); if (q.some((z) => z !== 0)) { const cx = X + s / 2, cy = Y + s / 2, L = s * 0.28; ctx.strokeStyle = COLORS.ink; ctx.fillStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - DIR[b][0] * L, cy - DIR[b][1] * L); ctx.lineTo(cx + DIR[b][0] * L, cy + DIR[b][1] * L); ctx.stroke(); ctx.lineWidth = 1; const tx = cx + DIR[b][0] * L, ty = cy + DIR[b][1] * L; ctx.beginPath(); ctx.arc(tx, ty, 2.8, 0, 7); ctx.fill(); } }
    ctx.fillStyle = COLORS.ink; ctx.font = `700 ${Math.max(10, s * 0.26)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (goal) ctx.fillText('G', X + s / 2, Y + s / 2); if (start) ctx.fillText('S', X + s * 0.82, Y + s * 0.2); if (t === 2) ctx.fillText('×', X + s / 2, Y + s / 2);
  }
  if (state.robot) { const p = state.robot.path; ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.beginPath(); p.slice(0, state.robot.i + 1).forEach(([x, y], i) => { const X = x0 + (x + 0.5) * s, Y = y0 + (y + 0.5) * s; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.stroke(); ctx.lineWidth = 1; const [x, y] = p[Math.min(state.robot.i, p.length - 1)]; ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(x0 + (x + 0.5) * s, y0 + (y + 0.5) * s, s * 0.28, 0, 7); ctx.fill(); }
  const l = canvas($('lc')), hs = state.hist.map((v, i) => [i + 1, v]), step = Math.max(1, Math.floor(hs.length / 300)), thin = hs.filter((_, i) => i % step === 0), ma = []; let sum = 0; hs.forEach(([, v], i) => { sum += v; if (i >= 20) sum -= hs[i - 20][1]; if (i % step === 0) ma.push([i + 1, sum / Math.min(i + 1, 20)]); });
  chart(l.ctx, { x: 0, y: 0, w: l.W, h: l.H }, { x: [0, Math.max(50, hs.length)], y: [0, 200], yTicks: 100, xLabel: '学習の回数', yLabel: '歩数', padL: 34, series: [{ data: thin, color: '#c9d9e8', width: 1 }, { data: ma, color: COLORS.main }] });
}
const redraw = redrawer(draw);
function update() {
  $('eR').value = state.e; $('eV').textContent = state.e.toFixed(2); $('aR').value = state.a; $('aV').textContent = state.a.toFixed(2); $('gR').value = state.g; $('gV').textContent = state.g.toFixed(2);
  $('ep').textContent = `${state.ep} 回`; $('len').textContent = state.hist.length ? `${state.hist[state.hist.length - 1]} 歩` : '—';
  const rc = state.wins.slice(-50); $('rate').textContent = rc.length ? `${Math.round((rc.reduce((a, b) => a + b, 0) / rc.length) * 100)}%` : '—';
  const u = state.lastUpdate, names = ['上', '右', '下', '左'];
  $('calc').innerHTML = u ? `最後の更新：(${u.x},${u.y}) で${names[u.a]}へ動いた<br>新しい値 ＝ ${fmt(u.old, 2)} ＋ ${state.a.toFixed(2)} × (${fmt(u.r, 1)} ＋ ${state.g.toFixed(2)} × ${fmt(u.max, 2)} − ${fmt(u.old, 2)}) ＝ <b>${fmt(u.nw, 2)}</b>` : 'ごほうび：ゴール ＋10／落とし穴 −10／1 歩ごと −0.1';
  redraw();
}
function animate(path) { state.robot = { path, i: 0 }; clearInterval(state.t); state.t = setInterval(() => { if (!state.robot) { clearInterval(state.t); return; } state.robot.i++; if (state.robot.i >= path.length) { clearInterval(state.t); } redraw(); }, 90); }
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 30) { acc = 0; for (let i = 0; i < 4; i++) episode(true); update(); if (state.ep > 20000) { $('playBtn').textContent = '▶ 学習'; return false; } } return true; }; })());
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 学習'; };
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('ep1').addEventListener('click', () => { stop(); const r = episode(true); animate(r.path); update(); });
$('ep100').addEventListener('click', () => { for (let i = 0; i < 100; i++) episode(true); update(); });
$('showBtn').addEventListener('click', () => { stop(); animate(greedy()); update(); });
$('resetBtn').addEventListener('click', () => { stop(); clearQ(); R = rng(4); update(); });
const setPen = seg('penSeg', (v) => { state.pen = v; });
range('eR', (v) => { state.e = v; update(); }); range('aR', (v) => { state.a = v; update(); }); range('gR', (v) => { state.g = v; update(); });
cv.addEventListener('pointerdown', (e) => { const { s, x0, y0, r } = geo(), x = Math.floor((e.clientX - r.left - x0) / s), y = Math.floor((e.clientY - r.top - y0) / s); if (x < 0 || y < 0 || x >= W0 || y >= H0) return; const isS = x === state.start[0] && y === state.start[1], isG = x === state.goal[0] && y === state.goal[1]; if (state.pen === 'start') { if (!isG) { state.start = [x, y]; state.grid[idx(x, y)] = 0; } } else if (state.pen === 'goal') { if (!isS) { state.goal = [x, y]; state.grid[idx(x, y)] = 0; } } else if (!isS && !isG) state.grid[idx(x, y)] = state.pen === 'wall' ? 1 : state.pen === 'trap' ? 2 : 0; clearQ(); update(); });
new ResizeObserver(redraw).observe(cv);
mapDefault(); clearQ(); update();
window.Steps.init('q-learning', (v, { entered }) => {
  if (entered) { stop(); for (const k of ['e', 'a', 'g']) if (num(v[k]) !== null) state[k] = num(v[k]); if (v.reset) { mapDefault(); clearQ(); R = rng(4); } if (num(v.pre)) { for (let i = 0; i < num(v.pre); i++) episode(true); } update(); }
});

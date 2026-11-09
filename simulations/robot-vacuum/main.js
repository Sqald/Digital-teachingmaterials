'use strict';

/*
 * ロボット掃除機の動き方（被覆経路計画）。部屋（家具は長方形）の中で、直径 4 のロボットが 1 歩ずつ動き、通った所の 1 マスごとの回数を数える。ランダム反射・うずまき＋ランダム・往復（行の終わりで 4 ずれる、行きづまったらランダム）の 3 つを本当にシミュレーションする。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const WX = 100, WY = 70, RAD = 2;
const ROOMS = { empty: ['家具なし', []], living: ['リビング（ソファ・テーブル）', [[10, 45, 30, 12], [50, 25, 20, 14], [80, 5, 15, 20]]], kids: ['子ども部屋（ベッド・机）', [[0, 0, 35, 22], [65, 50, 35, 20], [40, 30, 8, 8]]] };
const state = { alg: 'random', room: 'living', T: 4000, sim: null, hist: [] };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const blocked = (x, y) => x < RAD || y < RAD || x > WX - RAD || y > WY - RAD || ROOMS[state.room][1].some(([a, b, w, h]) => x > a - RAD && x < a + w + RAD && y > b - RAD && y < b + h + RAD);
function reset() {
  const R = rng(5), grid = new Uint16Array(WX * WY); let free = 0; for (let y = 0; y < WY; y++) for (let x = 0; x < WX; x++) if (!blocked(x + 0.5, y + 0.5) || !ROOMS[state.room][1].some(([a, b, w, h]) => x + 0.5 > a && x + 0.5 < a + w && y + 0.5 > b && y + 0.5 < b + h)) free++;
  let freeCells = 0; for (let y = 0; y < WY; y++) for (let x = 0; x < WX; x++) if (!ROOMS[state.room][1].some(([a, b, w, h]) => x + 0.5 > a && x + 0.5 < a + w && y + 0.5 > b && y + 0.5 < b + h)) freeCells++;
  state.sim = { R, x: 50, y: 62, a: -Math.PI / 2, t: 0, grid, free: freeCells, mode: state.alg === 'spiral' ? 'spiral' : state.alg === 'lane' ? 'lane' : 'random', sr: 1, laneDir: 1, laneY: 4, stuck: 0, path: [] };
  if (state.alg === 'lane') { state.sim.x = 4; state.sim.y = 4; state.sim.a = 0; }
  if (state.room === 'kids' && state.alg !== 'lane') { state.sim.x = 50; state.sim.y = 62; }
  state.hist = []; mark();
}
function mark() { const S = state.sim; for (let dy = -RAD; dy <= RAD; dy++) for (let dx = -RAD; dx <= RAD; dx++) { if (dx * dx + dy * dy > RAD * RAD) continue; const gx = Math.floor(S.x + dx), gy = Math.floor(S.y + dy); if (gx >= 0 && gy >= 0 && gx < WX && gy < WY) S.grid[gy * WX + gx]++; } }
function step() {
  const S = state.sim, R = S.R;
  if (S.mode === 'spiral') { S.a += 1 / S.sr; S.sr += 0.012; }
  if (S.mode === 'lane') {
    const nx = S.x + Math.cos(S.a), ny = S.y + Math.sin(S.a);
    if (blocked(nx, ny)) {
      if (Math.abs(Math.cos(S.a)) > 0.5) { const ty = S.y + 4 * S.laneDir; if (!blocked(S.x, ty)) { S.y = ty; S.a = S.a === 0 ? Math.PI : 0; } else { S.laneDir *= -1; S.stuck++; S.a = S.a === 0 ? Math.PI : 0; if (S.stuck > 3) { S.mode = 'random'; S.a = R() * 6.28; } } } else { S.a = R() * 6.28; }
    } else { S.x = nx; S.y = ny; }
  } else {
    const nx = S.x + Math.cos(S.a), ny = S.y + Math.sin(S.a);
    if (blocked(nx, ny)) { if (S.mode === 'spiral') S.mode = 'random'; S.a = R() * Math.PI * 2; } else { S.x = nx; S.y = ny; }
  }
  S.t++; mark(); if (S.t % 10 === 0) S.path.push([S.x, S.y]); if (S.path.length > 400) S.path.shift();
}
function cov() { const S = state.sim; let c = 0, rep = 0; for (let i = 0; i < WX * WY; i++) { if (S.grid[i]) c++; if (S.grid[i] > 3) rep++; } return { c: Math.min(1, c / S.free), rep: c ? rep / c : 0 }; }
function runTo(T) { while (state.sim.t < T) { step(); if (state.sim.t % 100 === 0) state.hist.push([state.sim.t, cov().c]); } }
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2, S = state.sim, hide = lesson.answer !== 'show';
  ctx.fillStyle = '#f7f9fb'; ctx.fillRect(ox, oy, WX * s, WY * s);
  if (!hide) for (let y = 0; y < WY; y++) for (let x = 0; x < WX; x++) { const n = S.grid[y * WX + x]; if (!n) continue; ctx.fillStyle = `rgba(31,122,209,${Math.min(0.85, 0.2 + n * 0.08)})`; ctx.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5); }
  ROOMS[state.room][1].forEach(([a, b, w, h]) => { ctx.fillStyle = '#b08d62'; ctx.fillRect(ox + a * s, oy + b * s, w * s, h * s); });
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.strokeRect(ox, oy, WX * s, WY * s); ctx.lineWidth = 1;
  ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(ox + S.x * s, oy + S.y * s, RAD * s + 2, 0, 7); ctx.fill(); ctx.fillStyle = '#6fcf97'; ctx.beginPath(); ctx.arc(ox + S.x * s, oy + S.y * s, RAD * s * 0.4, 0, 7); ctx.fill();
  const g = canvas(cv2), c = g.ctx, W2 = g.W, H2 = g.H, L = 40, Rr = W2 - 8, X = (t) => L + (t / state.T) * (Rr - L), Y = (v) => H2 - 16 - v * (H2 - 26);
  c.strokeStyle = '#5b6672'; c.beginPath(); c.moveTo(L, 6); c.lineTo(L, H2 - 16); c.lineTo(Rr, H2 - 16); c.stroke(); c.fillStyle = '#5b6672'; c.font = '10px sans-serif'; c.textAlign = 'right'; c.fillText('100%', L - 3, Y(1) + 3); c.fillText('0%', L - 3, Y(0) + 3); c.textAlign = 'center'; c.fillText('時間 →', (L + Rr) / 2, H2 - 3);
  if (!hide) { c.strokeStyle = COLORS.warm; c.lineWidth = 2; c.beginPath(); state.hist.forEach(([t, v], i) => { if (i) c.lineTo(X(t), Y(v)); else c.moveTo(X(t), Y(v)); }); c.stroke(); c.lineWidth = 1; }
}
const redraw = redrawer(draw);
const anim = loop(() => { const goal = Math.min(state.T, state.sim.t + 20); runTo(goal); render(); if (state.sim.t >= state.T) { $('playBtn').textContent = 'そうじする'; return false; } });
function render() {
  const hide = lesson.answer !== 'show', C = cov();
  $('tR').value = state.T; $('tV').textContent = `${state.T} 歩`;
  $('sCov').textContent = hide ? '？' : `${(C.c * 100).toFixed(1)}%`; $('sRep').textContent = hide ? '？' : `${(C.rep * 100).toFixed(0)}%`; $('sT').textContent = `${state.sim.t} 歩`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `床のマス ${state.sim.free.toLocaleString()} 個のうち、一度でも通った割合 ＝ ${(C.c * 100).toFixed(1)}%<br>4 回以上通った（むだが多い）マスの割合 ＝ ${(C.rep * 100).toFixed(0)}%<br><span class="note">ロボットの幅 4 マス、1 歩 1 マス</span>`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; anim.stop(); $('playBtn').textContent = 'そうじする'; reset(); render(); });
$('roomSel').innerHTML = Object.entries(ROOMS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('roomSel').addEventListener('change', (e) => { state.room = e.target.value; anim.stop(); reset(); render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = 'そうじする'; return; } if (state.sim.t >= state.T) reset(); anim.start(); $('playBtn').textContent = '止める'; });
$('ffBtn').addEventListener('click', () => { anim.stop(); $('playBtn').textContent = 'そうじする'; runTo(state.T); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); reset(); render(); });
$('tR').addEventListener('input', (e) => { state.T = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
$('roomSel').value = state.room; reset(); render();
window.Steps.init('robot-vacuum', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.room) { state.room = v.room; $('roomSel').value = v.room; } if (num(v.T)) state.T = num(v.T); reset(); if (v.run) runTo(state.T); }
  render();
});

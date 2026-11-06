'use strict';

/*
 * CSMA/CD と衝突（基本情報 ネットワーク）。時間をコマに分けて全端末を本当に動かす乱数シミュレーション。同じ種なので全員同じ結果になる。
 */
const { $, canvas, seg, range, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { mode: 'cd', n: 8, p: 0.01, L: 10, sim: null, hist: [] };
const cv = $('cv');
const WIDTH = 200;
function newSim(mode, n, p, L, seed) { return { mode, n, p, L, R: rng(seed), t: 0, ok: 0, okSlots: 0, col: 0, busyLast: false, st: Array.from({ length: n }, () => ({ s: 'idle', left: 0, wait: 0, tries: 0, bad: false })) }; }
// 1 コマ進めて、各端末の様子を返す（0 なし・1 送信・2 衝突・3 待ち）
function tick(S) {
  const R = S.R;
  S.st.forEach((u) => { if (u.s === 'idle' && R() < S.p) u.s = 'ready'; if (u.s === 'back') { u.wait--; if (u.wait <= 0) u.s = 'ready'; } });
  S.st.forEach((u) => { if (u.s === 'ready' && (S.mode === 'aloha' || !S.busyLast)) { u.s = 'send'; u.left = S.L; u.bad = false; } });
  const senders = S.st.filter((u) => u.s === 'send'), hit = senders.length >= 2;
  const view = S.st.map((u) => (u.s === 'send' ? 1 : u.s === 'ready' || u.s === 'back' ? 3 : 0));
  if (hit) { let first = false; senders.forEach((u) => { if (!u.bad) first = true; u.bad = true; }); if (first) S.col++; }
  senders.forEach((u, i) => { if (u.bad) view[S.st.indexOf(u)] = 2; u.left--; });
  const backoff = (u) => { u.tries = Math.min(u.tries + 1, 10); u.s = 'back'; u.wait = 1 + R.int(2 ** u.tries); };
  senders.forEach((u) => { if (S.mode === 'cd' && u.bad) backoff(u); else if (u.left <= 0) { if (u.bad) backoff(u); else { S.ok++; S.okSlots += S.L; u.tries = 0; u.s = 'idle'; } } });
  S.busyLast = S.st.some((u) => u.s === 'send');
  S.t++;
  return view;
}
function reset() { state.sim = newSim(state.mode, state.n, state.p, state.L, 7); state.hist = []; }
function draw() {
  const { ctx, W, H } = canvas(cv), S = state.sim, nS = Math.min(S.n, 12), rowH = (H - 22) / nS, slot = (W - 54) / WIDTH, cols = ['#fff', '#7cc8a0', '#e8694a', '#f4e4a8'];
  ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let r = 0; r < nS; r++) { ctx.fillStyle = '#5b6672'; ctx.fillText(`端末 ${r + 1}`, 46, r * rowH + rowH / 2); ctx.strokeStyle = '#eef0f3'; ctx.beginPath(); ctx.moveTo(50, r * rowH + rowH); ctx.lineTo(W, r * rowH + rowH); ctx.stroke(); }
  state.hist.forEach((v, c) => { for (let r = 0; r < nS; r++) if (v[r]) { ctx.fillStyle = cols[v[r]]; ctx.fillRect(50 + c * slot, r * rowH + 2, Math.ceil(slot), rowH - 4); } });
  [['送信', 1], ['衝突', 2], ['待ち', 3]].forEach(([t, k], i) => { const x = 54 + i * 62; ctx.fillStyle = cols[k]; ctx.fillRect(x, H - 15, 12, 12); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(t, x + 16, H - 9); });
  if (S.n > nS) { ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText(`（図は 12 台まで。計算は ${S.n} 台全部）`, W - 4, H - 9); }
}
const redraw = redrawer(draw);
const one = () => { const v = tick(state.sim); state.hist.push(v); if (state.hist.length > WIDTH) state.hist.shift(); };
let acc = 0;
const lp = loop((dt) => { acc += dt; while (acc > 45) { acc -= 45; one(); } update(); });
function update() {
  const S = state.sim, u = S.t ? (S.okSlots / S.t) * 100 : 0, load = 100 * Math.min(9.99, state.n * state.p * state.L);
  $('nR').value = state.n; $('nV').textContent = `${state.n} 台`; $('pR').value = state.p; $('pV').textContent = state.p.toFixed(3); $('lR').value = state.L; $('lV').textContent = `${state.L} コマ`;
  $('sU').textContent = S.t ? `${u.toFixed(1)}%` : '—'; $('sOk').textContent = S.ok.toLocaleString(); $('sCol').textContent = S.col.toLocaleString();
  $('msg').innerHTML = `送りたい量は線の能力の約 ${Math.round(load)}%（${state.n} 台 × ${state.p.toFixed(3)} × ${state.L} コマ）。${load > 100 ? '<span class="pill warn">線の能力を超えている</span>' : ''}`;
  $('runBtn').textContent = lp.running ? '⏸ 止める' : '▶ 動かす';
  redraw();
}
function compare() { const name = { aloha: '聞かずに送る', csma: '聞いてから送る', cd: 'CSMA/CD' }; $('cmp').innerHTML = `<tr><th>方式</th><th class="num">有効利用</th><th class="num">衝突</th></tr>${['aloha', 'csma', 'cd'].map((m) => { const S = newSim(m, state.n, state.p, state.L, 7); for (let i = 0; i < 40000; i++) tick(S); return `<tr><td>${name[m]}</td><td class="num">${((S.okSlots / S.t) * 100).toFixed(1)}%</td><td class="num">${S.col.toLocaleString()}</td></tr>`; }).join('')}`; }
const changed = () => { reset(); $('cmp').innerHTML = ''; update(); };
const setMode = seg('modeSeg', (v) => { state.mode = v; changed(); });
$('runBtn').addEventListener('click', () => { if (lp.running) lp.stop(); else lp.start(); update(); });
$('fastBtn').addEventListener('click', () => { for (let i = 0; i < 20000; i++) one(); update(); });
$('meBtn').addEventListener('click', () => { const u = state.sim.st[0]; if (u.s === 'idle') u.s = 'ready'; one(); update(); });
$('resetBtn').addEventListener('click', changed);
$('cmpBtn').addEventListener('click', compare);
range('nR', (v) => { state.n = Math.round(v); changed(); });
range('pR', (v) => { state.p = v; changed(); });
range('lR', (v) => { state.L = Math.round(v); changed(); });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('csma-collision', (v, { entered }) => {
  if (entered) { lp.stop(); if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (num(v.n) !== null) state.n = Math.max(2, Math.round(num(v.n))); if (num(v.p) !== null) state.p = num(v.p); if (num(v.L) !== null) state.L = Math.max(1, Math.round(num(v.L))); reset(); $('cmp').innerHTML = ''; }
  $('modeSeg').querySelectorAll('button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.v !== state.mode; });
  update();
});

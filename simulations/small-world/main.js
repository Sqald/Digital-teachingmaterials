'use strict';

/*
 * 6 人たどれば世界中（ワッツ・ストロガッツのスモールワールド）。輪の上で近い k 人と結んだあと、各線を確率 p で遠くの人につなぎかえ、全員どうしの最短距離（幅優先探索）の平均とクラスター係数を本当に計算する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 60, k: 4, lp: -1.3, seed: 1, adj: [], far: 0, pick: [], curve: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function build(n, k, p, seed) {
  const R = rng(seed), A = Array.from({ length: n }, () => new Set()); let far = 0;
  for (let i = 0; i < n; i++) for (let j = 1; j <= k / 2; j++) { A[i].add((i + j) % n); A[(i + j) % n].add(i); }
  for (let i = 0; i < n; i++) for (let j = 1; j <= k / 2; j++) { const t = (i + j) % n; if (R() < p && A[i].has(t)) { let u, tries = 0; do { u = R.int(n); tries++; } while ((u === i || A[i].has(u)) && tries < 50); if (tries < 50) { A[i].delete(t); A[t].delete(i); A[i].add(u); A[u].add(i); far++; } } }
  return { A: A.map((s) => [...s]), far };
}
function bfs(A, s) { const d = Array(A.length).fill(-1), prev = Array(A.length).fill(-1), q = [s]; d[s] = 0; for (let h = 0; h < q.length; h++) { const v = q[h]; A[v].forEach((u) => { if (d[u] < 0) { d[u] = d[v] + 1; prev[u] = v; q.push(u); } }); } return { d, prev }; }
function stats(A) { let sum = 0, cnt = 0, disc = false; A.forEach((_, s) => { bfs(A, s).d.forEach((x, t) => { if (t !== s) { if (x < 0) disc = true; else { sum += x; cnt++; } } }); }); let cs = 0; A.forEach((nb) => { const m = nb.length; if (m < 2) return; let e = 0; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) if (A[nb[a]].includes(nb[b])) e++; cs += e / ((m * (m - 1)) / 2); }); return { L: sum / cnt, C: cs / A.length, disc }; }
function curve() { const base = stats(build(state.n, state.k, 0, 1).A), out = []; for (let e = -4; e <= 0.001; e += 0.25) { const S = stats(build(state.n, state.k, 10 ** e, 7).A); out.push([e, S.L / base.L, S.C / base.C]); } return out; }
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', cw = Math.min(W * 0.58, H), cx = cw / 2, cy = H / 2, r = Math.min(cw, H) / 2 - 16, P = state.adj.map((_, i) => [cx + r * Math.cos((2 * Math.PI * i) / state.n - Math.PI / 2), cy + r * Math.sin((2 * Math.PI * i) / state.n - Math.PI / 2)]); view = { P };
  const ring = (i, j) => { const d = Math.abs(i - j); return Math.min(d, state.n - d) <= state.k / 2; };
  state.adj.forEach((nb, i) => nb.forEach((j) => { if (j > i) { const f = !ring(i, j); ctx.strokeStyle = f ? 'rgba(226,112,58,0.8)' : '#c4ccd4'; ctx.lineWidth = f ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(...P[i]); ctx.lineTo(...P[j]); ctx.stroke(); } }));
  ctx.lineWidth = 1;
  if (state.pick.length === 2 && !hide) { const { prev } = bfs(state.adj, state.pick[0]); let v = state.pick[1]; ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...P[v]); while (prev[v] >= 0) { v = prev[v]; ctx.lineTo(...P[v]); } ctx.stroke(); ctx.lineWidth = 1; }
  P.forEach((p, i) => { ctx.fillStyle = state.pick.includes(i) ? '#1f7ad1' : '#5b6672'; ctx.beginPath(); ctx.arc(p[0], p[1], state.pick.includes(i) ? 6 : 3, 0, 7); ctx.fill(); });
  // 右：p による変化のグラフ
  const gx0 = cw + 40, gx1 = W - 10, gy0 = 20, gy1 = H - 30, X = (e) => gx0 + ((e + 4) / 4) * (gx1 - gx0), Y = (v) => gy1 - v * (gy1 - gy0);
  if (gx1 - gx0 > 80 && state.curve) {
    ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [-4, -2, 0].forEach((e) => ctx.fillText(e === 0 ? '1' : `0.${'0'.repeat(-e - 1)}1`, X(e), gy1 + 3)); ctx.fillText('遠くへ変える割合', (gx0 + gx1) / 2, gy1 + 15);
    if (!hide) [[1, COLORS.main, '平均の距離'], [2, COLORS.warm, '友達どうしも友達']].forEach(([k, c, n], m) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); state.curve.forEach((q, i) => { if (i) ctx.lineTo(X(q[0]), Y(q[k])); else ctx.moveTo(X(q[0]), Y(q[k])); }); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.fillText(n, gx0 + 6, gy0 + m * 14); });
    ctx.strokeStyle = '#1f2933'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(state.lp), gy0); ctx.lineTo(X(state.lp), gy1); ctx.stroke(); ctx.setLineDash([]);
  }
}
const redraw = redrawer(draw);
let cacheKey = '';
function render() {
  const hide = lesson.answer !== 'show', B = build(state.n, state.k, 10 ** state.lp, state.seed); state.adj = B.A; state.far = B.far;
  const key = `${state.n}|${state.k}`; if (key !== cacheKey) { state.curve = curve(); cacheKey = key; }
  const S = stats(state.adj), S0 = stats(build(state.n, state.k, 0, 1).A);
  $('nR').value = state.n; $('nV').textContent = `${state.n} 人`; $('kR').value = state.k; $('kV').textContent = `${state.k} 人`; $('pR').value = state.lp; $('pV').textContent = `${(10 ** state.lp * 100).toPrecision(2)}%`;
  $('sL').textContent = hide ? '？' : S.disc ? 'つながらない人がいる' : `${S.L.toFixed(2)} 人`; $('sC').textContent = hide ? '？' : S.C.toFixed(2); $('sF').textContent = `${state.far} 本`;
  let path = ''; if (state.pick.length === 2) { const d = bfs(state.adj, state.pick[0]).d[state.pick[1]]; path = `<br>えらんだ 2 人：${d} 人たどればとどく`; }
  $('calc').innerHTML = hide ? '予想してから開こう。' : `平均の距離：全員どうし ${(state.n * (state.n - 1)).toLocaleString()} 組の、一番短い道の人数の平均<br>遠くの友達なし：${S0.L.toFixed(2)} 人 → 今：${S.L.toFixed(2)} 人（${((S.L / S0.L) * 100).toFixed(0)}%）<br>友達どうしも友達の割合：${S0.C.toFixed(2)} → ${S.C.toFixed(2)}（${((S.C / S0.C) * 100).toFixed(0)}%）${path}`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { if (!view) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 14; view.P.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } }); if (best < 0) return; state.pick = state.pick.length >= 2 ? [best] : [...state.pick, best]; render(); });
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); state.pick = []; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value) / 2) * 2; render(); });
$('pR').addEventListener('input', (e) => { state.lp = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('small-world', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.p) !== null) state.lp = Math.log10(Math.max(1e-4, Math.min(1, num(v.p)))); if (num(v.n)) state.n = num(v.n); if (num(v.k)) state.k = num(v.k); state.pick = v.pair ? [0, Math.floor(state.n / 2)] : state.pick; }
  render();
});

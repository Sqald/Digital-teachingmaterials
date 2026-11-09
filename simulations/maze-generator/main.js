'use strict';

/*
 * 迷路を自動でつくる。深さ優先の穴ほり・二分木法・クラスカル法（Union-Find）で完全迷路を本当に作り、幅優先探索で答えの道を求め、通路の数・行き止まり・答えの長さを数える。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { alg: 'dfs', w: 15, h: 10, seed: 1, open: null, order: [], anim: -1, sol: true };
const lesson = { answer: 'show' };
const cv = $('cv');
const id = (x, y) => y * state.w + x;
function gen() {
  const { w, h } = state, R = rng(state.seed), open = new Set(), order = [], key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`), add = (a, b) => { open.add(key(a, b)); order.push([a, b]); };
  const nbs = (c) => { const x = c % w, y = Math.floor(c / w), o = []; if (x > 0) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y > 0) o.push(c - w); if (y < h - 1) o.push(c + w); return o; };
  if (state.alg === 'dfs') { const seen = new Set([0]), st = [0]; while (st.length) { const c = st[st.length - 1], n = nbs(c).filter((u) => !seen.has(u)); if (!n.length) { st.pop(); continue; } const u = R.pick(n); add(c, u); seen.add(u); st.push(u); } }
  else if (state.alg === 'kruskal') { const p = Array.from({ length: w * h }, (_, i) => i), f = (i) => (p[i] === i ? i : (p[i] = f(p[i]))), E = []; for (let c = 0; c < w * h; c++) nbs(c).forEach((u) => { if (u > c) E.push([c, u]); }); R.shuffle(E).forEach(([a, b]) => { if (f(a) !== f(b)) { p[f(a)] = f(b); add(a, b); } }); }
  else { // 二分木法：各マスで上か左のかべをこわす
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = id(x, y), dirs = []; if (y > 0) dirs.push(c - w); if (x > 0) dirs.push(c - 1); if (dirs.length) add(c, R.pick(dirs)); }
  }
  state.open = open; state.order = order; state.anim = -1;
}
const isOpen = (a, b, upto) => { const k = a < b ? `${a}-${b}` : `${b}-${a}`; if (upto < 0) return state.open.has(k); for (let i = 0; i <= upto && i < state.order.length; i++) { const [p, q] = state.order[i]; if ((p === a && q === b) || (p === b && q === a)) return true; } return false; };
function solve() { const { w, h } = state, N = w * h, prev = Array(N).fill(-2), q = [0]; prev[0] = -1; for (let i = 0; i < q.length; i++) { const c = q[i], x = c % w, y = Math.floor(c / w); [[x > 0, c - 1], [x < w - 1, c + 1], [y > 0, c - w], [y < h - 1, c + w]].forEach(([ok, u]) => { if (ok && prev[u] === -2 && state.open.has(c < u ? `${c}-${u}` : `${u}-${c}`)) { prev[u] = c; q.push(u); } }); } const path = []; let c = N - 1; if (prev[c] === -2) return []; while (c >= 0) { path.push(c); c = prev[c]; } return path.reverse(); }
function draw() {
  const { ctx, W, H } = canvas(cv), { w, h } = state, s = Math.min((W - 20) / w, (H - 20) / h), ox = (W - s * w) / 2, oy = (H - s * h) / 2, upto = state.anim, hide = lesson.answer !== 'show';
  ctx.fillStyle = '#fff'; ctx.fillRect(ox, oy, s * w, s * h);
  ctx.fillStyle = 'rgba(35,136,91,0.25)'; ctx.fillRect(ox, oy, s, s); ctx.fillStyle = 'rgba(31,122,209,0.25)'; ctx.fillRect(ox + (w - 1) * s, oy + (h - 1) * s, s, s);
  if (state.sol && upto < 0 && !hide) { const P = solve(); ctx.strokeStyle = COLORS.warm; ctx.lineWidth = Math.max(2, s * 0.3); ctx.beginPath(); P.forEach((c, i) => { const x = ox + ((c % w) + 0.5) * s, y = oy + (Math.floor(c / w) + 0.5) * s; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.lineCap = 'round'; ctx.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = id(x, y); if (x < w - 1 && !isOpen(c, c + 1, upto)) { ctx.moveTo(ox + (x + 1) * s, oy + y * s); ctx.lineTo(ox + (x + 1) * s, oy + (y + 1) * s); } if (y < h - 1 && !isOpen(c, c + w, upto)) { ctx.moveTo(ox + x * s, oy + (y + 1) * s); ctx.lineTo(ox + (x + 1) * s, oy + (y + 1) * s); } }
  ctx.rect(ox, oy, s * w, s * h); ctx.stroke(); ctx.lineCap = 'butt';
}
const redraw = redrawer(draw);
const anim = loop(() => { state.anim += Math.max(1, Math.round(state.order.length / 150)); if (state.anim >= state.order.length) { state.anim = -1; render(); return false; } redraw(); });
function render() {
  const hide = lesson.answer !== 'show', { w, h } = state, N = w * h, deg = Array(N).fill(0);
  state.open.forEach((k) => { const [a, b] = k.split('-').map(Number); deg[a]++; deg[b]++; });
  const dead = deg.filter((d) => d === 1).length, P = solve();
  $('wR').value = w; $('wV').textContent = w; $('hR').value = h; $('hV').textContent = h; $('solC').checked = state.sol;
  $('sE').textContent = `${state.open.size}`; $('sD').textContent = hide ? '？' : `${dead} 個`; $('sL').textContent = hide ? '？' : `${P.length} マス`;
  $('calc').innerHTML = `マス ${N} 個 → 通路 ${state.open.size} 本（マス − 1 ＝ ${N - 1}${state.open.size === N - 1 ? ' → 輪のない木の形' : ''}）${hide ? '' : `<br>行き止まり ${dead} 個（全体の ${((dead / N) * 100).toFixed(0)}%）<br>答えの道 ${P.length} マス（全体の ${((P.length / N) * 100).toFixed(0)}%）`}`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; gen(); render(); });
$('genBtn').addEventListener('click', () => { state.seed++; gen(); render(); });
$('animBtn').addEventListener('click', () => { state.anim = 0; anim.start(); });
$('solC').addEventListener('change', (e) => { state.sol = e.target.checked; render(); });
$('wR').addEventListener('input', (e) => { state.w = Math.round(Number(e.target.value)); gen(); render(); });
$('hR').addEventListener('input', (e) => { state.h = Math.round(Number(e.target.value)); gen(); render(); });
new ResizeObserver(redraw).observe(cv);
gen(); render();
window.Steps.init('maze-generator', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (num(v.w)) state.w = num(v.w); if (num(v.h)) state.h = num(v.h); if (v.sol) state.sol = v.sol === 'on'; gen(); }
  render();
});

'use strict';

/*
 * 基地局なしで届ける（メッシュ・フラッディング）。乱数で置いたスマホのうち、距離 r 以内を電波が届く組とし、リレーを 1 回ずつ本当にシミュレーションして、届いたか・送信の回数・届いた人数を数える。重複を消さないときは、受け取るたびに送り直す（10 万回で打ち切り）。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 60, r: 20, ttl: 10, p: 1, dup: true, seed: 2, pts: [], hop: [], round: 0, tx: 0, queue: [], done: false, capped: false };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(1);
function place() { const Rr = rng(state.seed); state.pts = Array.from({ length: state.n }, (_, i) => (i === 0 ? [6, 50] : i === 1 ? [94, 50] : [4 + Rr() * 92, 4 + Rr() * 92])); }
const nb = (i) => state.pts.map((p, j) => j).filter((j) => j !== i && Math.hypot(state.pts[i][0] - state.pts[j][0], state.pts[i][1] - state.pts[j][1]) <= state.r);
function reset() { R = rng(state.seed * 13); state.hop = Array(state.n).fill(-1); state.hop[0] = 0; state.round = 0; state.tx = 0; state.queue = [[0, state.ttl]]; state.done = false; state.capped = false; }
function step() {
  if (state.done) return; const next = [];
  state.queue.forEach(([i, ttl]) => { if (ttl <= 0) return; state.tx++; nb(i).forEach((j) => { const first = state.hop[j] < 0; if (first) state.hop[j] = state.round + 1; if ((first || !state.dup) && j !== 1 && R() < state.p) next.push([j, ttl - 1]); }); });
  state.round++; state.queue = next.slice(0, 100000); if (state.tx > 100000 || next.length > 100000) { state.capped = true; state.done = true; }
  if (!state.queue.length) state.done = true;
}
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W, H * 1.6) / 100, sx = W / 100, sy = H / 100, X = (p) => p[0] * sx, Y = (p) => p[1] * sy, hide = lesson.answer !== 'show';
  ctx.strokeStyle = '#e6e9ed'; state.pts.forEach((p, i) => nb(i).forEach((j) => { if (j > i) { ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(state.pts[j]), Y(state.pts[j])); ctx.stroke(); } }));
  const mx = Math.max(1, ...state.hop);
  state.pts.forEach((p, i) => { const h = state.hop[i]; ctx.fillStyle = i === 0 ? '#e2703a' : i === 1 ? '#1f7ad1' : h < 0 || hide ? '#c4ccd4' : `hsl(${20 + (h / mx) * 30},${85 - (h / mx) * 30}%,${55 + (h / mx) * 25}%)`; ctx.beginPath(); ctx.arc(X(p), Y(p), i < 2 ? 8 : 5, 0, 7); ctx.fill(); });
  ctx.fillStyle = COLORS.ink; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('送る人', X(state.pts[0]), Y(state.pts[0]) - 12); ctx.fillText('届けたい人', X(state.pts[1]), Y(state.pts[1]) - 12);
  ctx.strokeStyle = 'rgba(226,112,58,0.35)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.ellipse(X(state.pts[0]), Y(state.pts[0]), state.r * sx, state.r * sy, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', got = state.hop.filter((h) => h >= 0).length, ok = state.hop[1] >= 0;
  [['n', 'nR', 'nV', ''], ['r', 'rR', 'rV', '%'], ['ttl', 'tR', 'tV', ' 回'], ['p', 'pR', 'pV', '']].forEach(([k, r, v, u]) => { $(r).value = state[k]; $(v).textContent = `${state[k]}${u}`; }); $('dupC').checked = state.dup;
  $('sOk').textContent = hide ? '？' : ok ? `届いた（${state.hop[1]} 回目）` : state.done ? '届かない' : 'まだ'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : state.done ? 'bad' : ''}`;
  $('sTx').textContent = hide ? '？' : `${state.tx.toLocaleString()} 回${state.capped ? ' 以上' : ''}`; $('sGot').textContent = hide ? '？' : `${got} ／ ${state.n} 人`;
  const deg = state.pts.reduce((a, _, i) => a + nb(i).length, 0) / state.n;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `リレー ${state.round} 回目まで。1 人の近くにいる人は平均 ${deg.toFixed(1)} 人<br>${state.dup ? '同じメッセージを 1 回だけ送り直すので、送信は多くても人数分' : '受け取るたびに送り直すので、送信が何倍にもふえる'}${state.capped ? '<br><span class="pill warn">あふれた</span> 10 万回をこえたので止めた（ブロードキャストストーム）' : ''}`;
  redraw();
}
$('stepBtn').addEventListener('click', () => { step(); render(); });
$('runBtn').addEventListener('click', () => { for (let k = 0; k < 60 && !state.done; k++) step(); render(); });
$('resetBtn').addEventListener('click', () => { reset(); render(); });
$('newBtn').addEventListener('click', () => { state.seed++; place(); reset(); render(); });
[['n', 'nR'], ['r', 'rR'], ['ttl', 'tR'], ['p', 'pR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k === 'n') place(); reset(); render(); }));
$('dupC').addEventListener('change', (e) => { state.dup = e.target.checked; reset(); render(); });
new ResizeObserver(redraw).observe(cv);
place(); reset(); render();
window.Steps.init('mesh-flooding', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['n', 'r', 'ttl', 'p'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.dup) state.dup = v.dup === 'on'; place(); reset(); if (v.run) for (let k = 0; k < 60 && !state.done; k++) step(); }
  render();
});

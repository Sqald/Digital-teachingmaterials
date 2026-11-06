'use strict';

/*
 * ルータが経路を教え合う（応用情報 ネットワーク）。同期式の距離ベクトル（ベルマン・フォード）を本当に計算する。16 歩を無限大とする（RIP と同じ）。
 */
const { $, canvas, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const { box } = window.Net;
const INF = 16;
const EX = {
  net: { n: [['A', 0.1, 0.25], ['B', 0.38, 0.12], ['C', 0.68, 0.2], ['D', 0.9, 0.55], ['E', 0.55, 0.82], ['F', 0.2, 0.78]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 4]] },
  ring: { n: [['A', 0.5, 0.12], ['B', 0.85, 0.42], ['C', 0.7, 0.86], ['D', 0.3, 0.86], ['E', 0.15, 0.42]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  line: { n: [['A', 0.15, 0.5], ['B', 0.5, 0.5], ['C', 0.85, 0.5]], e: [[0, 1], [1, 2]] },
};
const state = { ex: 'net', nodes: [], edges: [], t: [], round: 0, changed: 0, sel: 0, sh: false, from: 0, to: 2, stable: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const alive = () => state.edges.filter((e) => !e.cut);
const nbrs = (i) => alive().flatMap((e) => (e.a === i ? [e.b] : e.b === i ? [e.a] : []));
function reset(k = state.ex) {
  state.ex = k; $('exSel').value = k; const E = EX[k]; state.nodes = E.n.map(([n, x, y]) => ({ n, x, y })); state.edges = E.e.map(([a, b]) => ({ a, b, cut: false }));
  const N = state.nodes.length; state.t = state.nodes.map((_, i) => state.nodes.map((__, d) => (d === i ? { c: 0, via: i } : { c: INF, via: null })));
  state.round = 0; state.changed = 0; state.sel = 0; state.from = 0; state.to = N - 1; state.stable = false; options();
}
function round() {
  const N = state.nodes.length, old = state.t;
  const adv = (n, d, me) => { if (state.sh && old[n][d].via === me && n !== d) return INF; return old[n][d].c; };
  const nw = state.nodes.map((_, i) => state.nodes.map((__, d) => { if (d === i) return { c: 0, via: i }; let c = INF, via = null; nbrs(i).forEach((n) => { const v = Math.min(INF, adv(n, d, i) + 1); if (v < c) { c = v; via = n; } }); return { c, via }; }));
  let ch = 0; for (let i = 0; i < N; i++) for (let d = 0; d < N; d++) if (nw[i][d].c !== old[i][d].c || nw[i][d].via !== old[i][d].via) ch++;
  state.t = nw; state.round++; state.changed = ch; state.stable = ch === 0;
}
function run() { for (let i = 0; i < 60; i++) { round(); if (state.stable) break; } }
function trace() { const out = [state.from]; let at = state.from; for (let k = 0; k < 20 && at !== state.to; k++) { const r = state.t[at][state.to]; if (r.c >= INF || r.via === null) return { ok: false, out }; at = r.via; if (out.includes(at)) { out.push(at); return { ok: false, loop: true, out }; } out.push(at); } return { ok: at === state.to, out }; }
const edgeAt = (x, y, W, H) => { let best = null, bd = 12; state.edges.forEach((e) => { const A = state.nodes[e.a], B = state.nodes[e.b], ax = A.x * W, ay = A.y * H, bx = B.x * W, by = B.y * H, l2 = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)), d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < bd) { bd = d; best = e; } }); return best; };
function draw() {
  const { ctx, W, H } = canvas(cv), T = trace(), onPath = (a, b) => T.out.some((v, i) => i && ((T.out[i - 1] === a && v === b) || (T.out[i - 1] === b && v === a)));
  state.edges.forEach((e) => { const A = state.nodes[e.a], B = state.nodes[e.b]; ctx.strokeStyle = e.cut ? '#b4471a' : onPath(e.a, e.b) && lesson.answer === 'show' ? COLORS.warm : '#7c8894'; ctx.lineWidth = onPath(e.a, e.b) && lesson.answer === 'show' ? 4 : 2; ctx.setLineDash(e.cut ? [6, 6] : []); ctx.beginPath(); ctx.moveTo(A.x * W, A.y * H); ctx.lineTo(B.x * W, B.y * H); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; if (e.cut) { ctx.fillStyle = '#b4471a'; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✕', (A.x + B.x) * W / 2, (A.y + B.y) * H / 2); } });
  state.nodes.forEach((d, i) => { const s = 21; ctx.fillStyle = i === state.sel ? '#fff0b3' : '#e3effb'; ctx.strokeStyle = i === state.sel ? '#b58900' : COLORS.main; ctx.lineWidth = i === state.sel ? 3 : 1.5; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, s, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.ink; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.n, d.x * W, d.y * H); });
}
const redraw = redrawer(draw);
function options() { const o = state.nodes.map((d, i) => `<option value="${i}">${d.n}</option>`).join(''); $('fromSel').innerHTML = o; $('toSel').innerHTML = o; }
function update() {
  const me = state.sel, hide = lesson.answer !== 'show';
  $('tbTitle').textContent = `${state.nodes[me].n} の持っている表（丸を押すと切りかえ）`;
  $('tb').innerHTML = `<tr><th>あて先</th><th class="num">歩数</th><th>次に渡す先</th></tr>${state.t[me].map((r, d) => `<tr><td>${state.nodes[d].n}</td><td class="num ${r.c >= INF ? 'bad' : ''}">${hide && d !== me ? '？' : r.c >= INF ? '届かない' : r.c}</td><td>${d === me ? '自分' : hide ? '？' : r.via === null ? '—' : state.nodes[r.via].n}</td></tr>`).join('')}`;
  const count = state.edges.filter((e) => e.cut).length;
  $('msg').innerHTML = state.stable ? `<span class="pill ok">落ち着いた</span> ${state.round} 回で表が変わらなくなった。${count ? '切れた線を、どう避けている？' : '線を押して切ってみよう。'}` : state.round === 0 ? 'はじめは自分しか知らない。「1 回教え合う」を押すと？ 線を押すと切れる／つながる。' : `${state.round} 回目：${state.changed} 行が変わった。`;
  $('fromSel').value = state.from; $('toSel').value = state.to;
  const T = trace(); $('path').innerHTML = hide ? '道順は？（答えを開くと出る）' : T.ok ? `${T.out.map((i) => state.nodes[i].n).join(' → ')}（${T.out.length - 1} 歩）` : T.loop ? `<span class="pill warn">ぐるぐる回る</span> ${T.out.map((i) => state.nodes[i].n).join(' → ')}` : `<span class="pill warn">まだ届かない</span> ${T.out.map((i) => state.nodes[i].n).join(' → ')} で行き止まり`;
  $('sR').textContent = `${state.round} 回`; $('sC').textContent = `${state.changed} 行`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, W = r.width, H = r.height, n = state.nodes.findIndex((d) => Math.hypot(d.x * W - x, d.y * H - y) < 24); if (n >= 0) { state.sel = n; update(); return; } const ed = edgeAt(x, y, W, H); if (ed && !lesson.cutLock) { ed.cut = !ed.cut; state.stable = false; state.changed = 0; update(); } });
$('stepBtn').addEventListener('click', () => { round(); update(); });
$('runBtn').addEventListener('click', () => { run(); update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('exSel').addEventListener('change', (e) => { reset(e.target.value); update(); });
$('shChk').addEventListener('change', (e) => { state.sh = e.target.checked; update(); });
$('fromSel').addEventListener('change', (e) => { state.from = Number(e.target.value); update(); });
$('toSel').addEventListener('change', (e) => { state.to = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(cv);
reset('net'); update();
window.Steps.init('distance-vector', (v, { entered }) => {
  lesson.answer = v.answer; lesson.cutLock = v.cutLock;
  if (entered) { if (v.ex) reset(v.ex); if (v.sh) { state.sh = v.sh === 'on'; $('shChk').checked = state.sh; } if (v.start === 'run') run(); if (v.start === 'cut') { run(); const last = state.edges[state.edges.length - 1]; last.cut = true; state.stable = false; state.changed = 0; } }
  update();
});

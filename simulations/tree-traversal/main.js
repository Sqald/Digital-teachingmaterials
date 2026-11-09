'use strict';

/*
 * 木のなぞり方。二分木の前順・中順・後順・幅優先の順番を本当に計算し、押した節の順番と照らし合わせる。木のまわりをなぞる線（オイラーツアー）をアニメーションし、それぞれのなぞり方で書きとる位置（左・下・右）を示す。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const TREES = {
  abc: ['アルファベットの木', ['A', ['B', ['D'], ['E', ['H'], null]], ['C', ['F'], ['G', null, ['I']]]]],
  expr: ['数式 (a＋b)×(c−d) の木', ['×', ['＋', ['a'], ['b']], ['−', ['c'], ['d']]]],
  expr2: ['数式 a＋b×c−d の木', ['−', ['＋', ['a'], ['×', ['b'], ['c']]], ['d']]],
  bst: ['二分探索木', ['50', ['30', ['20'], ['40']], ['70', ['60'], ['80', null, ['90']]]]],
};
const state = { ord: 'pre', tree: 'abc', picks: [], tour: -1, nodes: [], root: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function build(t, d = 0) { if (!t) return null; const n = { v: t[0], l: build(t[1], d + 1), r: build(t[2], d + 1), d, id: 0 }; return n; }
function layout() { const nodes = []; let x = 0; const io = (n) => { if (!n) return; io(n.l); n.x = x++; nodes.push(n); io(n.r); }; io(state.root); nodes.forEach((n, i) => { n.id = i; }); state.nodes = nodes; }
function order(kind) { const out = []; const pre = (n) => { if (!n) return; out.push(n); pre(n.l); pre(n.r); }, ino = (n) => { if (!n) return; ino(n.l); out.push(n); ino(n.r); }, post = (n) => { if (!n) return; post(n.l); post(n.r); out.push(n); }; if (kind === 'pre') pre(state.root); if (kind === 'in') ino(state.root); if (kind === 'post') post(state.root); if (kind === 'level') { const q = [state.root]; while (q.length) { const n = q.shift(); out.push(n); if (n.l) q.push(n.l); if (n.r) q.push(n.r); } } return out; }
function setTree(t) { state.root = build(t); layout(); state.picks = []; state.tour = -1; }
function rndTree() { const R = rng(Date.now() % 1000), L = 'ABCDEFGHIJ'; let k = 0; const mk = (d) => { if (k >= 9 || (d > 0 && R() < 0.15 + d * 0.15)) return null; const v = L[k++]; return [v, mk(d + 1), mk(d + 1)]; }; return mk(0); }
let P = null;
function tourPoints() { const pts = []; const R = P.R + 9; const go = (n) => { const [x, y] = P.pos(n); const arc = (a0, a1, tag) => { for (let k = 0; k <= 6; k++) { const a = a0 + ((a1 - a0) * k) / 6; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R, k === 3 ? tag : null, n]); } }; arc(-Math.PI * 0.5 - 0.6, -Math.PI, 'pre'); if (n.l) go(n.l); arc(Math.PI * 0.75, Math.PI * 0.25, 'in'); if (n.r) go(n.r); arc(0, -Math.PI * 0.5 + 0.6, 'post'); }; go(state.root); return pts; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', N = state.nodes.length, depth = Math.max(...state.nodes.map((n) => n.d)) + 1, R = Math.max(12, Math.min(20, W / N / 2.6));
  P = { R, pos: (n) => [30 + ((n.x + 0.5) / N) * (W - 60), 30 + (n.d * (H - 60)) / Math.max(1, depth - 1)] };
  state.nodes.forEach((n) => { [n.l, n.r].forEach((c) => { if (c) { const [x1, y1] = P.pos(n), [x2, y2] = P.pos(c); ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); } }); });
  if (state.tour >= 0) { const pts = tourPoints(), k = Math.min(pts.length - 1, state.tour); ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.beginPath(); pts.slice(0, k + 1).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; pts.slice(0, k + 1).forEach(([x, y, tag]) => { if (tag === state.ord) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); } }); const [px, py] = pts[k]; ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); }
  state.nodes.forEach((n) => { const [x, y] = P.pos(n), pi = state.picks.indexOf(n.id); ctx.fillStyle = pi >= 0 ? '#e1eefb' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#1f2933'; ctx.font = `700 ${R * 0.8}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(n.v, x, y + R * 0.28); if (pi >= 0) { ctx.fillStyle = COLORS.main; ctx.font = '700 11px sans-serif'; ctx.fillText(pi + 1, x + R, y - R + 2); } });
}
const redraw = redrawer(draw);
const anim = loop(() => { const n = tourPoints().length; state.tour = Math.min(n - 1, state.tour + 1); redraw(); if (state.tour >= n - 1) { $('showBtn').textContent = 'なぞる線を動かす'; return false; } });
function exprStr(kind) { const O = order(kind).map((n) => n.v); if (kind !== 'in' || !/[＋−×÷]/.test(state.root.v)) return O.join(' '); const f = (n) => (!n.l && !n.r ? n.v : `(${f(n.l)} ${n.v} ${f(n.r)})`); return f(state.root).replace(/^\((.*)\)$/, '$1'); }
function render() {
  const hide = lesson.answer !== 'show', want = order(state.ord), got = state.picks.map((i) => state.nodes[i]), okN = got.filter((n, i) => want[i] === n).length, done = got.length === want.length;
  $('ans').textContent = `自分の答え：${got.map((n) => n.v).join(' ') || '（節を順に押そう）'}`;
  $('sOk').textContent = !got.length ? '—' : hide && !done ? '？' : okN === got.length ? (done ? '全部正しい！' : 'ここまで正しい') : `${okN + 1} 番目がちがう`; $('sOk').className = `v ${!got.length || (hide && !done) ? '' : okN === got.length ? 'good' : 'bad'}`;
  $('sN').textContent = `${okN} ／ ${want.length}`;
  const isExpr = /[＋−×÷]/.test(state.root.v);
  $('calc').innerHTML = hide && !done ? '全部押すと答えが出る。' : `前順：${order('pre').map((n) => n.v).join(' ')}<br>中順：${order('in').map((n) => n.v).join(' ')}<br>後順：${order('post').map((n) => n.v).join(' ')}<br>段ごと：${order('level').map((n) => n.v).join(' ')}${isExpr ? `<br>中順をかっこつきで：${exprStr('in')}<br>後順＝逆ポーランド記法、前順＝ポーランド記法` : ''}`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { if (!P) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, n = state.nodes.find((q) => { const [qx, qy] = P.pos(q); return Math.hypot(qx - x, qy - y) < P.R + 4; }); if (!n || state.picks.includes(n.id)) return; state.picks.push(n.id); render(); });
const setOrd = seg('ordSeg', (v) => { state.ord = v; state.picks = []; render(); });
$('treeSel').innerHTML = Object.entries(TREES).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('treeSel').addEventListener('change', (e) => { state.tree = e.target.value; setTree(TREES[state.tree][1]); render(); });
$('undoBtn').addEventListener('click', () => { state.picks.pop(); render(); });
$('clrBtn').addEventListener('click', () => { state.picks = []; render(); });
$('showBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('showBtn').textContent = 'なぞる線を動かす'; return; } state.tour = 0; anim.start(); $('showBtn').textContent = '止める'; });
$('rndBtn').addEventListener('click', () => { setTree(rndTree()); render(); });
new ResizeObserver(redraw).observe(cv);
setTree(TREES.abc[1]); render();
window.Steps.init('tree-traversal', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); if (v.tree && TREES[v.tree]) { state.tree = v.tree; $('treeSel').value = v.tree; setTree(TREES[v.tree][1]); } if (v.ord) { state.ord = v.ord; setOrd(v.ord); } state.picks = []; state.tour = v.tour === 'full' ? tourPoints().length - 1 : -1; }
  render();
});

'use strict';

/*
 * メモリの後始末（ガベージコレクション）。変数（根）とオブジェクトの参照のグラフを作り、矢印を切る・つなぐ操作で、参照カウント方式（0 になったらすぐ回収、連鎖して回収）と、マーク＆スイープ方式（根から幅優先で印をつけ、印のないものを回収）を本当に動かす。到達できないのに残っているもの（リーク）を数える。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = {
  chain: ['くさり', [['a', 'A'], ['b', 'C']], [['A', 'B'], ['B', 'D'], ['C', 'D'], ['C', 'E']]],
  cycle: ['輪になったデータ', [['a', 'A'], ['b', 'E']], [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'B'], ['E', 'F']]],
  tree: ['木', [['a', 'A']], [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'F']]],
};
const POS = { A: [0.32, 0.22], B: [0.52, 0.22], C: [0.72, 0.22], D: [0.62, 0.62], E: [0.42, 0.62], F: [0.82, 0.62], G: [0.92, 0.22], H: [0.22, 0.62], I: [0.32, 0.88], J: [0.6, 0.88], K: [0.85, 0.88] };
const state = { mode: 'rc', tool: 'cut', roots: [], objs: [], refs: [], freed: 0, sel: null, mark: null, next: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function load(k) { const [, roots, refs] = PRE[k]; const names = new Set([...roots.map((r) => r[1]), ...refs.flat()]); state.objs = [...names].filter(Boolean).sort().map((n) => ({ id: n, alive: true })); state.roots = [{ id: 'a', to: null }, { id: 'b', to: null }, { id: 'c', to: null }]; roots.forEach(([r, o]) => { state.roots.find((x) => x.id === r).to = o; }); state.refs = refs.map(([f, t]) => ({ f, t })); state.freed = 0; state.mark = null; state.sel = null; state.next = state.objs.length; }
const obj = (id) => state.objs.find((o) => o.id === id && o.alive);
const count = (id) => state.roots.filter((r) => r.to === id).length + state.refs.filter((e) => e.t === id && obj(e.f)).length;
function reachable() { const seen = new Set(), q = state.roots.map((r) => r.to).filter((x) => x && obj(x)); q.forEach((x) => seen.add(x)); const order = [...q]; while (q.length) { const x = q.shift(); state.refs.filter((e) => e.f === x).forEach((e) => { if (!seen.has(e.t) && obj(e.t)) { seen.add(e.t); q.push(e.t); order.push(e.t); } }); } return { seen, order }; }
function rcCollect() { const gone = []; let again = true; while (again) { again = false; state.objs.forEach((o) => { if (o.alive && count(o.id) === 0) { o.alive = false; gone.push(o.id); again = true; } }); } state.refs = state.refs.filter((e) => obj(e.f) && obj(e.t)); state.freed += gone.length; return gone; }
function after(desc) { if (state.mode === 'rc') { const g = rcCollect(); say(`${desc}${g.length ? ` → 数が 0 になった ${g.join('・')} をすぐ片づけた` : ''}`); } else say(`${desc}（マーク＆スイープは、実行するまで片づけない）`); state.mark = null; render(); }
function say(t) { $('msg').innerHTML = t; }
let G = null;
const P = (id) => { const r = state.roots.find((x) => x.id === id); if (r) { const i = state.roots.indexOf(r); return [G.W * 0.07, G.H * (0.2 + i * 0.3)]; } const p = POS[id] || [0.5, 0.5]; return [p[0] * G.W, p[1] * G.H]; };
function edges() { const E = []; state.roots.forEach((r) => { if (r.to && obj(r.to)) E.push({ root: true, f: r.id, t: r.to }); }); state.refs.forEach((e) => { if (obj(e.f) && obj(e.t)) E.push({ f: e.f, t: e.t }); }); return E; }
function geom(e) { const R = Math.min(22, G.W / 30), [x1, y1] = P(e.f), [x2, y2] = P(e.t), dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy) || 1, ux = dx / Ln, uy = dy / Ln, back = !e.root && state.refs.some((q) => q.f === e.t && q.t === e.f), off = back ? 8 : 0; return [x1 + ux * (e.root ? 18 : R) - uy * off, y1 + uy * (e.root ? 18 : R) + ux * off, x2 - ux * (R + 2) - uy * off, y2 - uy * (R + 2) + ux * off]; }
function draw() {
  const { ctx, W, H } = canvas(cv); G = { W, H }; const hide = lesson.answer !== 'show', R = Math.min(22, W / 30), reach = reachable().seen;
  edges().forEach((e) => { const [sx, sy, ex, ey] = geom(e), Ln = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / Ln, uy = (ey - sy) / Ln; ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - ux * 9 - uy * 4, ey - uy * 9 + ux * 4); ctx.lineTo(ex - ux * 9 + uy * 4, ey - uy * 9 - ux * 4); ctx.fill(); });
  ctx.lineWidth = 1;
  state.roots.forEach((r) => { const [x, y] = P(r.id); ctx.fillStyle = state.sel === r.id ? COLORS.warm : '#ffe6d5'; ctx.strokeStyle = '#b4521f'; ctx.fillRect(x - 18, y - 13, 36, 26); ctx.strokeRect(x - 18, y - 13, 36, 26); ctx.fillStyle = '#1f2933'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(r.id, x, y + 5); ctx.font = '9px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.fillText('変数', x, y - 16); });
  state.objs.forEach((o) => { if (!o.alive) return; const [x, y] = P(o.id), leak = !reach.has(o.id), marked = state.mark && state.mark.includes(o.id); ctx.fillStyle = state.sel === o.id ? COLORS.warm : !hide && leak ? '#fbe3e0' : marked ? '#dcf1e5' : '#e1eefb'; ctx.strokeStyle = !hide && leak ? '#c0392b' : '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#1f2933'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(o.id, x, y + 5);
    if (state.mode === 'rc') { ctx.fillStyle = '#fff'; ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.arc(x + R * 0.8, y - R * 0.8, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.main; ctx.font = '700 10px sans-serif'; ctx.fillText(hide ? '?' : count(o.id), x + R * 0.8, y - R * 0.8 + 4); }
    if (marked) { ctx.fillStyle = '#23885b'; ctx.font = '700 10px sans-serif'; ctx.fillText(`印 ${state.mark.indexOf(o.id) + 1}`, x, y + R + 12); }
    if (!hide && leak) { ctx.fillStyle = '#c0392b'; ctx.font = '10px sans-serif'; ctx.fillText('ごみ', x, y + R + 12); } });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', reach = reachable().seen, live = state.objs.filter((o) => o.alive), leak = live.filter((o) => !reach.has(o.id));
  $('sU').textContent = `${live.length} 個`; $('sF').textContent = `${state.freed} 個`; $('sL').textContent = hide ? '？' : `${leak.length} 個`; $('sL').className = `v ${hide ? '' : leak.length ? 'bad' : 'good'}`;
  $('gcBtn').style.display = state.mode === 'ms' ? '' : 'none';
  $('calc').innerHTML = hide ? 'どれがごみになる？ 予想してから開こう。' : state.mode === 'rc' ? `丸の右上の数 ＝ 指している矢印の本数${leak.length ? `<br><span style="color:#c0392b">${leak.map((o) => o.id).join('・')} は変数からたどれないのに、数が 0 にならないので残っている</span>` : ''}` : `変数からたどれるもの：${[...reach].join('・') || 'なし'}${leak.length ? `<br>マーク＆スイープを実行すると ${leak.map((o) => o.id).join('・')} を片づける` : ''}`;
  redraw();
}
function hitEdge(x, y) { let best = null, bd = 10; edges().forEach((e) => { const [x1, y1, x2, y2] = geom(e), dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - x1 - t * dx, y - y1 - t * dy); if (d < bd) { bd = d; best = e; } }); return best; }
function hitNode(x, y) { const R = Math.min(22, G.W / 30) + 4; const r = state.roots.find((q) => { const [px, py] = P(q.id); return Math.abs(px - x) < 20 && Math.abs(py - y) < 15; }); if (r) return r.id; const o = state.objs.find((q) => q.alive && Math.hypot(P(q.id)[0] - x, P(q.id)[1] - y) < R); return o ? o.id : null; }
cv.addEventListener('pointerdown', (e) => { if (!G) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (state.tool === 'cut') { const ed = hitEdge(x, y); if (!ed) return; if (ed.root) state.roots.find((q) => q.id === ed.f).to = null; else state.refs = state.refs.filter((q) => !(q.f === ed.f && q.t === ed.t)); after(`${ed.f} → ${ed.t} の矢印を切った`); return; }
  const n = hitNode(x, y); if (!n) { state.sel = null; render(); return; } if (!state.sel) { state.sel = n; say(`${n} を選んだ。次に指す先のオブジェクトを押そう`); render(); return; }
  const isRoot = state.roots.some((q) => q.id === n); if (isRoot) { state.sel = n; render(); return; } const from = state.sel; state.sel = null;
  const root = state.roots.find((q) => q.id === from); if (root) { root.to = n; after(`変数 ${from} が ${n} を指すようにした（前の矢印は消える）`); } else if (!state.refs.some((q) => q.f === from && q.t === n)) { state.refs.push({ f: from, t: n }); after(`${from} → ${n} の矢印をつないだ`); } else render(); });
$('newBtn').addEventListener('click', () => { const id = 'ABCDEFGHIJK'.split('').find((c) => !state.objs.some((o) => o.id === c && o.alive)); if (!id) return say('もう置く場所がない。'); state.objs = state.objs.filter((o) => o.id !== id); state.objs.push({ id, alive: true }); state.roots.find((q) => q.id === 'a').to = id; after(`新しいオブジェクト ${id} を作って変数 a に入れた`); });
$('gcBtn').addEventListener('click', () => { const { seen, order } = reachable(); const gone = state.objs.filter((o) => o.alive && !seen.has(o.id)); gone.forEach((o) => { o.alive = false; }); state.refs = state.refs.filter((e) => obj(e.f) && obj(e.t)); state.freed += gone.length; state.mark = order; say(`マーク：変数からたどって ${order.join(' → ') || 'なし'} に印をつけた。スイープ：印のない ${gone.map((o) => o.id).join('・') || 'もの（なし）'} を片づけた`); render(); });
const setMode = seg('gcSeg', (v) => { state.mode = v; state.mark = null; if (v === 'rc') { const g = rcCollect(); if (g.length) say(`参照カウントにした → 数が 0 の ${g.join('・')} を片づけた`); } render(); });
seg('toolSeg', (v) => { state.tool = v; state.sel = null; say(v === 'cut' ? '矢印を押すと切れる。' : '指す元（変数かオブジェクト）を押して、次に指す先を押す。'); render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { load(e.target.value); say('お手本を入れた。'); render(); });
new ResizeObserver(redraw).observe(cv);
load('chain'); render(); say('矢印を押すと切れる。どのオブジェクトが片づけられるか見よう。');
window.Steps.init('garbage-collection', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { load(v.pre); $('preSel').value = v.pre; } if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.cut) { String(v.cut).split(/[\s,、]+/).forEach((p) => { const m = p.match(/^(\w)-?>?(\w)$/); if (!m) return; const r = state.roots.find((q) => q.id === m[1]); if (r && r.to === m[2]) r.to = null; else state.refs = state.refs.filter((q) => !(q.f === m[1] && q.t === m[2])); }); if (state.mode === 'rc') rcCollect(); } if (v.run && state.mode === 'ms') $('gcBtn').click(); }
  render();
});

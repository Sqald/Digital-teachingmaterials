'use strict';

/*
 * 分類木（情報Ⅱ (3)）。ジニ不純度を計算し、生徒が選んだ項目としきい値で葉を分ける。データは式と乱数で作った架空のもの。
 */
const { $, canvas, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const DS = {
  drink: { feats: [['気温', 5, 35], ['湿度', 20, 90], ['列の長さ', 0, 15]], classes: ['温かい飲み物', 'ジュース', 'かき氷'], gen: (R) => { const t = 5 + R() * 30, h = 20 + R() * 70, q = R() * 15; let c = t < 15 ? 0 : t < 27 ? 1 : 2; if (t >= 22 && h > 70) c = 2; if (R() < 0.08) c = R.int(3); return [t, h, q, c]; } },
  iris: { feats: [['花びらの長さ', 1, 7], ['花びらの幅', 0, 2.6], ['がくの長さ', 4, 8]], classes: ['A 種', 'B 種', 'C 種'], gen: (R) => { const c = R.int(3), l = [1.5, 4.3, 5.6][c] + R.normal() * [0.2, 0.5, 0.55][c], w = [0.3, 1.3, 2][c] + R.normal() * [0.1, 0.2, 0.28][c], s = [5, 5.9, 6.6][c] + R.normal() * 0.5; return [l, Math.max(0, w), s, c]; } },
};
const COL = [COLORS.main, COLORS.warm, COLORS.second];
const state = { ds: 'drink', view: 'tree', train: [], test: [], root: null, sel: null, feat: 0, th: 20 };
const lesson = { answer: 'show' };
const cv = $('cv');
const counts = (rows, k) => { const c = new Array(k).fill(0); rows.forEach((r) => { c[r[3]]++; }); return c; };
const gini = (rows, k) => { if (!rows.length) return 0; const c = counts(rows, k), n = rows.length; return 1 - c.reduce((s, x) => s + (x / n) ** 2, 0); };
const leaf = (rows, depth) => ({ rows, depth, feat: null, th: null, yes: null, no: null });
const major = (rows, k) => { const c = counts(rows, k); return c.indexOf(Math.max(...c)); };
function leaves(n, out = []) { if (!n.yes) out.push(n); else { leaves(n.yes, out); leaves(n.no, out); } return out; }
const maxDepth = (n) => (n.yes ? Math.max(maxDepth(n.yes), maxDepth(n.no)) : n.depth);
function classify(n, x) { while (n.yes) n = x[n.feat] < n.th ? n.yes : n.no; return major(n.rows, DS[state.ds].classes.length); }
const acc = (set) => (set.length ? set.filter((x) => classify(state.root, x) === x[3]).length / set.length : 0);
function reset() { state.root = leaf(state.train, 0); state.sel = state.root; state.feat = 0; const f = DS[state.ds].feats[0]; state.th = (f[1] + f[2]) / 2; }
function setDs(id) { state.ds = id; const R = rng(id.length * 11), R2 = rng(id.length * 19 + 2); state.train = Array.from({ length: 150 }, () => DS[id].gen(R)); state.test = Array.from({ length: 150 }, () => DS[id].gen(R2)); reset(); }
function gain(rows, f, th, k) { const a = rows.filter((x) => x[f] < th), b = rows.filter((x) => x[f] >= th); if (!a.length || !b.length) return { g: -1, a, b }; const w = (a.length * gini(a, k) + b.length * gini(b, k)) / rows.length; return { g: gini(rows, k) - w, a, b, w }; }
function bestFor(n, f, k) { const vals = [...new Set(n.rows.map((x) => x[f]))].sort((p, q) => p - q); let best = { g: -1, th: null }; for (let i = 0; i + 1 < vals.length; i++) { const t = (vals[i] + vals[i + 1]) / 2, g = gain(n.rows, f, t, k).g; if (g > best.g) best = { g, th: t }; } return best; }
function layoutTree(n, x0, x1, y, dy, pos = []) { pos.push({ n, x: (x0 + x1) / 2, y }); if (n.yes) { const m = (x0 + x1) / 2; layoutTree(n.yes, x0, m, y + dy, dy, pos); layoutTree(n.no, m, x1, y + dy, dy, pos); } return pos; }
let hits = [];
function draw() {
  const { ctx, W, H } = canvas(cv), D = DS[state.ds], k = D.classes.length, hidden = lesson.answer !== 'show'; hits = [];
  if (state.view === 'tree') {
    const dep = maxDepth(state.root) + 1, dy = Math.min(92, (H - 60) / Math.max(1, dep)), pos = layoutTree(state.root, 0, W, 26, dy);
    pos.forEach((p) => { if (p.n.yes) [p.n.yes, p.n.no].forEach((c, i) => { const q = pos.find((z) => z.n === c); ctx.strokeStyle = COLORS.soft; ctx.beginPath(); ctx.moveTo(p.x, p.y + 18); ctx.lineTo(q.x, q.y - 18); ctx.stroke(); ctx.fillStyle = i ? COLORS.red : COLORS.second; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(i ? 'いいえ' : 'はい', (p.x + q.x) / 2 + (i ? 12 : -12), (p.y + q.y) / 2); }); });
    pos.forEach((p) => {
      const n = p.n, isLeaf = !n.yes, w = Math.min(150, Math.max(70, W / (2 ** n.depth) - 6)), h = 36, c = counts(n.rows, k), m = major(n.rows, k);
      ctx.fillStyle = n === state.sel ? '#fff3b8' : isLeaf ? '#f6f7f9' : '#fff'; ctx.strokeStyle = n === state.sel ? COLORS.warm : COLORS.ink; ctx.lineWidth = n === state.sel ? 2.5 : 1; ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 18, w, h, 6); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isLeaf ? `→ ${D.classes[m]}` : `${D.feats[n.feat][0]} < ${n.th.toFixed(1)} ?`, p.x, p.y - 8);
      let bx = p.x - w / 2 + 4; const bw = w - 8; c.forEach((v, i) => { const dx = n.rows.length ? (bw * v) / n.rows.length : 0; ctx.fillStyle = COL[i]; ctx.fillRect(bx, p.y + 3, dx, 9); bx += dx; });
      if (isLeaf) hits.push({ n, x: p.x - w / 2, y: p.y - 18, w, h });
    });
  } else {
    const fx = 0, fy = 1, [fxn, xa, xb] = D.feats[fx], [fyn, ya, yb] = D.feats[fy], L = 44, B = 34, T = 8, X = (v) => L + ((v - xa) / (xb - xa)) * (W - L - 10), Y = (v) => H - B - ((v - ya) / (yb - ya)) * (H - B - T);
    const step = 5; for (let px = L; px < W - 10; px += step) for (let py = T; py < H - B; py += step) { const vx = xa + ((px - L) / (W - L - 10)) * (xb - xa), vy = ya + ((H - B - py) / (H - B - T)) * (yb - ya), med = D.feats.map((f, i) => (i === 0 ? vx : i === 1 ? vy : (f[1] + f[2]) / 2)), c = classify(state.root, med); ctx.fillStyle = ['#dcebfa', '#fde7db', '#dcf1e5'][c]; ctx.fillRect(px, py, step, step); }
    state.train.forEach((r) => { ctx.fillStyle = COL[r[3]]; ctx.beginPath(); ctx.arc(X(r[0]), Y(r[1]), 3, 0, 7); ctx.fill(); });
    ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(fxn, L + (W - L) / 2, H - 8); ctx.save(); ctx.translate(12, H / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(fyn, 0, 0); ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.font = `11px ${FONT}`; let lx = 6; D.classes.forEach((c, i) => { ctx.fillStyle = COL[i]; ctx.fillRect(lx, H - 12, 10, 10); ctx.fillStyle = COLORS.ink; ctx.fillText(c, lx + 13, H - 3); lx += 90; });
}
const redraw = redrawer(draw);
function update() {
  const D = DS[state.ds], k = D.classes.length, n = state.sel, hidden = lesson.answer !== 'show', f = D.feats[state.feat];
  $('dsSel').value = state.ds;
  $('featSel').innerHTML = D.feats.map((x, i) => `<option value="${i}" ${i === state.feat ? 'selected' : ''}>${x[0]}</option>`).join('');
  $('thR').min = f[1]; $('thR').max = f[2]; $('thR').step = (f[2] - f[1]) / 50; $('thR').value = state.th; $('thV').textContent = Number(state.th.toFixed(1));
  $('selLabel').textContent = n ? `選んだ葉：${n.rows.length} 件（不純度 ${gini(n.rows, k).toFixed(3)}）` : '葉を選ぼう';
  if (n) { const g = gain(n.rows, state.feat, state.th, k); $('split').innerHTML = g.g < 0 ? '片方が空になる。しきい値を動かそう。' : `はい ${g.a.length} 件（不純度 ${gini(g.a, k).toFixed(3)}）／いいえ ${g.b.length} 件（不純度 ${gini(g.b, k).toFixed(3)}）<br>不純度の下がり ＝ ${gini(n.rows, k).toFixed(3)} − ${g.w.toFixed(3)} ＝ <b>${g.g.toFixed(3)}</b>`; }
  hideable($('trA'), `${Math.round(acc(state.train) * 100)}%`, hidden); hideable($('teA'), `${Math.round(acc(state.test) * 100)}%`, hidden);
  $('leaves').textContent = `${leaves(state.root).length} 枚`; $('depth').textContent = `${maxDepth(state.root)} 段`;
  redraw();
}
function apply(n, f, th) { const a = n.rows.filter((x) => x[f] < th), b = n.rows.filter((x) => x[f] >= th); if (!a.length || !b.length) return false; n.feat = f; n.th = th; n.yes = leaf(a, n.depth + 1); n.no = leaf(b, n.depth + 1); return true; }
$('applyBtn').addEventListener('click', () => { const n = state.sel; if (n && apply(n, state.feat, state.th)) { state.sel = n.yes; } update(); });
$('bestBtn').addEventListener('click', () => { const n = state.sel; if (!n) return; const k = DS[state.ds].classes.length, b = bestFor(n, state.feat, k); if (b.th !== null) state.th = b.th; update(); });
$('autoBtn').addEventListener('click', () => { const k = DS[state.ds].classes.length; for (const n of leaves(state.root)) { if (n.rows.length < 4 || gini(n.rows, k) < 1e-6) continue; let best = { g: 0 }, bf = -1; DS[state.ds].feats.forEach((_, f) => { const b = bestFor(n, f, k); if (b.g > best.g) { best = b; bf = f; } }); if (bf >= 0) apply(n, bf, best.th); } state.sel = leaves(state.root)[0]; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('dsSel').addEventListener('change', (e) => { setDs(e.target.value); update(); });
$('featSel').addEventListener('change', (e) => { state.feat = Number(e.target.value); const f = DS[state.ds].feats[state.feat]; state.th = (f[1] + f[2]) / 2; update(); });
range('thR', (v) => { state.th = v; update(); });
const setView = seg('viewSeg', (v) => { state.view = v; redraw(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hits.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (h) { state.sel = h.n; update(); } });
new ResizeObserver(redraw).observe(cv);
setDs('drink'); update();
window.Steps.init('decision-tree', (v, { entered }) => {
  if (entered) { if (v.ds) setDs(v.ds); if (v.view) { state.view = v.view; setView(v.view); } if (v.reset) reset(); }
  lesson.answer = v.answer;
  update();
});

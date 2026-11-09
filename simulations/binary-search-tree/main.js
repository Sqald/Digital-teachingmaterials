'use strict';

/*
 * 二分探索木。数を本当に入れ・探し・消して（子が 2 つのときは右の部分木の最小で置きかえる）、木をかく。高さ、すべての数を探すときの平均比較回数、完全にバランスした木の高さ ⌈log₂(n＋1)⌉ をくらべる。中順になぞると小さい順にならぶことも示す。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { root: null, path: [], seed: 3, found: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const node = (k) => ({ k, l: null, r: null });
function insert(k) { if (!state.root) { state.root = node(k); return [state.root]; } let t = state.root; const path = [t]; while (true) { if (k === t.k) return null; const d = k < t.k ? 'l' : 'r'; if (!t[d]) { t[d] = node(k); path.push(t[d]); return path; } t = t[d]; path.push(t); } }
function search(k) { let t = state.root; const path = []; while (t) { path.push(t); if (k === t.k) return { path, ok: true }; t = k < t.k ? t.l : t.r; } return { path, ok: false }; }
function remove(k) { const rm = (t, k) => { if (!t) return null; if (k < t.k) t.l = rm(t.l, k); else if (k > t.k) t.r = rm(t.r, k); else { if (!t.l) return t.r; if (!t.r) return t.l; let m = t.r; while (m.l) m = m.l; t.k = m.k; t.r = rm(t.r, m.k); } return t; }; state.root = rm(state.root, k); }
const height = (t) => (t ? 1 + Math.max(height(t.l), height(t.r)) : 0);
const inorder = (t, out = []) => { if (t) { inorder(t.l, out); out.push(t.k); inorder(t.r, out); } return out; };
const depthSum = (t, d = 1) => (t ? d + depthSum(t.l, d + 1) + depthSum(t.r, d + 1) : 0);
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', keys = inorder(state.root), n = keys.length, hgt = height(state.root); if (!n) { ctx.fillStyle = '#9aa5b1'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('数を入れよう', W / 2, H / 2); return; }
  const xs = new Map(keys.map((k, i) => [k, 20 + ((i + 0.5) / n) * (W - 40)])), dy = Math.min(60, (H - 40) / Math.max(1, hgt - 1 || 1)), R = Math.max(7, Math.min(15, (W - 40) / n / 2.2)), pos = new Map();
  const place = (t, d) => { if (!t) return; pos.set(t, [xs.get(t.k), 20 + d * dy]); place(t.l, d + 1); place(t.r, d + 1); }; place(state.root, 0);
  const onPath = new Set(hide ? [] : state.path);
  ctx.lineWidth = 1.5; pos.forEach(([x, y], t) => { ['l', 'r'].forEach((d) => { if (t[d]) { const [x2, y2] = pos.get(t[d]); ctx.strokeStyle = onPath.has(t) && onPath.has(t[d]) ? COLORS.warm : '#9aa5b1'; ctx.lineWidth = onPath.has(t) && onPath.has(t[d]) ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); } }); }); ctx.lineWidth = 1;
  pos.forEach(([x, y], t) => { ctx.fillStyle = state.found === t && !hide ? '#23885b' : onPath.has(t) ? '#ffe6d5' : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = state.found === t && !hide ? '#fff' : '#1f2933'; ctx.font = `700 ${Math.max(8, R * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(t.k, x, y + R * 0.3); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', keys = inorder(state.root), n = keys.length, hgt = height(state.root), best = n ? Math.ceil(Math.log2(n + 1)) : 0;
  $('sN').textContent = `${n} 個`; $('sH').textContent = hide ? '？' : `${hgt} 段`; $('sAvg').textContent = hide ? '？' : n ? `${(depthSum(state.root) / n).toFixed(2)} 回` : '—';
  $('calc').innerHTML = hide ? '木の高さと探す手間を予想してから開こう。' : `バランスのよい木なら高さ ⌈log₂(${n}＋1)⌉ ＝ ${best} 段${n ? `、この木は ${hgt} 段` : ''}<br>一番深い数を探すと ${hgt} 回比べる（端から順に探すと最大 ${n} 回）<br>左 → 自分 → 右 の順（中順）になぞると：${keys.slice(0, 20).join(' ')}${n > 20 ? ' …' : ''}`;
  redraw();
}
const say = (t) => { $('msg').innerHTML = t; };
const val = () => { const k = num($('kIn').value); return k === null ? null : Math.round(k); };
$('insBtn').addEventListener('click', () => { const k = val(); if (k === null) return; const p = insert(k); if (!p) { say(`${k} はもう入っている。`); return; } state.path = p; state.found = null; say(`${k} を入れた：${p.slice(0, -1).map((t) => `${t.k} より${k < t.k ? '小さい → 左' : '大きい → 右'}`).join('、') || '最初の数なので根'}`); render(); });
$('findBtn').addEventListener('click', () => { const k = val(); if (k === null) return; const r = search(k); state.path = r.path; state.found = r.ok ? r.path[r.path.length - 1] : null; say(`${k} を探す：${r.path.map((t) => t.k).join(' → ')}　${r.path.length} 回比べて${r.ok ? '<b>見つかった</b>' : '<b>ない</b>'}`); render(); });
$('delBtn').addEventListener('click', () => { const k = val(); if (k === null) return; if (!search(k).ok) { say(`${k} はない。`); return; } remove(k); state.path = []; state.found = null; say(`${k} を消した（子が 2 つなら、右側で一番小さい数を代わりに入れる）`); render(); });
function fill(sorted) { state.root = null; const R = rng(state.seed++ * 17), ks = new Set(); while (ks.size < 15) ks.add(1 + R.int(99)); let arr = [...ks]; if (sorted) arr.sort((a, b) => a - b); arr.forEach(insert); state.path = []; state.found = null; say(`${sorted ? '小さい順' : 'ばらばらの順'}に入れた：${arr.join(' ')}`); render(); }
$('rndBtn').addEventListener('click', () => fill(false));
$('sortBtn').addEventListener('click', () => fill(true));
$('clrBtn').addEventListener('click', () => { state.root = null; state.path = []; say(''); render(); });
$('kIn').value = 45; new ResizeObserver(redraw).observe(cv);
[50, 30, 70, 20, 40, 60, 80].forEach(insert); render(); say('数を入れて「入れる」「探す」「消す」。');
window.Steps.init('binary-search-tree', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.keys !== undefined && v.keys !== '') { state.root = null; String(v.keys).split(/[\s,、]+/).map(Number).filter(Number.isFinite).forEach((k) => insert(Math.round(k))); state.path = []; state.found = null; } if (num(v.find) !== null) { const r = search(num(v.find)); state.path = r.path; state.found = r.ok ? r.path[r.path.length - 1] : null; } }
  render();
});

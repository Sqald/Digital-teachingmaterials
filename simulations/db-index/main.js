'use strict';

/*
 * データベースのインデックス（B+ 木）。番号を 1 つずつ入れ、葉があふれたら 2 つに分けて右の最初の番号を親へ、中のノードがあふれたら真ん中を親へ上げる B+ 木を本当に作る。探すときにたどったノードの数を、上から順に比べる回数とくらべる。範囲の検索は葉の横のつながりをたどる。100 万行での高さも計算する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 30, m: 4, order: 'rnd', keys: [], root: null, path: [], hit: null, range: null, seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv');
const leaf = () => ({ leaf: true, keys: [], next: null });
function insert(k) {
  const path = []; let t = state.root; while (!t.leaf) { path.push(t); let i = 0; while (i < t.keys.length && k >= t.keys[i]) i++; t = t.kids[i]; }
  if (t.keys.includes(k)) return false; let i = 0; while (i < t.keys.length && t.keys[i] < k) i++; t.keys.splice(i, 0, k);
  let node = t;
  while (node.keys.length > state.m) {
    let up, right;
    if (node.leaf) { const h = Math.ceil(node.keys.length / 2); right = leaf(); right.keys = node.keys.splice(h); right.next = node.next; node.next = right; up = right.keys[0]; }
    else { const h = Math.floor(node.keys.length / 2); up = node.keys[h]; right = { leaf: false, keys: node.keys.splice(h + 1), kids: node.kids.splice(h + 1) }; node.keys.pop(); }
    const parent = path.pop();
    if (!parent) { state.root = { leaf: false, keys: [up], kids: [node, right] }; return true; }
    let j = 0; while (j < parent.keys.length && up >= parent.keys[j]) j++; parent.keys.splice(j, 0, up); parent.kids.splice(j + 1, 0, right); node = parent;
  }
  return true;
}
function build() { const R = rng(state.seed * 11 + state.n), ks = new Set(); while (ks.size < state.n) ks.add(1 + R.int(state.n * 3)); state.keys = [...ks]; if (state.order === 'seq') state.keys.sort((a, b) => a - b); state.root = leaf(); state.keys.forEach(insert); state.path = []; state.hit = null; state.range = null; }
function search(k) { const path = []; let t = state.root; while (true) { path.push(t); if (t.leaf) break; let i = 0; while (i < t.keys.length && k >= t.keys[i]) i++; t = t.kids[i]; } return { path, ok: t.keys.includes(k), leaf: t }; }
const height = () => { let h = 1, t = state.root; while (!t.leaf) { t = t.kids[0]; h++; } return h; };
function levels() { const L = []; let q = [state.root]; while (q.length) { L.push(q); q = q.flatMap((t) => (t.leaf ? [] : t.kids)); } return L; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = levels(), D = L.length, onPath = new Set(state.path), pos = new Map();
  L.forEach((row, d) => { const y = 20 + (d * (H - 50)) / Math.max(1, D - 1); const nw = Math.min(26 * state.m + 8, (W - 20) / row.length - 6); row.forEach((t, i) => { pos.set(t, [10 + ((i + 0.5) * (W - 20)) / row.length, y, nw]); }); });
  L.forEach((row) => row.forEach((t) => { if (t.leaf) return; const [x, y, w] = pos.get(t); t.kids.forEach((c, i) => { const [cx, cy] = pos.get(c); ctx.strokeStyle = onPath.has(t) && onPath.has(c) && !hide ? COLORS.warm : '#c4ccd4'; ctx.lineWidth = onPath.has(t) && onPath.has(c) && !hide ? 2.5 : 1; ctx.beginPath(); ctx.moveTo(x - w / 2 + ((i + 0.5) / t.kids.length) * w, y + 10); ctx.lineTo(cx, cy - 10); ctx.stroke(); }); }));
  ctx.lineWidth = 1; const leaves = L[D - 1]; leaves.forEach((t, i) => { if (i + 1 < leaves.length) { const [x, y, w] = pos.get(t), [x2] = pos.get(leaves[i + 1]); ctx.strokeStyle = '#23885b'; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x2 - w / 2, y); ctx.stroke(); } });
  L.forEach((row) => row.forEach((t) => { const [x, y, w] = pos.get(t), inR = state.range && !hide && t.leaf && t.keys.some((k) => k >= state.range[0] && k <= state.range[1]); ctx.fillStyle = onPath.has(t) && !hide ? '#ffe6d5' : inR ? '#fff4c2' : t.leaf ? '#dcf1e5' : '#e1eefb'; ctx.strokeStyle = '#1f2933'; ctx.fillRect(x - w / 2, y - 10, w, 20); ctx.strokeRect(x - w / 2, y - 10, w, 20); ctx.fillStyle = '#1f2933'; const fs = Math.max(7, Math.min(11, w / Math.max(1, t.keys.length) / 2.2)); ctx.font = `${fs}px ui-monospace, monospace`; ctx.textAlign = 'center'; t.keys.forEach((k, i) => { ctx.fillStyle = state.hit === k && t.leaf && !hide ? '#c0392b' : '#1f2933'; ctx.fillText(k, x - w / 2 + ((i + 0.5) / t.keys.length) * w, y + 4); }); }));
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', h = height(), sorted = [...state.keys].sort((a, b) => a - b), scan = state.hit !== null ? state.keys.indexOf(state.hit) + 1 || state.keys.length : null;
  $('nR').value = state.n; $('nV').textContent = `${state.n} 行`; $('mR').value = state.m; $('mV').textContent = `${state.m} 個`;
  $('sS').textContent = scan === null ? '—' : hide ? '？' : `${scan} 回`; $('sB').textContent = !state.path.length ? '—' : hide ? '？' : `${state.path.length} ノード`; $('sH').textContent = hide ? '？' : `${h} 段`;
  const big = Math.ceil(Math.log(1e6) / Math.log(state.m)), big100 = Math.ceil(Math.log(1e6) / Math.log(100));
  $('calc').innerHTML = hide ? '予想してから開こう。' : `${state.keys.length} 行、1 ノードに ${state.m} 個まで → 高さ ${h} 段（log_${state.m}(${state.keys.length}) ≒ ${(Math.log(state.keys.length) / Math.log(state.m)).toFixed(2)}）<br>上から順に探すと、平均 ${((state.keys.length + 1) / 2).toFixed(1)} 回・最大 ${state.keys.length} 回<br>100 万行なら：1 ノード ${state.m} 個で約 ${big} 段、100 個なら約 ${big100} 段（上から順だと平均 50 万回）`;
  redraw();
}
const say = (t) => { $('msg').innerHTML = t; };
$('findBtn').addEventListener('click', () => { const k = num($('kIn').value); if (k === null) return; const r = search(Math.round(k)); state.path = r.path; state.hit = r.ok ? Math.round(k) : null; state.range = null; say(`${Math.round(k)} を探す：根から ${r.path.length} 個のノードをたどって${r.ok ? '<b>見つかった</b>' : '<b>ない</b>'}`); if (!r.ok) state.hit = null; render(); if (!r.ok) $('sS').textContent = lesson.answer === 'show' ? `${state.keys.length} 回（全部見てない）` : '？'; });
$('rangeBtn').addEventListener('click', () => { const a = num($('kIn').value), b = num($('k2In').value); if (a === null || b === null) return; const lo = Math.min(a, b), hi = Math.max(a, b), r = search(lo); let t = r.leaf, nl = 1; const found = []; while (t) { t.keys.forEach((k) => { if (k >= lo && k <= hi) found.push(k); }); if (t.keys.length && t.keys[t.keys.length - 1] > hi) break; t = t.next; if (t) nl++; } state.path = r.path; state.hit = null; state.range = [lo, hi]; say(`${lo}〜${hi}：${lo} の葉まで ${r.path.length} ノードたどり、葉を横に ${nl} 個見た → ${found.join(', ') || 'なし'}（${found.length} 行）`); render(); });
$('addBtn').addEventListener('click', () => { const k = num($('addIn').value); if (k === null) return; const kk = Math.round(k); if (insert(kk)) { state.keys.push(kk); state.n = state.keys.length; say(`${kk} を入れた（ノードがあふれたら 2 つに分かれる）`); } else say(`${kk} はもうある`); state.path = search(kk).path; state.hit = kk; render(); });
$('seqBtn').addEventListener('click', () => { state.order = 'seq'; build(); say('番号順に入れて作り直した'); render(); });
$('rndBtn').addEventListener('click', () => { state.order = 'rnd'; state.seed++; build(); say('ばらばらの順に入れて作り直した'); render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); build(); render(); });
$('mR').addEventListener('input', (e) => { state.m = Math.round(Number(e.target.value)); build(); render(); });
$('kIn').value = 40; $('k2In').value = 60; $('addIn').value = 91;
new ResizeObserver(redraw).observe(cv);
build(); render(); say('番号を入れて「探す」。');
window.Steps.init('db-index', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.n)) state.n = num(v.n); if (num(v.m)) state.m = num(v.m); build(); if (num(v.find) !== null) { $('kIn').value = v.find; $('findBtn').click(); return; } }
  render();
});

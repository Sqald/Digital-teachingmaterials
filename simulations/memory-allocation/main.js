'use strict';

/*
 * メモリの割り当てと断片化。256 KB のメモリを、ファーストフィット・ベストフィット・ワーストフィットで本当に割り当て、返すときはとなりの空きとつなげる。空きの合計・一番大きい空き・空きの数・外部断片化の割合（1 − 一番大きい空き ÷ 空きの合計）を計算する。コンパクションで使用中を前へ寄せる。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer } = window.Plot;
const M = 256, COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f', '#5b6672', '#d4a017', '#2c3e50'];
const SC = { mix: ['借りて返すのくり返し', [['+', 40], ['+', 30], ['+', 60], ['+', 20], ['-', 2], ['-', 4], ['+', 25], ['+', 15], ['-', 1], ['+', 35], ['+', 50]]], small: ['小さいのをたくさん', [['+', 20], ['+', 10], ['+', 20], ['+', 10], ['+', 20], ['+', 10], ['-', 2], ['-', 4], ['-', 6], ['+', 8], ['+', 8], ['+', 8], ['+', 30]]], exam: ['試験の形', [['+', 60], ['+', 40], ['+', 60], ['+', 40], ['+', 56], ['-', 1], ['-', 3], ['+', 50], ['+', 70]]] };
const state = { alg: 'first', blocks: [], nextId: 1, fails: 0, hl: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function reset() { state.blocks = [{ s: 0, n: M, id: null }]; state.nextId = 1; state.fails = 0; state.hl = null; }
const free = () => state.blocks.filter((b) => b.id === null);
function alloc(n) {
  const cand = free().filter((b) => b.n >= n); if (!cand.length) { state.fails++; const f = free().reduce((a, b) => a + b.n, 0); return { ok: false, msg: `${n} KB が入る続いた空きがない（空きの合計は ${f} KB あるのに！）` }; }
  const pick = state.alg === 'first' ? cand[0] : state.alg === 'best' ? cand.reduce((a, b) => (b.n < a.n ? b : a)) : cand.reduce((a, b) => (b.n > a.n ? b : a));
  const i = state.blocks.indexOf(pick), id = state.nextId++, nb = { s: pick.s, n, id }; state.blocks.splice(i, 1, nb, ...(pick.n > n ? [{ s: pick.s + n, n: pick.n - n, id: null }] : [])); state.hl = id;
  return { ok: true, msg: `${n} KB を ${pick.s} 番地から割り当てた（${pick.n} KB の空きを使った）→ #${id}` };
}
function release(id) { const i = state.blocks.findIndex((b) => b.id === id); if (i < 0) return null; state.blocks[i].id = null; const out = []; state.blocks.forEach((b) => { const last = out[out.length - 1]; if (last && last.id === null && b.id === null) last.n += b.n; else out.push({ ...b }); }); state.blocks = out; state.hl = null; return `#${id} を返した（となりの空きとつながる）`; }
function compact() { let s = 0; const used = state.blocks.filter((b) => b.id !== null).map((b) => { const nb = { ...b, s }; s += b.n; return nb; }); state.blocks = [...used, ...(s < M ? [{ s, n: M - s, id: null }] : [])]; }
let G = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 10, R = W - 10, y = 20, h = H - 50, X = (a) => L + (a / M) * (R - L); G = { X, y, h };
  state.blocks.forEach((b) => { ctx.fillStyle = b.id === null ? '#e6e9ed' : COL[(b.id - 1) % COL.length]; ctx.fillRect(X(b.s), y, X(b.s + b.n) - X(b.s), h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(X(b.s), y, X(b.s + b.n) - X(b.s), h); if (b.id === state.hl) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.strokeRect(X(b.s) + 1, y + 1, X(b.s + b.n) - X(b.s) - 2, h - 2); } ctx.lineWidth = 1; const w = X(b.s + b.n) - X(b.s); if (w > 22) { ctx.fillStyle = b.id === null ? '#5b6672' : '#fff'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.id === null ? (hide ? '空き' : `${b.n}`) : `#${b.id}`, X(b.s + b.n / 2), y + h / 2 - 2); ctx.font = '10px sans-serif'; ctx.fillText(b.id === null ? '' : `${b.n}KB`, X(b.s + b.n / 2), y + h / 2 + 12); } });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; [0, 64, 128, 192, 256].forEach((a) => ctx.fillText(a, X(a), y + h + 14)); ctx.textAlign = 'left'; ctx.fillText('番地（KB）', L, 12);
}
const redraw = redrawer(draw);
function render(msg) {
  const hide = lesson.answer !== 'show', F = free(), tot = F.reduce((a, b) => a + b.n, 0), big = Math.max(0, ...F.map((b) => b.n)), frag = tot ? 1 - big / tot : 0;
  $('sF').textContent = `${tot} KB`; $('sB').textContent = hide ? '？' : `${big} KB`; $('sN').textContent = hide ? '？' : `${F.length} 個`; $('sX').textContent = `${state.fails} 回`; $('sX').className = `v ${state.fails ? 'bad' : ''}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `空きの大きさ：${F.map((b) => b.n).join('・') || 'なし'} KB<br>断片化の度合い ＝ 1 − 一番大きい空き ÷ 空きの合計 ＝ 1 − ${big} ÷ ${tot || 1} ＝ ${(frag * 100).toFixed(0)}%<br><span class="note">0% なら空きが 1 つにまとまっている</span>`;
  if (msg !== undefined) $('msg').innerHTML = msg;
  redraw();
}
$('allocBtn').addEventListener('click', () => { const n = num($('szIn').value); if (!n || n < 1 || n > M) return; render(alloc(Math.round(n)).msg); });
cv.addEventListener('pointerdown', (e) => { if (!G) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left; const b = state.blocks.find((q) => x >= G.X(q.s) && x < G.X(q.s + q.n)); if (b && b.id !== null) render(release(b.id)); });
$('compBtn').addEventListener('click', () => { compact(); render('使っている所を前へ寄せて、空きを 1 つにまとめた（データを動かす手間がかかる）'); });
$('resetBtn').addEventListener('click', () => { reset(); render(''); });
function runScenario(k) { reset(); const ids = []; const out = []; SC[k][1].forEach(([op, v]) => { if (op === '+') { const r = alloc(v); ids.push(r.ok ? state.nextId - 1 : null); out.push(r.ok ? `+${v}` : `+${v}✕`); } else { const id = ids[v - 1]; if (id) release(id); out.push(`返す#${id}`); } }); state.hl = null; return `流れ：${out.join(' → ')}`; }
$('scSel').innerHTML = Object.entries(SC).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('scBtn').addEventListener('click', () => render(runScenario($('scSel').value)));
const setAlg = seg('algSeg', (v) => { state.alg = v; render(`次の割り当てから ${{ first: 'ファーストフィット', best: 'ベストフィット', worst: 'ワーストフィット' }[v]} を使う`); });
$('szIn').value = 40; new ResizeObserver(redraw).observe(cv);
reset(); render('大きさを入れて「割り当てる」。色の箱を押すと返す。');
window.Steps.init('memory-allocation', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.sc && SC[v.sc]) { $('scSel').value = v.sc; render(runScenario(v.sc)); return; } if (v.reset) reset(); }
  render();
});

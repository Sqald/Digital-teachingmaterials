'use strict';

/*
 * 時間割を色ぬりで作る（グラフ彩色）。生徒の選択から衝突のグラフを作り、貪欲法（並び順・次数の大きい順）と、バックトラックで最少の色数を本当に求める。点を押すと手で色を変えられる。生徒と科目は架空。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const SUB = ['物理', '化学', '生物', '地学', '日本史', '世界史', '地理', '美術'];
const POS = [[0.2, 0.2], [0.5, 0.1], [0.8, 0.2], [0.9, 0.55], [0.75, 0.88], [0.4, 0.9], [0.12, 0.65], [0.5, 0.5]];
const STU = [['アオイ', [0, 1, 4]], ['ハルト', [1, 2, 5]], ['ユイ', [2, 3, 6]], ['ソウタ', [0, 2, 7]], ['メイ', [4, 6, 7]], ['リク', [3, 5, 7]], ['サクラ', [0, 6, 5]], ['レン', [1, 3]]];
const CC = ['#e8694a', '#1f7ad1', '#23885b', '#ffd34d', '#8e44ad', '#16a085', '#7f8c8d', '#d35400'], TN = ['1 時間目', '2 時間目', '3 時間目', '4 時間目', '5 時間目', '6 時間目', '7 時間目', '8 時間目'];
const E = (() => { const s = new Set(); STU.forEach(([, c]) => c.forEach((a) => c.forEach((b) => { if (a < b) s.add(`${a}-${b}`); }))); return [...s].map((k) => k.split('-').map(Number)); })();
const adj = SUB.map((_, i) => E.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a)));
const state = { col: Array(SUB.length).fill(-1), last: '', tries: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
function greedy(order) { const c = Array(SUB.length).fill(-1); order.forEach((v) => { let k = 0; while (adj[v].some((u) => c[u] === k)) k++; c[v] = k; }); return c; }
function best() { let tries = 0; for (let K = 1; K <= SUB.length; K++) { const c = Array(SUB.length).fill(-1); const go = (v) => { tries++; if (v === SUB.length) return true; for (let k = 0; k < K; k++) if (!adj[v].some((u) => c[u] === k)) { c[v] = k; if (go(v + 1)) return true; c[v] = -1; } return false; }; if (go(0)) return { c, K, tries }; } return null; }
let view = null;
function draw() {
  const { ctx, W, H } = canvas(cv), X = (p) => 30 + p[0] * (W - 60), Y = (p) => 24 + p[1] * (H - 48); view = { X, Y };
  E.forEach(([a, b]) => { const bad = state.col[a] >= 0 && state.col[a] === state.col[b]; ctx.strokeStyle = bad ? '#c0392b' : '#9aa5b1'; ctx.lineWidth = bad ? 4 : 2; ctx.beginPath(); ctx.moveTo(X(POS[a]), Y(POS[a])); ctx.lineTo(X(POS[b]), Y(POS[b])); ctx.stroke(); });
  ctx.lineWidth = 1;
  SUB.forEach((s, i) => { const c = state.col[i]; ctx.fillStyle = c >= 0 ? CC[c] : '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(POS[i]), Y(POS[i]), 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = c >= 0 && c !== 3 ? '#fff' : COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, X(POS[i]), Y(POS[i])); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', used = new Set(state.col.filter((c) => c >= 0)), conf = E.filter(([a, b]) => state.col[a] >= 0 && state.col[a] === state.col[b]).length, done = state.col.every((c) => c >= 0);
  $('sK').textContent = `${used.size}`; $('sC').textContent = `${conf} 組`; $('sC').className = `v ${conf ? 'bad' : done ? 'good' : ''}`;
  $('tt').innerHTML = [...used].sort((a, b) => a - b).map((k) => `<span style="display:inline-block;width:12px;height:12px;background:${CC[k]};border-radius:3px"></span> ${TN[k]}：${SUB.filter((_, i) => state.col[i] === k).join('・')}`).join('<br>') || 'まだ色をぬっていない。';
  $('msg').innerHTML = conf ? `<span class="pill warn">ぶつかり</span> 赤い線の 2 科目を両方受ける生徒がいる。` : done ? `<span class="pill ok">完成</span> ${used.size} 時間でテストができる。` : '点を押すと色（時間）が変わる。ボタンで自動でもぬれる。';
  $('stu').innerHTML = `<tr><th>生徒</th><th>受ける科目</th></tr>${STU.map(([n, c]) => `<tr><td>${n}</td><td>${c.map((i) => SUB[i]).join('・')}</td></tr>`).join('')}`;
  $('calc').innerHTML = `科目 ${SUB.length} 個、ぶつかる組（線） ${E.length} 本<br>${state.last}${hide ? '' : ''}`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { if (!view) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const i = POS.findIndex((p) => Math.hypot(view.X(p) - x, view.Y(p) - y) < 26); if (i < 0) return; state.col[i] = state.col[i] >= 5 ? -1 : state.col[i] + 1; state.last = '手でぬっている。'; render(); });
$('greedyBtn').addEventListener('click', () => { state.col = greedy(SUB.map((_, i) => i)); state.last = `表の順番（${SUB.join('→')}）に、使える一番小さい色をぬった → ${new Set(state.col).size} 色`; render(); });
$('degBtn').addEventListener('click', () => { const order = SUB.map((_, i) => i).sort((a, b) => adj[b].length - adj[a].length || a - b); state.col = greedy(order); state.last = `線の数：${order.map((i) => `${SUB[i]} ${adj[i].length}`).join('、')}<br>この順にぬった → ${new Set(state.col).size} 色`; render(); });
$('bestBtn').addEventListener('click', () => { const B = best(); state.col = B.c; state.last = `色の数を 1, 2, 3 … と増やしながら、全部の組み合わせを戻りながら調べた（調べた回数 ${B.tries.toLocaleString()} 回）→ 最少は <b>${B.K} 色</b>`; render(); });
$('clrBtn').addEventListener('click', () => { state.col = Array(SUB.length).fill(-1); state.last = ''; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('graph-coloring', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.start === 'clear') $('clrBtn').click(); if (v.start === 'greedy') $('greedyBtn').click(); if (v.start === 'deg') $('degBtn').click(); if (v.start === 'best') $('bestBtn').click(); }
  render();
});

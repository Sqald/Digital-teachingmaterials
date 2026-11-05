'use strict';

/*
 * 学習データのかたよりと AI（情報Ⅰ (1)・情報Ⅱ (3)）。すべて架空のデータ。ロジスティック回帰を本当に学習し、グループ別の正解率・見のがし率・選ばれる割合を出す。
 */
const { $, canvas, chart, seg, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { share: 5, gap: 2, bias: 0, n: 300, seed: 3, view: 'train', train: [], test: [], w: [0, 0, 0] };
const lesson = { answer: 'show' };
const cv = $('cv');
// 良い発表かどうかの「本当の」基準は、どちらの校でも content + talk' が高いこと。B 校は話し方の点が gap だけ低く出る（別の良さがある）。
function sample(R, grp) { const c = R.normal() * 1.3, t0 = R.normal() * 1.3, good = c + t0 + R.normal() * 0.4 > 0 ? 1 : 0; return { x: c, y: t0 - (grp ? state.gap : 0), g: grp, good, label: good }; }
function gen() { const R = rng(state.seed), T = []; for (let i = 0; i < state.n; i++) { const s = sample(R, R() < state.share / 100 ? 1 : 0); if (s.g && s.label && R() < state.bias / 100) s.label = 0; T.push(s); } state.train = T; const R2 = rng(state.seed + 500); state.test = []; for (let i = 0; i < 600; i++) state.test.push(sample(R2, i % 2)); }
function fit() { let w = [0, 0, 0]; const D = state.train; if (!D.length) return; const m = D.length; for (let it = 0; it < 800; it++) { const g = [0, 0, 0]; D.forEach((p) => { const z = w[0] + w[1] * p.x + w[2] * p.y, o = 1 / (1 + Math.exp(-z)), e = o - p.label; g[0] += e; g[1] += e * p.x; g[2] += e * p.y; }); w = w.map((v, i) => v - (0.3 * g[i]) / m); } state.w = w; }
const pred = (p) => (state.w[0] + state.w[1] * p.x + state.w[2] * p.y > 0 ? 1 : 0);
function metrics(g) { const D = state.test.filter((p) => p.g === g); let tp = 0, fp = 0, fn = 0, tn = 0; D.forEach((p) => { const a = pred(p); if (p.good && a) tp++; else if (p.good) fn++; else if (a) fp++; else tn++; }); const n = D.length || 1; return { acc: (tp + tn) / n, miss: tp + fn ? fn / (tp + fn) : 0, sel: (tp + fp) / n, n: D.length }; }
function draw() {
  const { ctx, W, H } = canvas(cv), hidden = lesson.answer !== 'show', lim = 5, c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [-lim, lim], y: [-lim - 2, lim], xTicks: 2, yTicks: 2, xLabel: '内容の点（標準化）', yLabel: '話し方の点（標準化）', padL: 34, series: [] });
  if (!hidden) { ctx.save(); ctx.beginPath(); ctx.rect(c.x0, c.y1, c.x1 - c.x0, c.y0 - c.y1); ctx.clip(); const [a, b, d] = state.w; if (Math.abs(d) > 1e-6) { const y = (x) => -(a + b * x) / d; ctx.fillStyle = 'rgba(35,136,91,.09)'; ctx.beginPath(); ctx.moveTo(c.X(-lim), c.Y(y(-lim))); ctx.lineTo(c.X(lim), c.Y(y(lim))); ctx.lineTo(c.X(lim), d > 0 ? c.y1 : c.y0); ctx.lineTo(c.X(-lim), d > 0 ? c.y1 : c.y0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(c.X(-lim), c.Y(y(-lim))); ctx.lineTo(c.X(lim), c.Y(y(lim))); ctx.stroke(); ctx.lineWidth = 1; } ctx.restore(); }
  const D = state.view === 'train' ? state.train : state.test, showL = state.view === 'train' ? 'label' : 'good';
  D.forEach((p) => { const col = p.g ? COLORS.warm : COLORS.main; ctx.beginPath(); ctx.arc(c.X(p.x), c.Y(p.y), p.g ? 4 : 3, 0, 7); if (p[showL]) { ctx.fillStyle = col; ctx.fill(); } else { ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke(); ctx.lineWidth = 1; } });
  ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = COLORS.main; ctx.fillText('● 青：A 校', c.x0 + 6, c.y1 + 14); ctx.fillStyle = COLORS.warm; ctx.fillText('● 橙：B 校', c.x0 + 6, c.y1 + 30); ctx.fillStyle = COLORS.ink; ctx.fillText('ぬりつぶし：良い発表　白ぬき：ちがう　緑の側：AI が「良い」と判定', c.x0 + 80, c.y1 + 14);
}
const redraw = redrawer(draw);
function update() {
  for (const [k, r, v, f] of [['share', 'shareR', 'shareV', (x) => `${x}%`], ['gap', 'gapR', 'gapV', (x) => x.toFixed(1)], ['bias', 'biasR', 'biasV', (x) => `${x}%`], ['n', 'nR', 'nV', (x) => `${x} 件`]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  const hidden = lesson.answer !== 'show', a = metrics(0), b = metrics(1), pc = (x) => (hidden ? '？' : `${Math.round(x * 100)}%`), nB = state.train.filter((p) => p.g).length;
  $('tbl').innerHTML = `<tr><th></th><th class="num">正解率</th><th class="num">良い発表の見のがし</th><th class="num">「良い」と判定された割合</th></tr><tr><th>A 校</th><td class="num">${pc(a.acc)}</td><td class="num">${pc(a.miss)}</td><td class="num">${pc(a.sel)}</td></tr><tr><th>B 校</th><td class="num ${!hidden && b.acc < a.acc - 0.08 ? 'bad' : ''}">${pc(b.acc)}</td><td class="num ${!hidden && b.miss > a.miss + 0.1 ? 'bad' : ''}">${pc(b.miss)}</td><td class="num">${pc(b.sel)}</td></tr><tr><th>全体</th><td class="num">${pc((a.acc * a.n + b.acc * b.n) / (a.n + b.n))}</td><td></td><td></td></tr>`;
  $('msg').innerHTML = hidden ? 'B 校の発表も、公平に判定できるかな？' : b.miss > a.miss + 0.15 ? `<span class="pill warn">かたよりあり</span> B 校の良い発表の ${Math.round(b.miss * 100)}% を見のがしている（A 校は ${Math.round(a.miss * 100)}%）。` : '<span class="pill ok">大きな差はない</span>（今回のデータでは）';
  $('calc').innerHTML = `学習データ ${state.train.length} 件のうち B 校は ${nB} 件<br>本番は A 校と B 校が半分ずつ<br>学習した線：${state.w[0].toFixed(2)} ＋ ${state.w[1].toFixed(2)}×内容 ＋ ${state.w[2].toFixed(2)}×話し方 ＞ 0`;
  redraw();
}
function retrain() { gen(); fit(); update(); }
const setV = seg('viewSeg', (v) => { state.view = v; redraw(); });
$('trainBtn').addEventListener('click', retrain);
$('seedBtn').addEventListener('click', () => { state.seed++; retrain(); });
for (const [k, r] of [['share', 'shareR'], ['gap', 'gapR'], ['bias', 'biasR'], ['n', 'nR']]) range(r, (v) => { state[k] = v; retrain(); });
new ResizeObserver(redraw).observe(cv);
retrain();
window.Steps.init('ai-bias', (v, { entered }) => {
  if (entered) { for (const k of ['share', 'gap', 'bias', 'n', 'seed']) if (num(v[k]) !== null) state[k] = num(v[k]); if (v.view) { state.view = v.view; setV(v.view); } gen(); fit(); }
  lesson.answer = v.answer;
  update();
});

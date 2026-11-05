'use strict';

/*
 * 乱数のつくり方（情報Ⅰ (3)）線形合同法。ヒストグラムと、(Xₙ, Xₙ₊₁) の散布図を並べる。
 * 人間乱数は同じ記号の連続（ラン）の長さを調べ、コンピュータの乱数とくらべる。
 */
const { $, canvas, chart, range, num, rng } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { a: 5, c: 3, m: 16, s: 1, n: 100, useMath: false, human: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(99);
function seq() {
  if (state.useMath) { const r = rng(state.s + 1); return Array.from({ length: state.n }, () => r()); }
  const out = []; let x = state.s % state.m;
  for (let i = 0; i < state.n; i++) { x = (state.a * x + state.c) % state.m; out.push(x); }
  return out;
}
const unit = (arr) => (state.useMath ? arr : arr.map((v) => v / state.m));
function period() { if (state.useMath) return '非常に長い'; const seen = new Map(); let x = state.s % state.m, i = 0; while (!seen.has(x) && i < 5000) { seen.set(x, i); x = (state.a * x + state.c) % state.m; i++; } return seen.has(x) ? String(i - seen.get(x)) : '5000 以上'; }
function draw() {
  const { ctx, W, H } = canvas(cv), u = unit(seq()), bins = new Array(10).fill(0); u.forEach((v) => { bins[Math.min(9, Math.floor(v * 10))]++; });
  const hidden = lesson.answer !== 'show';
  const c1 = chart(ctx, { x: 0, y: 0, w: W * 0.5, h: H }, { x: [0, 1], xTicks: 0.2, y: [0, Math.max(...bins, 1) * 1.15], xLabel: '値の大きさ', yLabel: '個数', padL: 36, series: [] });
  if (!hidden) bins.forEach((b, i) => { const x0 = c1.X(i / 10), x1 = c1.X((i + 1) / 10); ctx.fillStyle = COLORS.main; ctx.fillRect(x0 + 1, c1.Y(b), x1 - x0 - 2, c1.y0 - c1.Y(b)); });
  const pts = []; for (let i = 0; i + 1 < u.length; i++) pts.push([u[i], u[i + 1]]);
  chart(ctx, { x: W * 0.5, y: 0, w: W * 0.5, h: H }, { x: [0, 1], xTicks: 0.2, y: [0, 1], yTicks: 0.2, xLabel: 'ある数', yLabel: '次の数', padL: 36, series: hidden ? [] : [{ data: pts, color: COLORS.warm, noLine: true, dots: 2 }] });
}
const redraw = redrawer(draw);
const runs = (a) => { let mx = 0, c = 0, prev = null, total = 0, sw = 0; for (const v of a) { if (v === prev) c++; else { c = 1; if (prev !== null) sw++; prev = v; } if (c > mx) mx = c; total++; } return { mx, sw }; };
function humanStats() {
  const h = state.human, box = $('hRes');
  $('hSeq').textContent = h.join('');
  if (h.length < 10) { box.textContent = `${h.length} / 50 回`; return; }
  const a = runs(h), rr = rng(h.length * 7 + 1); let sumMx = 0, sumSw = 0; const T = 200; for (let t = 0; t < T; t++) { const b = runs(Array.from({ length: h.length }, () => (rr() < 0.5 ? 0 : 1))); sumMx += b.mx; sumSw += b.sw; }
  box.innerHTML = `${h.length} 回：いちばん長い連続 <b>${a.mx}</b>（コンピュータの平均 ${(sumMx / T).toFixed(1)}）／切りかわった回数 <b>${a.sw}</b>（コンピュータの平均 ${(sumSw / T).toFixed(0)}）<br><span class="note">人は同じ数が続くのをさけて、切りかわりが多くなりがち。</span>`;
}
function update() {
  for (const [k, r, v] of [['a', 'aR', 'aV'], ['c', 'cR', 'cV'], ['m', 'mR', 'mV'], ['s', 'sR', 'sV'], ['n', 'nR', 'nV']]) { $(r).value = state[k]; $(v).textContent = state[k]; $(r).disabled = state.useMath && k !== 's' && k !== 'n'; }
  const s = seq(), u = unit(s), hidden = lesson.answer !== 'show';
  $('seq').textContent = state.useMath ? u.slice(0, 40).map((v) => v.toFixed(3)).join(' ') + ' …' : s.slice(0, 80).join(' ') + (s.length > 80 ? ' …' : '');
  const x0 = state.s % state.m, x1 = (state.a * x0 + state.c) % state.m;
  $('calc').innerHTML = state.useMath ? 'ブラウザの種つき乱数（教材の共通部品）。式の値は使いません。' : `X₁ ＝ (${state.a} × ${x0} ＋ ${state.c}) mod ${state.m} ＝ ${state.a * x0 + state.c} mod ${state.m} ＝ <b>${x1}</b>`;
  hideable($('period'), period(), hidden);
  hideable($('mean'), (u.reduce((a, b) => a + b, 0) / (u.length || 1)).toFixed(3), hidden);
  humanStats(); redraw();
}
for (const [k, r] of [['a', 'aR'], ['c', 'cR'], ['m', 'mR'], ['s', 'sR'], ['n', 'nR']]) range(r, (v) => { state[k] = Math.round(v); update(); });
$('badBtn').addEventListener('click', () => { Object.assign(state, { a: 5, c: 3, m: 16, useMath: false, n: 100 }); update(); });
$('goodBtn').addEventListener('click', () => { Object.assign(state, { a: 137, c: 187, m: 1024, useMath: false, n: 1000 }); update(); });
$('mathBtn').addEventListener('click', () => { state.useMath = !state.useMath; update(); });
$('seedBtn').addEventListener('click', () => { state.s = R.int(1024); update(); });
for (const b of [0, 1]) $(`h${b}`).addEventListener('click', () => { if (state.human.length < 50) state.human.push(b); update(); });
$('hClear').addEventListener('click', () => { state.human = []; update(); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if ((e.key === '0' || e.key === '1') && state.human.length < 50) { state.human.push(Number(e.key)); update(); } });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('random-numbers', (v, { entered }) => {
  if (entered) {
    for (const k of ['a', 'c', 'm', 's', 'n']) if (num(v[k]) !== null) state[k] = num(v[k]);
    state.useMath = !!v.useMath;
  }
  lesson.answer = v.answer;
  update();
});

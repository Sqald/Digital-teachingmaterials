'use strict';

/*
 * 計算量の比較（情報Ⅰ (3)）
 * ブラウザで本当に計算して時間をはかる。理論の表は n と 1 秒の命令数から計算する（計算ツール）。
 */
const { $, canvas, chart, seg, range, num, big, duration } = window.Kit;
const { hideable, redrawer, COLORS } = window.Plot;
const ALG = {
  linear: { name: '合計（n）', color: COLORS.second, cap: 50000000, f: (n) => n },
  sort: { name: '速い整列（n log n）', color: COLORS.main, cap: 3000000, f: (n) => n * Math.log2(Math.max(2, n)) },
  bubble: { name: 'バブルソート（n²）', color: COLORS.warm, cap: 40000, f: (n) => n * n },
  subset: { name: '全部の組み合わせ（2ⁿ）', color: COLORS.red, cap: 27, f: (n) => 2 ** n },
};
const state = { alg: 'bubble', exp: 3, sp: 9, log: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const nOf = () => Math.round(10 ** state.exp);
let sink = 0;
function run(alg, n) {
  const A = new Float64Array(n); let s = 12345; for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; A[i] = s; }
  const t0 = performance.now();
  if (alg === 'linear') { let x = 0; for (let i = 0; i < n; i++) x += A[i]; sink = x; }
  else if (alg === 'sort') { A.sort(); sink = A[0]; }
  else if (alg === 'bubble') { for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1 - i; j++) if (A[j] > A[j + 1]) { const t = A[j]; A[j] = A[j + 1]; A[j + 1] = t; } sink = A[0]; }
  else { let c = 0; const N = 2 ** n; for (let m = 0; m < N; m++) { let x = m; let k = 0; while (x) { k += x & 1; x >>= 1; } if (k === 2) c++; } sink = c; }
  return performance.now() - t0;
}
function measure() {
  const a = ALG[state.alg]; let n = state.alg === 'subset' ? Math.max(1, Math.min(a.cap, Math.round(Math.log2(nOf() + 1) * 1.5 + 8))) : Math.max(2, nOf());
  if (n > a.cap) { $('last').textContent = `${a.name} は n＝${a.cap.toLocaleString('ja-JP')} までにしています（時間がかかりすぎるので）`; return; }
  $('last').textContent = '計算中…';
  setTimeout(() => {
    const ms = Math.max(0.05, run(state.alg, n));
    state.log.push({ alg: state.alg, n, ms });
    $('last').textContent = `n＝${n.toLocaleString('ja-JP')} → ${ms.toFixed(1)} ミリ秒`;
    update();
  }, 30);
}
function draw() {
  const { ctx, W, H } = canvas(cv), keys = Object.keys(ALG), hidden = lesson.answer !== 'show';
  const series = [];
  for (const k of keys) {
    const pts = state.log.filter((d) => d.alg === k).sort((a, b) => a.n - b.n).map((d) => [Math.log10(d.n), d.ms]);
    if (pts.length) series.push({ data: pts, color: ALG[k].color, dots: 4.5, width: k === state.alg ? 2.5 : 1.5 });
  }
  const yFmt = (v) => (v >= 1000 ? `${v / 1000} 秒` : `${v} ms`), xFmt = (v) => (v >= 4 ? `${10 ** (v - 4)} 万` : `${10 ** v}`);
  chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, 8], xTicks: 1, xFmt, y: [0.01, 100000], log: true, xLabel: 'データの数 n（対数目もり）', yLabel: 'はかった時間', padL: 60, yFmt, series: hidden ? [] : series });
}
const redraw = redrawer(draw);
function update() {
  const n = nOf(), sp = 10 ** state.sp, hidden = lesson.answer !== 'show';
  $('nR').value = state.exp; $('nV').textContent = n.toLocaleString('ja-JP');
  $('spR').value = state.sp; $('spV').textContent = `${big(sp)}`;
  $('legend').innerHTML = Object.values(ALG).map((a) => `<span><i style="border-color:${a.color}"></i>${a.name}</span>`).join('');
  $('tbl').innerHTML = `<tr><th>方法</th><th class="num">命令の数</th><th class="num">時間の見積もり</th></tr>` + Object.entries(ALG).map(([k, a]) => { const ops = a.f(n); return `<tr class="${k === state.alg ? 'on' : ''}"><td>${a.name}</td><td class="num">${Number.isFinite(ops) ? big(ops) : '∞'}</td><td class="num">${hidden ? '？' : duration(ops / sp)}</td></tr>`; }).join('');
  const lg = state.log.filter((d) => d.alg === state.alg).sort((a, b) => a.n - b.n), pair = lg.length >= 2 ? [lg[lg.length - 2], lg[lg.length - 1]] : null;
  $('calc').innerHTML = pair ? `データが ${(pair[1].n / pair[0].n).toFixed(1)} 倍 → はかった時間は <b id="ratio"></b> 倍（理論：${(ALG[state.alg].f(pair[1].n) / ALG[state.alg].f(pair[0].n)).toFixed(1)} 倍）` : '同じ方法で 2 回はかると、倍率が出ます。';
  if (pair) hideable($('ratio'), (pair[1].ms / pair[0].ms).toFixed(1), hidden);
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; update(); });
range('nR', (v) => { state.exp = v; update(); });
range('spR', (v) => { state.sp = v; update(); });
$('runBtn').addEventListener('click', measure);
$('doubleBtn').addEventListener('click', () => { state.exp = Math.min(7.5, state.exp + Math.log10(2)); update(); measure(); });
$('clearBtn').addEventListener('click', () => { state.log = []; $('last').textContent = ''; update(); });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('algorithm-cost', (v, { entered }) => {
  if (entered) {
    if (v.alg) { state.alg = v.alg; setAlg(v.alg); }
    if (num(v.n)) state.exp = Math.log10(num(v.n));
    if (num(v.sp)) state.sp = num(v.sp);
    if (v.clear) state.log = [];
  }
  lesson.answer = v.answer;
  update();
});

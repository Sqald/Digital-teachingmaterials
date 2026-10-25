'use strict';

/*
 * 等比数列と複利（数B (1) 数列）
 * 和：Sₙ ＝ a(1 − rⁿ)/(1 − r)。複利 P(1 ＋ i)ⁿ と単利 P(1 ＋ ni)。ローン：毎月 x ＝ L i (1 ＋ i)ⁿ ÷ ((1 ＋ i)ⁿ − 1)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const DEF = {
  sum: [['a', '初項 a', 0.5, 10, 0.5, '', 4], ['r', '公比 r', -1.5, 1.5, 0.05, '', 0.5], ['n', '項の数 n', 1, 30, 1, '', 10]],
  comp: [['P', '元金（万円）', 1, 1000, 1, '万円', 100], ['i', '年利（％）', 0.1, 20, 0.1, '％', 5], ['n', '年数', 1, 50, 1, '年', 20]],
  loan: [['L', '借りる（万円）', 10, 5000, 10, '万円', 3000], ['i', '年利（％）', 0.1, 10, 0.1, '％', 1.5], ['n', '年数', 1, 40, 1, '年', 35]],
};
const state = { mode: 'sum', v: {} };
for (const [m, list] of Object.entries(DEF)) { state.v[m] = {}; for (const [k, , , , , , d] of list) state.v[m][k] = d; }
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { l: 56, r: 12, t: 10, b: 24 } });
const V = () => state.v[state.mode];
const yen = (x) => (Math.abs(x) >= 10000 ? `${fmt(x / 10000, 3)} 億円` : `${fmt(x, 1)} 万円`);
function loan() { const { L, i, n } = V(), m = i / 100 / 12, N = n * 12, x = m === 0 ? L / N : (L * m * (1 + m) ** N) / ((1 + m) ** N - 1); return { m, N, x, total: x * N }; }
function draw() {
  const v = V(), hidden = lesson.answer !== 'show';
  if (state.mode === 'sum') {
    const terms = Array.from({ length: v.n }, (_, k) => v.a * v.r ** k), S = []; terms.reduce((s, t) => { S.push(s + t); return s + t; }, 0);
    const lim = Math.abs(v.r) < 1 ? v.a / (1 - v.r) : null, all = [...terms, ...S, 0, lim ?? 0], lo = Math.min(...all), hi = Math.max(...all);
    plane.setView({ xmin: 0, xmax: v.n + 1, ymin: lo - (hi - lo) * 0.08 - 0.1, ymax: hi + (hi - lo) * 0.1 + 0.1 });
    plane.begin(); plane.grid(); plane.axes({ ox: 0 });
    terms.forEach((t, k) => plane.rect(k + 0.65, 0, k + 1.35, t, { fill: 'rgba(31,122,209,0.5)' }));
    if (!hidden) { plane.poly(S.map((s, k) => [k + 1, s]), { color: COLORS.red, width: 2.5 }); S.forEach((s, k) => plane.point(k + 1, s, { r: 3.5, color: COLORS.red })); if (lim !== null) { plane.func(() => lim, { color: COLORS.second, width: 1.8, dash: [6, 4] }); plane.text(`a/(1 − r) ＝ ${fmt(lim, 3)}`, v.n + 0.8, lim, { dy: -10, align: 'right', size: 12, bold: true, color: COLORS.second }); } }
    plane.text('棒：各項　赤：和 Sₙ', 0.3, plane.r.ymax, { dy: 10, size: 12, color: COLORS.soft });
  } else if (state.mode === 'comp') {
    const c = (t) => v.P * (1 + v.i / 100) ** t, s = (t) => v.P * (1 + (t * v.i) / 100);
    plane.setView({ xmin: 0, xmax: v.n, ymin: 0, ymax: c(v.n) * 1.1 });
    plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
    for (let t = 0; t <= v.n; t++) plane.point(t, c(t), { r: 3.5, color: COLORS.red });
    plane.func(s, { color: COLORS.main, width: 2.5 });
    plane.text('赤：複利', v.n, c(v.n), { dx: -6, dy: -10, align: 'right', size: 12, bold: true, color: COLORS.red });
    plane.text('青：単利', v.n, s(v.n), { dx: -6, dy: 14, align: 'right', size: 12, bold: true, color: COLORS.main });
  } else {
    const { m, N, x } = loan(); const bal = []; let b = v.L; for (let k = 0; k <= N; k++) { if (k % 12 === 0) bal.push([k / 12, b]); b = b * (1 + m) - x; }
    plane.setView({ xmin: 0, xmax: v.n, ymin: 0, ymax: v.L * 1.1 });
    plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
    plane.poly(bal, { color: COLORS.red, width: 3 });
    plane.text('残りの借金', 0.5, v.L, { dy: -10, size: 12, bold: true, color: COLORS.red });
  }
}
const redraw = redrawer(draw);
function build() {
  $('sliders').innerHTML = DEF[state.mode].map(([k, n, lo, hi, st]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="s_${k}" min="${lo}" max="${hi}" step="${st}"${k === 'n' ? ' data-int' : ''}${k === 'r' ? ' data-snap="0.5,-0.5,1,2"' : ''} aria-label="${n}"><span class="val" id="v_${k}"></span></div>`).join('');
  for (const [k] of DEF[state.mode]) $(`s_${k}`).addEventListener('input', (e) => { V()[k] = Number(e.target.value); update(); });
}
function update() {
  const v = V(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  for (const [k, , , , , u] of DEF[state.mode]) { $(`s_${k}`).value = v[k]; $(`v_${k}`).textContent = `${fmt(v[k], 2)}${u}`; $(`s_${k}`).disabled = lesson.lock; }
  let html;
  if (state.mode === 'sum') { const S = Math.abs(v.r - 1) < 1e-12 ? v.a * v.n : (v.a * (1 - v.r ** v.n)) / (1 - v.r); html = `Sₙ ＝ ${fmt(v.a, 2)}(1 − ${fmt(v.r, 2)}<sup>${v.n}</sup>) ÷ (1 − ${fmt(v.r, 2)}) ＝ <b></b>${Math.abs(v.r) < 1 ? `<br>n を大きくすると → <span></span>` : Math.abs(v.r) > 1 ? '<br>|r| ＞ 1 なので、和はどこまでも大きく（またはふれながら大きく）なる' : ''}`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), fmt(S, 4), hidden); if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), fmt(v.a / (1 - v.r), 4), hidden); }
  else if (state.mode === 'comp') { const c = v.P * (1 + v.i / 100) ** v.n, s = v.P * (1 + (v.n * v.i) / 100); html = `複利：${fmt(v.P, 0)} × (1 ＋ ${fmt(v.i / 100, 3)})<sup>${v.n}</sup> ＝ <b></b><br>単利：${fmt(v.P, 0)} × (1 ＋ ${v.n} × ${fmt(v.i / 100, 3)}) ＝ ${yen(s)}<br>2 倍になるまで（複利）：約 <span></span>`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), yen(c), hidden); hideable($('calc').querySelector('span'), `${fmt(Math.log(2) / Math.log(1 + v.i / 100), 1)} 年`, hidden); }
  else { const { m, N, x, total } = loan(); html = `月利 i ＝ ${fmt(v.i, 2)}％ ÷ 12 ＝ ${fmt(m * 100, 4)}％、${N} 回払い<br>毎月の返済額：<b></b><br>返す合計：<span></span>（利息 ${hidden ? '？' : yen(total - v.L)}）`; $('calc').innerHTML = html; hideable($('calc').querySelector('b'), `${fmt(x * 10000, 0)} 円`, hidden); hideable($('calc').querySelector('span'), yen(total), hidden); }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; build(); update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
build(); update();

window.Steps.init('geometric-series', (v, { entered }) => {
  if (entered && DEF[v.mode]) { state.mode = v.mode; build(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});

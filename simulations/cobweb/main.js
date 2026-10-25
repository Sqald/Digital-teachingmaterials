'use strict';

/*
 * 漸化式とくもの巣図（数B (1) 数列）
 * aₙ₊₁ ＝ f(aₙ)。f(x) ＝ px ＋ q（一般項 α ＋ (a₁ − α)pⁿ⁻¹、α ＝ q/(1 − p)）と、発展としてロジスティック写像 f(x) ＝ rx(1 − x)。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'lin', p: 0.5, q: 2, r: 2.8, a: -3, a2: 0.1, shown: 30 };
const lesson = { answer: 'show', lock: false };
const web = new Plane($('web'), { xmin: -6, xmax: 6, ymin: -6, ymax: 6 });
const seq = new Plane($('seq'), { equal: false, xmin: 0, xmax: 30, ymin: -6, ymax: 6, pad: { l: 30, r: 10, t: 8, b: 22 } });
const f = (x) => (state.mode === 'lin' ? state.p * x + state.q : state.r * x * (1 - x));
const a1 = () => (state.mode === 'lin' ? state.a : state.a2);
function terms(n = 30) { const s = [a1()]; for (let i = 1; i < n; i++) { const v = f(s[i - 1]); s.push(Math.abs(v) > 1e6 ? NaN : v); } return s; }
function draw() {
  const s = terms(), k = Math.min(state.shown, s.length), hidden = lesson.answer !== 'show', L = state.mode === 'lin';
  const R = L ? { xmin: -6, xmax: 6, ymin: -6, ymax: 6 } : { xmin: -0.05, xmax: 1.05, ymin: -0.05, ymax: 1.05 };
  web.setView(R); web.begin(); web.grid(); web.axes();
  web.func((x) => x, { color: COLORS.soft, width: 1.5 });
  web.func(f, { color: COLORS.main, width: 2.5 });
  const pts = [[s[0], R.ymin < 0 && L ? 0 : 0]];
  for (let i = 0; i + 1 < k; i++) { if (!Number.isFinite(s[i + 1])) break; pts.push([s[i], s[i + 1]], [s[i + 1], s[i + 1]]); }
  web.poly(pts, { color: COLORS.red, width: 1.8 });
  web.point(s[0], 0, { r: 5, color: COLORS.warm, label: 'a₁' });
  if (L && Math.abs(1 - state.p) > 1e-9 && !hidden) { const al = state.q / (1 - state.p); web.point(al, al, { r: 5, color: COLORS.second, label: 'α' }); }
  seq.setView({ xmin: 0, xmax: 31, ymin: R.ymin, ymax: R.ymax }); seq.begin(); seq.grid(); seq.axes({ ox: 0 });
  s.slice(0, k).forEach((v, i) => { if (Number.isFinite(v) && v >= R.ymin && v <= R.ymax) seq.point(i + 1, v, { r: 3.5, color: COLORS.red }); });
  if (L && Math.abs(1 - state.p) > 1e-9 && !hidden) seq.func(() => state.q / (1 - state.p), { color: COLORS.second, width: 1.5, dash: [5, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = state.mode === 'lin', s = terms();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('pRow').hidden = $('qRow').hidden = !L; $('rRow').hidden = L;
  const ar = $('aR'); if (ar.dataset.m !== state.mode) { ar.min = L ? -4 : 0; ar.max = L ? 4 : 1; ar.step = L ? 0.05 : 0.01; ar.dataset.m = state.mode; }
  ar.value = a1(); $('aV').textContent = fmt(a1(), 3);
  for (const k of ['p', 'q', 'r']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); $(`${k}R`).disabled = lesson.lock; }
  if (L) {
    const { p, q } = state;
    if (Math.abs(1 - p) < 1e-9) { $('calc').innerHTML = `p ＝ 1 なので等差数列：aₙ ＝ ${fmt(a1(), 2)} ＋ (n − 1) × ${fmt(q, 2)}`; }
    else { const al = q / (1 - p); $('calc').innerHTML = `α ＝ q/(1 − p) ＝ ${fmt(al, 4)}<br>一般項：<b></b><br>a₁〜a₆：${s.slice(0, 6).map((v) => fmt(v, 3)).join(', ')}<br>ふるまい：<span></span>`; hideable($('calc').querySelector('b'), `aₙ ＝ ${fmt(al, 3)} ＋ (${fmt(a1() - al, 3)}) × (${fmt(p, 2)})ⁿ⁻¹`, hidden); hideable($('calc').querySelector('span'), Math.abs(p) < 1 ? (p < 0 ? 'うずまきのように α に近づく' : 'α に近づく') : Math.abs(p) > 1 ? '発散する' : p === -1 ? '2 つの値を交互にとる' : '', hidden); }
  } else $('calc').innerHTML = `r ＝ ${fmt(state.r, 2)}<br>a₂₀〜a₂₅：${s.slice(19, 25).map((v) => fmt(v, 3)).join(', ')}<br><small>r ＜ 3 で 1 つの値に近づき、3 をこえると 2 つ・4 つ…の値をくり返し、3.57 ぐらいから予測できないふるまい（カオス）になる</small>`;
  redraw();
}
let raf = 0, last = 0;
function tick(now) { if (now - last > 400) { last = now; state.shown++; draw(); } if (state.shown < 30) raf = requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.shown = 1; last = 0; raf = requestAnimationFrame(tick); });
$('resetBtn').addEventListener('click', () => { cancelAnimationFrame(raf); state.shown = 30; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['p', 'q', 'r']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('aR').addEventListener('input', (e) => { if (state.mode === 'lin') state.a = Number(e.target.value); else state.a2 = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cobweb', (v, { entered }) => {
  if (entered) { if (v.mode === 'lin' || v.mode === 'log') state.mode = v.mode; for (const k of ['p', 'q', 'r']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.shown = 30; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
